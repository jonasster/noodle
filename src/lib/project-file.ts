import type { AssetRecord } from './assets';
import { saveAssetData } from './assets';
import type { ContentBlock } from './block-types';
import type { ProjectDocument } from './projects';
import { createProjectWithContent, getProjectSummaries } from './projects';
import type { VariableRecord } from './variables';

const PROJECT_FILE_KIND = 'noodle-project';
const PROJECT_FILE_VERSION = 1;

type ExportedProject = Pick<
  ProjectDocument,
  'name' | 'themeId' | 'accentColor' | 'isDarkMode' | 'blocks' | 'variables'
>;

export interface NoodleProjectAsset {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  dataUrl: string;
}

export interface NoodleProjectFileV1 {
  kind: typeof PROJECT_FILE_KIND;
  version: typeof PROJECT_FILE_VERSION;
  exportedAt: string;
  project: ExportedProject;
  assets: NoodleProjectAsset[];
}

interface ImportProjectFileDeps {
  saveAssetData: typeof saveAssetData;
  createProjectWithContent: (...args: Parameters<typeof createProjectWithContent>) => ProjectDocument | Promise<ProjectDocument>;
  getProjectSummaries: () => ReturnType<typeof getProjectSummaries> | Promise<ReturnType<typeof getProjectSummaries>>;
}

