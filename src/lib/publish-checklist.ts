import type { ContentBlock, HeadingLevel } from './block-types';
import { collectUnresolvedVariableKeys, type VariableRecord } from './variables';

export type ChecklistSeverity = 'warning';

export interface PublishChecklistItem {
  id: string;
  severity: ChecklistSeverity;
  title: string;
  message: string;
  blockId?: string;
  blockType?: ContentBlock['type'];
}

const HEADING_LEVELS: Record<HeadingLevel, number> = {
  h1: 1,
  h2: 2,
  h3: 3,
  h4: 4,
};

function isPlaceholderUrl(url: string): boolean {
  const trimmed = url.trim().toLowerCase();
  return !trimmed || trimmed === '#' || trimmed === 'http://' || trimmed === 'https://';
}

function plainTextFromHtml(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function collectHeadingWarnings(blocks: ContentBlock[]): PublishChecklistItem[] {
  const warnings: PublishChecklistItem[] = [];
  type HeadingEntry = { id: string; type: ContentBlock['type']; text: string; level: number };
  const headings = blocks.flatMap((block): HeadingEntry[] => {
    if (block.type === 'hero' && block.heading.trim()) {
      return [{ id: block.id, type: block.type, text: block.heading.trim(), level: 1 }];
    }

    if (block.type === 'heading' && block.text.trim()) {
      return [{ id: block.id, type: block.type, text: block.text.trim(), level: HEADING_LEVELS[block.level] }];
    }

    return [];
  });

  for (let index = 1; index < headings.length; index += 1) {
    const previous = headings[index - 1];
    const current = headings[index];
    if (current.level > previous.level + 1) {
      warnings.push({
        id: `heading-skip-${current.id}`,
        severity: 'warning',
        title: 'Heading level jump',
        message: `"${current.text}" jumps from H${previous.level} to H${current.level}. Consider adding an intermediate heading level.`,
        blockId: current.id,
        blockType: current.type,
      });
    }
  }

  return warnings;
}

export function buildPublishChecklist(blocks: ContentBlock[], variables: VariableRecord[] = []): PublishChecklistItem[] {
  const warnings: PublishChecklistItem[] = [];

  blocks.forEach((block) => {
    switch (block.type) {
      case 'image':
        if (!block.src.trim()) {
          warnings.push({
            id: `image-src-${block.id}`,
            severity: 'warning',
            title: 'Image is missing a source',
            message: 'Add an image URL so Moodle does not render a broken image placeholder.',
            blockId: block.id,
            blockType: block.type,
          });
        }
        if (!block.alt.trim()) {
          warnings.push({
            id: `image-alt-${block.id}`,
            severity: 'warning',
            title: 'Image is missing alt text',
            message: 'Add descriptive alt text so screen readers can announce the image.',
            blockId: block.id,
            blockType: block.type,
          });
        }
        break;
      case 'button':
        if (!block.text.trim()) {
          warnings.push({
            id: `button-text-${block.id}`,
            severity: 'warning',
            title: 'Button label is empty',
            message: 'Add visible button text so learners know what the call to action does.',
            blockId: block.id,
            blockType: block.type,
          });
        }
        if (isPlaceholderUrl(block.url)) {
          warnings.push({
            id: `button-url-${block.id}`,
            severity: 'warning',
            title: 'Button link needs a real URL',
            message: 'Replace placeholder button links like "#" with the destination URL.',
            blockId: block.id,
            blockType: block.type,
          });
        }
        break;
      case 'linkCard':
        if (!block.title.trim()) {
          warnings.push({
            id: `link-card-title-${block.id}`,
            severity: 'warning',
            title: 'Link card title is empty',
            message: 'Add a short title so the destination is clear before learners click it.',
            blockId: block.id,
            blockType: block.type,
          });
        }
        if (isPlaceholderUrl(block.url)) {
          warnings.push({
            id: `link-card-url-${block.id}`,
            severity: 'warning',
            title: 'Link card URL needs a real destination',
            message: 'Replace placeholder links like "#" with the final URL.',
            blockId: block.id,
            blockType: block.type,
          });
        }
        break;
      case 'hero':
        if (!block.heading.trim()) {
          warnings.push({
            id: `hero-heading-${block.id}`,
            severity: 'warning',
            title: 'Hero heading is empty',
            message: 'Add a clear hero heading so the page has a visible starting point.',
            blockId: block.id,
            blockType: block.type,
          });
        }
        break;
      case 'heading':
        if (!block.text.trim()) {
          warnings.push({
            id: `heading-text-${block.id}`,
            severity: 'warning',
            title: 'Heading is empty',
            message: 'Add text or remove the empty heading block before publishing.',
            blockId: block.id,
            blockType: block.type,
          });
        }
        break;
      case 'text':
        if (!plainTextFromHtml(block.html)) {
          warnings.push({
            id: `text-empty-${block.id}`,
            severity: 'warning',
            title: 'Text block is empty',
            message: 'This rich text block does not contain visible content.',
            blockId: block.id,
            blockType: block.type,
          });
        }
        break;
      default:
        break;
    }
  });

  const availableKeys = new Set(variables.map((variable) => variable.key));
  const unresolvedKeys = collectUnresolvedVariableKeys(blocks).filter((key) => !availableKeys.has(key));
  unresolvedKeys.forEach((key) => {
    warnings.push({
      id: `variable-${key}`,
      severity: 'warning',
      title: 'Variable is unresolved',
      message: `{{${key}}} does not have a value yet. Add it before publishing if it should resolve in the final HTML.`,
    });
  });

  return [...warnings, ...collectHeadingWarnings(blocks)];
}
