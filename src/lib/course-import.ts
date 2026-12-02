import { gunzipSync, strFromU8, unzipSync } from 'fflate';
import { createDefaultBlock, generateBlockId, type ContentBlock } from './block-types';
import { parseHtmlToBlocks } from './html-parser';

export type MoodleImportSource = 'imscc' | 'mbz' | 'api' | 'plugin';
export type ImportedItemKind = 'html' | 'url' | 'file' | 'unsupported';

export interface ImportedAsset {
  id: string;
  path: string;
  name: string;
  mimeType: string;
  data: Uint8Array;
}

export interface ImportedItem {
  id: string;
  kind: ImportedItemKind;
  title: string;
  moodleType: string;
  sectionId?: string;
  description?: string;
  html?: string;
  url?: string;
  assetPath?: string;
  sourcePath: string;
}

export interface ImportedUnsupportedItem {
  id: string;
  title: string;
  moodleType: string;
  description: string;
  sectionId?: string;
  sourcePath: string;
  manualRebuild: true;
}

export interface ImportedSection {
  id: string;
  title: string;
  items: ImportedItem[];
}

export interface ImportedCourse {
  id: string;
  title: string;
  source: MoodleImportSource;
  sections: ImportedSection[];
  assets: ImportedAsset[];
  unsupportedItems: ImportedUnsupportedItem[];
}

export interface CourseImportOptions {
  projectMode: 'combined' | 'per-section';
  unsupportedMode: 'skip' | 'placeholder';
}

export interface PreparedImportedProject {
  name: string;
  blocks: ContentBlock[];
}

export interface CourseImportReport {
  source: MoodleImportSource;
  createdProjects: number;
  editableItems: number;
  placeholderItems: number;
  skippedItems: number;
  importedAssets: number;
  sectionCount: number;
}

export interface ImportedAssetBinding {
  assetId: string;
  dataUrl: string;
  mimeType: string;
}

function createImportedId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function getExtension(path: string): string {
  const sanitized = path.split('?')[0].toLowerCase();
  const dotIndex = sanitized.lastIndexOf('.');
  return dotIndex >= 0 ? sanitized.slice(dotIndex + 1) : '';
}

function inferMimeType(path: string): string {
  const extension = getExtension(path);
  switch (extension) {
    case 'png': return 'image/png';
    case 'jpg':
    case 'jpeg': return 'image/jpeg';
    case 'gif': return 'image/gif';
    case 'svg': return 'image/svg+xml';
    case 'webp': return 'image/webp';
    case 'pdf': return 'application/pdf';
    case 'html':
    case 'htm':
    case 'xhtml': return 'text/html';
    case 'txt': return 'text/plain';
    default: return 'application/octet-stream';
  }
}

function normalizePath(path: string): string {
  return path.replace(/\\/g, '/').replace(/^\.?\//, '');
}

function resolvePath(basePath: string, relativePath: string): string {
  if (!relativePath) return normalizePath(basePath);
  if (/^[a-z]+:\/\//i.test(relativePath)) return relativePath;
  const normalizedBase = normalizePath(basePath);
  const normalizedRelative = normalizePath(relativePath);
  const baseParts = normalizedBase.split('/').slice(0, -1);
  normalizedRelative.split('/').forEach((part) => {
    if (!part || part === '.') return;
    if (part === '..') {
      baseParts.pop();
      return;
    }
    baseParts.push(part);
  });
  return baseParts.join('/');
}

function parseXml(xmlText: string): Document {
  return new DOMParser().parseFromString(xmlText, 'text/xml');
}

function textContent(element: Element | null | undefined): string {
  return element?.textContent?.trim() ?? '';
}

function readHtmlFromDocument(doc: Document): string {
  const body = doc.querySelector('body');
  return body?.innerHTML?.trim() || doc.documentElement?.outerHTML || '';
}

function parseTar(buffer: Uint8Array): Map<string, Uint8Array> {
  const files = new Map<string, Uint8Array>();
  let offset = 0;

  while (offset + 512 <= buffer.length) {
    const header = buffer.subarray(offset, offset + 512);
    const name = strFromU8(header.subarray(0, 100)).replace(/\0.*$/, '').trim();
    if (!name) break;

    const sizeOctal = strFromU8(header.subarray(124, 136)).replace(/\0.*$/, '').trim();
    const size = Number.parseInt(sizeOctal || '0', 8) || 0;
    const dataStart = offset + 512;
    const dataEnd = dataStart + size;
    files.set(normalizePath(name), buffer.slice(dataStart, dataEnd));

    const paddedSize = Math.ceil(size / 512) * 512;
    offset = dataStart + paddedSize;
  }

  return files;
}

function readBlobBytes(blob: Blob): Promise<Uint8Array> {
  if (typeof blob.arrayBuffer === 'function') {
    return blob.arrayBuffer().then((buffer) => new Uint8Array(buffer));
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer));
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(blob);
  });
}