const DEFAULT_IMPORT_DEPS: ImportProjectFileDeps = {
  saveAssetData,
  createProjectWithContent,
  getProjectSummaries,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function isBoolean(value: unknown): value is boolean {
  return typeof value === 'boolean';
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(isString);
}

function isReferenceItem(value: unknown): boolean {
  return isRecord(value)
    && isString(value.authors)
    && isString(value.year)
    && isString(value.title)
    && isString(value.source)
    && isString(value.doi);
}

function isTimelineItem(value: unknown): boolean {
  return isRecord(value)
    && isString(value.title)
    && isString(value.description)
    && isString(value.date);
}

function validateBlock(value: unknown): value is ContentBlock {
  if (!isRecord(value) || !isString(value.id) || !isString(value.type)) return false;

  switch (value.type) {
    case 'heading':
      return isString(value.level)
        && isString(value.text)
        && isString(value.alignment)
        && isString(value.color);
    case 'text':
      return isString(value.html) && isString(value.alignment);
    case 'callout':
      return isString(value.variant) && isString(value.title) && isString(value.text);
    case 'card':
      return isString(value.title) && isString(value.text) && isString(value.accentColor);
    case 'grid':
      return typeof value.columns === 'number' && isStringArray(value.cells);
    case 'image':
      return isString(value.src)
        && (value.assetId === undefined || isString(value.assetId))
        && isString(value.alt)
        && isString(value.caption)
        && isString(value.width)
        && isString(value.alignment);
    case 'hero':
      return isString(value.backgroundType)
        && isString(value.backgroundColor)
        && isString(value.backgroundImage)
        && (value.backgroundAssetId === undefined || isString(value.backgroundAssetId))
        && isString(value.heading)
        && isString(value.subtext)
        && isString(value.textColor);
    case 'button':
      return isString(value.text)
        && isString(value.url)
        && isString(value.color)
        && isString(value.alignment);
    case 'divider':
      return isString(value.variant) && typeof value.spacerHeight === 'number';
    case 'references':
      return isString(value.heading)
        && Array.isArray(value.items)
        && value.items.every(isReferenceItem);
    case 'table':
      return Array.isArray(value.rows)
        && value.rows.every((row) => Array.isArray(row) && row.every(isString))
        && isBoolean(value.hasHeader)
        && isString(value.stripeColor);
    case 'timeline':
      return Array.isArray(value.items)
        && value.items.every(isTimelineItem)
        && isString(value.color);
    case 'objectives':
      return isString(value.heading)
        && isStringArray(value.items)
        && isString(value.iconColor);
    case 'profileCard':
      return isString(value.name)
        && isString(value.role)
        && isString(value.email)
        && isString(value.imageUrl)
        && (value.imageAssetId === undefined || isString(value.imageAssetId))
        && isString(value.bio);
    case 'quote':
      return isString(value.text)
        && isString(value.attribution)
        && isString(value.borderColor);
    case 'linkCard':
      return isString(value.title)
        && isString(value.text)
        && isString(value.url)
        && isString(value.accentColor);
    case 'columnsLayout':
      return isString(value.layout)
        && Array.isArray(value.columns)
        && value.columns.every(validateBlock);
    case 'importPlaceholder':
      return isString(value.title)
        && isString(value.moodleType)
        && isString(value.description)
        && isString(value.sourceLabel)
        && isString(value.sourcePath)
        && isBoolean(value.manualRebuild);
    default:
      return false;
  }
}

function validateVariableRecord(value: unknown): value is VariableRecord {
  return isRecord(value)
    && isString(value.id)
    && isString(value.key)
    && isString(value.label)
    && isString(value.value);
}

function validateProjectAsset(value: unknown): value is NoodleProjectAsset {
  return isRecord(value)
    && isString(value.id)
    && isString(value.name)
    && isString(value.mimeType)
    && typeof value.size === 'number'
    && Number.isFinite(value.size)
    && isString(value.dataUrl)
    && value.dataUrl.startsWith('data:');
}

function validateExportedProject(value: unknown): value is ExportedProject {
  return isRecord(value)
    && isString(value.name)
    && isString(value.themeId)
    && isString(value.accentColor)
    && isBoolean(value.isDarkMode)
    && Array.isArray(value.blocks)
    && value.blocks.every(validateBlock)
    && Array.isArray(value.variables)
    && value.variables.every(validateVariableRecord);
}

function ensureProjectFileShape(value: unknown): asserts value is NoodleProjectFileV1 {
  if (!isRecord(value)) {
    throw new Error('The selected file is not a valid Noodle project.');
  }
  if (value.kind !== PROJECT_FILE_KIND) {
    throw new Error('This file is not a Noodle project export.');
  }
  if (value.version !== PROJECT_FILE_VERSION) {
    throw new Error('This Noodle project version is not supported yet.');
  }
  if (!isString(value.exportedAt)) {
    throw new Error('The Noodle project file is missing export metadata.');
  }
  if (!validateExportedProject(value.project)) {
    throw new Error('The Noodle project file has an invalid project payload.');
  }
  if (!Array.isArray(value.assets) || !value.assets.every(validateProjectAsset)) {
    throw new Error('The Noodle project file has an invalid asset payload.');
  }
}

function normalizeSlug(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function resolveImportedProjectName(
  requestedName: string,
  existingNames: string[],
): string {
  const trimmed = requestedName.trim() || 'Imported project';
  const taken = new Set(existingNames.map((name) => name.trim().toLowerCase()));
  if (!taken.has(trimmed.toLowerCase())) return trimmed;

  const firstFallback = `${trimmed} (Imported)`;
  if (!taken.has(firstFallback.toLowerCase())) return firstFallback;

  let suffix = 2;
  while (taken.has(`${trimmed} (Imported ${suffix})`.toLowerCase())) {
    suffix += 1;
  }
  return `${trimmed} (Imported ${suffix})`;
}

function collectAssetIdsFromBlock(block: ContentBlock, assetIds: Set<string>): void {
  switch (block.type) {
    case 'image':
      if (block.assetId) assetIds.add(block.assetId);
      return;
    case 'hero':
      if (block.backgroundAssetId) assetIds.add(block.backgroundAssetId);
      return;
    case 'profileCard':
      if (block.imageAssetId) assetIds.add(block.imageAssetId);
      return;
    case 'columnsLayout':
      block.columns.forEach((child) => collectAssetIdsFromBlock(child, assetIds));
      return;
    default:
      return;
  }
}

function remapBlockAssetReferences(block: ContentBlock, assetIdMap: Record<string, string>): ContentBlock {
  switch (block.type) {
    case 'image':
      return block.assetId && assetIdMap[block.assetId]
        ? { ...block, assetId: assetIdMap[block.assetId] }
        : block;
    case 'hero':
      return block.backgroundAssetId && assetIdMap[block.backgroundAssetId]
        ? { ...block, backgroundAssetId: assetIdMap[block.backgroundAssetId] }
        : block;
    case 'profileCard':
      return block.imageAssetId && assetIdMap[block.imageAssetId]
        ? { ...block, imageAssetId: assetIdMap[block.imageAssetId] }
        : block;
    case 'columnsLayout':
      return {
        ...block,
        columns: block.columns.map((child) => remapBlockAssetReferences(child, assetIdMap)),
      };
    default:
      return block;
  }
}

export function collectReferencedAssetIds(blocks: ContentBlock[]): string[] {
  const assetIds = new Set<string>();
  blocks.forEach((block) => collectAssetIdsFromBlock(block, assetIds));
  return [...assetIds];
}

export function serializeProjectFile(
  project: ExportedProject,
  assetsById: Record<string, AssetRecord>,
): string {
  const assets = collectReferencedAssetIds(project.blocks)
    .map((assetId) => assetsById[assetId])
    .filter((asset): asset is AssetRecord => Boolean(asset))
    .map((asset) => ({
      id: asset.id,
      name: asset.name,
      mimeType: asset.mimeType,
      size: asset.size,
      dataUrl: asset.dataUrl,
    }));

  const payload: NoodleProjectFileV1 = {
    kind: PROJECT_FILE_KIND,
    version: PROJECT_FILE_VERSION,
    exportedAt: new Date().toISOString(),
    project: {
      name: project.name,
      themeId: project.themeId,
      accentColor: project.accentColor,
      isDarkMode: project.isDarkMode,
      blocks: project.blocks,
      variables: project.variables,
    },
    assets,
  };

  return JSON.stringify(payload, null, 2);
}

export function parseProjectFile(content: string): NoodleProjectFileV1 {
  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error('The selected project file is not valid JSON.');
  }

  ensureProjectFileShape(parsed);
  return parsed;
}

export function remapImportedAssetReferences(
  blocks: ContentBlock[],
  assetIdMap: Record<string, string>,
): ContentBlock[] {
  return blocks.map((block) => remapBlockAssetReferences(block, assetIdMap));
}

export async function importProjectFile(
  payload: NoodleProjectFileV1,
  deps: ImportProjectFileDeps = DEFAULT_IMPORT_DEPS,
): Promise<ProjectDocument> {
  const assetIdMap: Record<string, string> = {};

  for (const asset of payload.assets) {
    const saved = await deps.saveAssetData(asset.name, asset.mimeType, asset.dataUrl, asset.size);
    assetIdMap[asset.id] = saved.id;
  }

  const importedBlocks = remapImportedAssetReferences(payload.project.blocks, assetIdMap);
  const summaries = await deps.getProjectSummaries();
  const importedName = resolveImportedProjectName(
    payload.project.name,
    summaries.map((summary) => summary.name),
  );

  return deps.createProjectWithContent(importedName, importedBlocks, {
    themeId: payload.project.themeId,
    accentColor: payload.project.accentColor,
    isDarkMode: payload.project.isDarkMode,
    variables: payload.project.variables,
  });
}

export function buildProjectFileName(projectName: string): string {
  return `${normalizeSlug(projectName) || 'noodle-project'}.noodle`;
}