function zipEntries(fileMap: Record<string, Uint8Array>): Map<string, Uint8Array> {
  return new Map(
    Object.entries(fileMap).map(([path, data]) => [normalizePath(path), data]),
  );
}

function collectAssets(fileMap: Map<string, Uint8Array>, skipPaths: Set<string>): ImportedAsset[] {
  const assets: ImportedAsset[] = [];
  fileMap.forEach((data, path) => {
    if (skipPaths.has(path)) return;
    const extension = getExtension(path);
    if (!extension) return;
    if (['xml', 'html', 'htm', 'xhtml', 'php'].includes(extension)) return;
    assets.push({
      id: createImportedId('asset'),
      path,
      name: path.split('/').pop() || path,
      mimeType: inferMimeType(path),
      data,
    });
  });
  return assets;
}

export function parseImsccEntries(fileMap: Map<string, Uint8Array>): ImportedCourse {
  const manifestBytes = fileMap.get('imsmanifest.xml');
  if (!manifestBytes) {
    throw new Error('This IMS Common Cartridge is missing imsmanifest.xml.');
  }

  const manifest = parseXml(strFromU8(manifestBytes));
  const courseTitle =
    textContent(manifest.querySelector('organizations > organization > title')) ||
    textContent(manifest.querySelector('metadata title')) ||
    'Imported Moodle Course';

  const resourceMap = new Map<string, { href: string; type: string }>();
  manifest.querySelectorAll('resources > resource').forEach((resource) => {
    const identifier = resource.getAttribute('identifier');
    if (!identifier) return;
    resourceMap.set(identifier, {
      href: normalizePath(resource.getAttribute('href') || ''),
      type: resource.getAttribute('type') || 'resource',
    });
  });

  const firstOrganization = manifest.querySelector('organizations > organization');
  const sections: ImportedSection[] = [];
  const unsupportedItems: ImportedUnsupportedItem[] = [];
  const referencedPaths = new Set<string>(['imsmanifest.xml']);

  firstOrganization?.querySelectorAll(':scope > item').forEach((sectionItem, sectionIndex) => {
    const nestedItems = Array.from(sectionItem.querySelectorAll(':scope > item'));
    const container = nestedItems.length > 0 ? nestedItems : [sectionItem];
    const sectionTitle = textContent(sectionItem.querySelector('title')) || `Section ${sectionIndex + 1}`;
    const sectionId = createImportedId('section');
    const items: ImportedItem[] = [];

    container.forEach((item) => {
      const title = textContent(item.querySelector('title')) || 'Imported item';
      const identifierRef = item.getAttribute('identifierref');
      const resource = identifierRef ? resourceMap.get(identifierRef) : undefined;
      if (!resource) {
        unsupportedItems.push({
          id: createImportedId('unsupported'),
          title,
          moodleType: 'imscc-item',
          description: 'This cartridge item did not reference a directly importable resource.',
          sectionId,
          sourcePath: identifierRef || title,
          manualRebuild: true,
        });
        return;
      }

      const href = resource.href;
      referencedPaths.add(href);
      const bytes = fileMap.get(href);
      if (!bytes) {
        unsupportedItems.push({
          id: createImportedId('unsupported'),
          title,
          moodleType: resource.type,
          description: 'The cartridge referenced a resource that was not present in the package.',
          sectionId,
          sourcePath: href,
          manualRebuild: true,
        });
        return;
      }

      const extension = getExtension(href);
      if (['html', 'htm', 'xhtml'].includes(extension)) {
        const doc = parseXml(strFromU8(bytes));
        items.push({
          id: createImportedId('item'),
          kind: 'html',
          title,
          moodleType: resource.type,
          sectionId,
          html: readHtmlFromDocument(doc),
          sourcePath: href,
        });
        return;
      }

      if (extension === 'xml') {
        const xmlDoc = parseXml(strFromU8(bytes));
        const launchUrl = textContent(xmlDoc.querySelector('url')) || textContent(xmlDoc.querySelector('launchurl'));
        const description = textContent(xmlDoc.querySelector('text')) || textContent(xmlDoc.querySelector('description'));
        if (launchUrl) {
          items.push({
            id: createImportedId('item'),
            kind: 'url',
            title,
            moodleType: resource.type,
            sectionId,
            url: launchUrl,
            description,
            sourcePath: href,
          });
          return;
        }
      }

      items.push({
        id: createImportedId('item'),
        kind: 'file',
        title,
        moodleType: resource.type,
        sectionId,
        assetPath: href,
        sourcePath: href,
      });
    });

    if (items.length > 0) {
      sections.push({
        id: sectionId,
        title: sectionTitle,
        items,
      });
    }
  });

  return {
    id: createImportedId('course'),
    title: courseTitle,
    source: 'imscc',
    sections,
    assets: collectAssets(fileMap, referencedPaths),
    unsupportedItems,
  };
}

export function parseMbzEntries(fileMap: Map<string, Uint8Array>): ImportedCourse {
  const xmlPaths = [...fileMap.keys()].filter((path) => path.endsWith('.xml'));
  const coursePath = xmlPaths.find((path) => /(^|\/)(course|moodle)\.xml$/i.test(path));
  if (!coursePath) {
    throw new Error('This .mbz backup did not contain a recognisable course XML file.');
  }

  const courseDoc = parseXml(strFromU8(fileMap.get(coursePath)!));
  const courseTitle =
    textContent(courseDoc.querySelector('fullname')) ||
    textContent(courseDoc.querySelector('shortname')) ||
    'Imported Moodle Backup';

  const sections = new Map<string, ImportedSection>();
  const unsupportedItems: ImportedUnsupportedItem[] = [];
  const referencedPaths = new Set<string>([coursePath]);

  const sectionPaths = xmlPaths.filter((path) => /section/i.test(path));
  sectionPaths.forEach((path, index) => {
    const doc = parseXml(strFromU8(fileMap.get(path)!));
    const title =
      textContent(doc.querySelector('name')) ||
      textContent(doc.querySelector('title')) ||
      textContent(doc.querySelector('section > name')) ||
      `Section ${index + 1}`;
    const key = textContent(doc.querySelector('id')) || path;
    if (!sections.has(key)) {
      sections.set(key, { id: createImportedId('section'), title, items: [] });
    }
  });

  const activityPaths = xmlPaths.filter((path) => /(^|\/)(activities|activity)\//i.test(path));
  activityPaths.forEach((path) => {
    const extensionlessName = path.split('/').find((part) => /_/.test(part)) || path;
    const moodleType = extensionlessName.split('_')[0].toLowerCase();
    if (!['page', 'label', 'url', 'resource', 'book', 'assign', 'quiz', 'forum'].includes(moodleType)) return;

    referencedPaths.add(path);
    const doc = parseXml(strFromU8(fileMap.get(path)!));
    const title = textContent(doc.querySelector('name')) || textContent(doc.querySelector(`${moodleType} > name`)) || 'Imported activity';
    const intro = textContent(doc.querySelector('intro')) || textContent(doc.querySelector(`${moodleType} > intro`));
    const content = textContent(doc.querySelector('content')) || textContent(doc.querySelector(`${moodleType} > content`));
    const externalUrl = textContent(doc.querySelector('externalurl')) || textContent(doc.querySelector(`${moodleType} > externalurl`));
    const sectionKey = textContent(doc.querySelector('sectionid')) || 'default-section';
    const sectionTitle = sections.get(sectionKey)?.title || 'Imported section';

    if (!sections.has(sectionKey)) {
      sections.set(sectionKey, { id: createImportedId('section'), title: sectionTitle, items: [] });
    }

    const section = sections.get(sectionKey)!;

    if (moodleType === 'page' || moodleType === 'label') {
      section.items.push({
        id: createImportedId('item'),
        kind: 'html',
        title,
        moodleType,
        sectionId: section.id,
        html: content || intro || `<p>${title}</p>`,
        sourcePath: path,
      });
      return;
    }

    if (moodleType === 'url' && externalUrl) {
      section.items.push({
        id: createImportedId('item'),
        kind: 'url',
        title,
        moodleType,
        sectionId: section.id,
        url: externalUrl,
        description: intro,
        sourcePath: path,
      });
      return;
    }

    if (moodleType === 'resource') {
      const matchingAsset = [...fileMap.keys()].find((filePath) =>
        filePath.includes('/files/') && filePath.toLowerCase().includes(title.toLowerCase().replace(/\s+/g, '')),
      );
      if (matchingAsset) {
        referencedPaths.add(matchingAsset);
        section.items.push({
          id: createImportedId('item'),
          kind: 'file',
          title,
          moodleType,
          sectionId: section.id,
          assetPath: matchingAsset,
          description: intro,
          sourcePath: path,
        });
        return;
      }
    }

    unsupportedItems.push({
      id: createImportedId('unsupported'),
      title,
      moodleType,
      description: intro || 'This Moodle activity was imported as a summary and needs manual rebuilding in Noodle.',
      sectionId: section.id,
      sourcePath: path,
      manualRebuild: true,
    });
  });

  const filteredSections = [...sections.values()].filter((section) => section.items.length > 0);

  return {
    id: createImportedId('course'),
    title: courseTitle,
    source: 'mbz',
    sections: filteredSections.length > 0 ? filteredSections : [{
      id: createImportedId('section'),
      title: 'Imported content',
      items: [],
    }],
    assets: collectAssets(fileMap, referencedPaths),
    unsupportedItems,
  };
}

export function parseCoursePackageBytes(fileName: string, bytes: Uint8Array): ImportedCourse {
  const extension = getExtension(fileName);

  if (extension === 'imscc') {
    return parseImsccEntries(zipEntries(unzipSync(bytes)));
  }

  if (extension === 'mbz') {
    try {
      return parseMbzEntries(zipEntries(unzipSync(bytes)));
    } catch {
      return parseMbzEntries(parseTar(gunzipSync(bytes)));
    }
  }

  throw new Error('Unsupported package type. Upload a Moodle .imscc or .mbz file.');
}

export async function parseCoursePackage(file: File): Promise<ImportedCourse> {
  return parseCoursePackageBytes(file.name, await readBlobBytes(file));
}

function createUnsupportedBlock(item: ImportedUnsupportedItem): ContentBlock {
  return {
    ...createDefaultBlock('importPlaceholder'),
    title: item.title,
    moodleType: item.moodleType,
    description: item.description,
    sourceLabel: 'Imported from Moodle package',
    sourcePath: item.sourcePath,
    manualRebuild: true,
  };
}

function resolveAssetBinding(
  reference: string | undefined,
  sourcePath: string,
  assetsByPath: Map<string, ImportedAssetBinding>,
): ImportedAssetBinding | undefined {
  if (!reference) return undefined;
  if (/^(https?:|data:|mailto:|tel:|#)/i.test(reference)) return undefined;

  const normalized = normalizePath(reference);
  const exact = assetsByPath.get(normalized);
  if (exact) return exact;

  return assetsByPath.get(resolvePath(sourcePath, reference));
}

function rewriteHtmlAssetUrls(
  html: string,
  sourcePath: string,
  assetsByPath: Map<string, ImportedAssetBinding>,
): string {
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
  const root = doc.body.firstElementChild;
  if (!root) return html;

  root.querySelectorAll<HTMLElement>('img[src], a[href]').forEach((element) => {
    if (element instanceof HTMLImageElement) {
      const asset = resolveAssetBinding(element.getAttribute('src') || '', sourcePath, assetsByPath);
      if (asset) {
        element.setAttribute('src', asset.dataUrl);
      }
      return;
    }

    if (element instanceof HTMLAnchorElement) {
      const asset = resolveAssetBinding(element.getAttribute('href') || '', sourcePath, assetsByPath);
      if (asset) {
        element.setAttribute('href', asset.dataUrl);
      }
    }
  });

  return root.innerHTML;
}

function applyAssetBindingsToBlocks(
  blocks: ContentBlock[],
  item: ImportedItem,
  assetsByPath: Map<string, ImportedAssetBinding>,
): ContentBlock[] {
  return blocks.map((block) => {
    switch (block.type) {
      case 'image': {
        const asset = resolveAssetBinding(block.src, item.sourcePath, assetsByPath);
        return asset ? { ...block, assetId: asset.assetId, src: '' } : block;
      }
      case 'hero': {
        const asset = resolveAssetBinding(block.backgroundImage, item.sourcePath, assetsByPath);
        return asset ? { ...block, backgroundAssetId: asset.assetId, backgroundImage: '' } : block;
      }
      case 'profileCard': {
        const asset = resolveAssetBinding(block.imageUrl, item.sourcePath, assetsByPath);
        return asset ? { ...block, imageAssetId: asset.assetId, imageUrl: '' } : block;
      }
      case 'text':
        return {
          ...block,
          html: rewriteHtmlAssetUrls(block.html, item.sourcePath, assetsByPath),
        };
      case 'button': {
        const asset = resolveAssetBinding(block.url, item.sourcePath, assetsByPath);
        return asset ? { ...block, url: asset.dataUrl } : block;
      }
      case 'linkCard': {
        const asset = resolveAssetBinding(block.url, item.sourcePath, assetsByPath);
        return asset ? { ...block, url: asset.dataUrl } : block;
      }
      case 'columnsLayout':
        return {
          ...block,
          columns: applyAssetBindingsToBlocks(block.columns, item, assetsByPath),
        };
      default:
        return block;
    }
  });
}

function createBlocksFromItem(item: ImportedItem, assetsByPath: Map<string, ImportedAssetBinding>): ContentBlock[] {
  switch (item.kind) {
    case 'html': {
      const html = item.html || `<p>${item.title}</p>`;
      const parsedBlocks = parseHtmlToBlocks(html);
      const blocks = parsedBlocks.length > 0
        ? parsedBlocks
        : [{
            ...createDefaultBlock('text'),
            html,
          }];
      return applyAssetBindingsToBlocks(blocks, item, assetsByPath);
    }
    case 'url':
      return [{
        ...createDefaultBlock('linkCard'),
        title: item.title,
        text: item.description || 'Imported Moodle URL resource.',
        url: item.url || '#',
      }];
    case 'file': {
      const asset = item.assetPath ? assetsByPath.get(normalizePath(item.assetPath)) : undefined;
      const linkedPath = item.assetPath || item.sourcePath;
      const extension = getExtension(linkedPath);
      if (asset && ['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp'].includes(extension)) {
        return [{
          ...createDefaultBlock('image'),
          assetId: asset.assetId,
          src: '',
          alt: item.title,
          caption: item.description || item.title,
        }];
      }
      return [{
        ...createDefaultBlock('linkCard'),
        title: item.title,
        text: item.description || 'Imported Moodle file resource.',
        url: asset?.dataUrl || linkedPath,
      }];
    }
    default:
      return [];
  }
}

function makeCourseShellBlocks(course: ImportedCourse, options: CourseImportOptions): ContentBlock[] {
  const sectionList = course.sections
    .map((section) => `<li><strong>${section.title}</strong> — ${section.items.length} item(s)</li>`)
    .join('');
  const unsupportedSummary = course.unsupportedItems.length > 0
    ? [{
        ...createDefaultBlock('callout'),
        variant: 'warning',
        title: 'Unsupported Moodle activities',
        text: `${course.unsupportedItems.length} Moodle item(s) could not be converted directly.${options.unsupportedMode === 'placeholder' ? ' Placeholders were added to help you rebuild them manually.' : ' They were skipped during import.'}`,
      } as ContentBlock]
    : [];

  return [
    {
      ...createDefaultBlock('hero'),
      heading: course.title,
      subtext: `Imported from ${course.source.toUpperCase()} package`,
    },
    {
      ...createDefaultBlock('text'),
      html: `<p>This shell project summarizes the imported Moodle course.</p><ul>${sectionList}</ul>`,
    },
    ...unsupportedSummary,
  ];
}

export function prepareImportedProjects(
  course: ImportedCourse,
  options: CourseImportOptions,
  assetsByPath: Map<string, ImportedAssetBinding>,
): { projects: PreparedImportedProject[]; report: CourseImportReport } {
  const projects: PreparedImportedProject[] = [];
  let editableItems = 0;
  let placeholderItems = 0;

  const appendSectionBlocks = (section: ImportedSection): ContentBlock[] => {
    const blocks: ContentBlock[] = [
      {
        ...createDefaultBlock('heading'),
        level: 'h1',
        text: section.title,
      },
    ];

    section.items.forEach((item) => {
      const nextBlocks = createBlocksFromItem(item, assetsByPath);
      editableItems += nextBlocks.length > 0 ? 1 : 0;
      blocks.push(...nextBlocks);
    });

    if (options.unsupportedMode === 'placeholder') {
      course.unsupportedItems
        .filter((item) => item.sectionId === section.id)
        .forEach((item) => {
          blocks.push(createUnsupportedBlock(item));
          placeholderItems += 1;
        });
    }

    return blocks;
  };

  if (options.projectMode === 'combined') {
    const combinedBlocks = makeCourseShellBlocks(course, options);
    course.sections.forEach((section) => {
      combinedBlocks.push(...appendSectionBlocks(section));
    });

    if (options.unsupportedMode === 'placeholder') {
      course.unsupportedItems.filter((item) => !item.sectionId).forEach((item) => {
        combinedBlocks.push(createUnsupportedBlock(item));
        placeholderItems += 1;
      });
    }

    projects.push({
      name: course.title,
      blocks: combinedBlocks,
    });
  } else {
    projects.push({
      name: `${course.title} Overview`,
      blocks: makeCourseShellBlocks(course, options),
    });

    course.sections.forEach((section) => {
      projects.push({
        name: `${course.title} — ${section.title}`,
        blocks: appendSectionBlocks(section),
      });
    });

    if (options.unsupportedMode === 'placeholder') {
      const unsupportedOnly = course.unsupportedItems.filter((item) => !item.sectionId);
      if (unsupportedOnly.length > 0) {
        projects.push({
          name: `${course.title} — Unsupported items`,
          blocks: unsupportedOnly.map((item) => createUnsupportedBlock(item)),
        });
        placeholderItems += unsupportedOnly.length;
      }
    }
  }

  return {
    projects,
    report: {
      source: course.source,
      createdProjects: projects.length,
      editableItems,
      placeholderItems,
      skippedItems: options.unsupportedMode === 'skip' ? course.unsupportedItems.length : 0,
      importedAssets: course.assets.length,
      sectionCount: course.sections.length,
    },
  };
}
