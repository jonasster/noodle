import type { ContentBlock, ImageBlock, HeroBlock, ProfileCardBlock } from './block-types';

export interface VariableRecord {
  id: string;
  key: string;
  label: string;
  value: string;
}

const TOKEN_PATTERN = /\{\{([a-z0-9_]+)\}\}/gi;

function normalizeKey(key: string): string {
  return key
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export function createVariableToken(key: string): string {
  return `{{${normalizeKey(key)}}}`;
}

export function createVariableRecord(partial: Pick<VariableRecord, 'key' | 'label' | 'value'>): VariableRecord {
  return {
    id: `var-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    key: normalizeKey(partial.key),
    label: partial.label.trim() || partial.key.trim(),
    value: partial.value,
  };
}

export function resolveVariablesInString(value: string, variables: VariableRecord[]): string {
  if (!value) return value;
  const lookup = new Map(variables.map((variable) => [variable.key, variable.value]));

  return value.replace(TOKEN_PATTERN, (_, key: string) => {
    const normalizedKey = normalizeKey(key);
    return lookup.get(normalizedKey) ?? `{{${normalizedKey}}}`;
  });
}

function resolveImageBlock(block: ImageBlock, variables: VariableRecord[]): ImageBlock {
  return {
    ...block,
    src: resolveVariablesInString(block.src, variables),
    alt: resolveVariablesInString(block.alt, variables),
    caption: resolveVariablesInString(block.caption, variables),
  };
}

function resolveHeroBlock(block: HeroBlock, variables: VariableRecord[]): HeroBlock {
  return {
    ...block,
    backgroundImage: resolveVariablesInString(block.backgroundImage, variables),
    heading: resolveVariablesInString(block.heading, variables),
    subtext: resolveVariablesInString(block.subtext, variables),
  };
}

function resolveProfileCardBlock(block: ProfileCardBlock, variables: VariableRecord[]): ProfileCardBlock {
  return {
    ...block,
    name: resolveVariablesInString(block.name, variables),
    role: resolveVariablesInString(block.role, variables),
    email: resolveVariablesInString(block.email, variables),
    imageUrl: resolveVariablesInString(block.imageUrl, variables),
    bio: resolveVariablesInString(block.bio, variables),
  };
}

export function resolveVariablesInBlock(block: ContentBlock, variables: VariableRecord[]): ContentBlock {
  switch (block.type) {
    case 'heading':
      return { ...block, text: resolveVariablesInString(block.text, variables) };
    case 'text':
      return { ...block, html: resolveVariablesInString(block.html, variables) };
    case 'callout':
      return {
        ...block,
        title: resolveVariablesInString(block.title, variables),
        text: resolveVariablesInString(block.text, variables),
      };
    case 'card':
      return {
        ...block,
        title: resolveVariablesInString(block.title, variables),
        text: resolveVariablesInString(block.text, variables),
      };
    case 'grid':
      return { ...block, cells: block.cells.map((cell) => resolveVariablesInString(cell, variables)) };
    case 'image':
      return resolveImageBlock(block, variables);
    case 'hero':
      return resolveHeroBlock(block, variables);
    case 'button':
      return {
        ...block,
        text: resolveVariablesInString(block.text, variables),
        url: resolveVariablesInString(block.url, variables),
      };
    case 'references':
      return {
        ...block,
        heading: resolveVariablesInString(block.heading, variables),
        items: block.items.map((item) => ({
          authors: resolveVariablesInString(item.authors, variables),
          year: resolveVariablesInString(item.year, variables),
          title: resolveVariablesInString(item.title, variables),
          source: resolveVariablesInString(item.source, variables),
          doi: resolveVariablesInString(item.doi, variables),
        })),
      };
    case 'table':
      return {
        ...block,
        rows: block.rows.map((row) => row.map((cell) => resolveVariablesInString(cell, variables))),
      };
    case 'timeline':
      return {
        ...block,
        items: block.items.map((item) => ({
          title: resolveVariablesInString(item.title, variables),
          description: resolveVariablesInString(item.description, variables),
          date: resolveVariablesInString(item.date, variables),
        })),
      };
    case 'objectives':
      return {
        ...block,
        heading: resolveVariablesInString(block.heading, variables),
        items: block.items.map((item) => resolveVariablesInString(item, variables)),
      };
    case 'profileCard':
      return resolveProfileCardBlock(block, variables);
    case 'quote':
      return {
        ...block,
        text: resolveVariablesInString(block.text, variables),
        attribution: resolveVariablesInString(block.attribution, variables),
      };
    case 'linkCard':
      return {
        ...block,
        title: resolveVariablesInString(block.title, variables),
        text: resolveVariablesInString(block.text, variables),
        url: resolveVariablesInString(block.url, variables),
      };
    case 'columnsLayout':
      return {
        ...block,
        columns: block.columns.map((child) => resolveVariablesInBlock(child, variables)),
      };
    default:
      return block;
  }
}

export function resolveVariablesInBlocks(blocks: ContentBlock[], variables: VariableRecord[]): ContentBlock[] {
  return blocks.map((block) => resolveVariablesInBlock(block, variables));
}

export function findUnresolvedTokens(value: string): string[] {
  const matches = value.match(TOKEN_PATTERN) ?? [];
  return [...new Set(matches.map((match) => normalizeKey(match.replace(/[{}]/g, ''))))];
}

export function collectUnresolvedVariableKeys(blocks: ContentBlock[]): string[] {
  const collected = new Set<string>();

  const scan = (value: string) => {
    findUnresolvedTokens(value).forEach((token) => collected.add(token));
  };

  const scanBlock = (block: ContentBlock) => {
    switch (block.type) {
      case 'heading':
        scan(block.text);
        break;
      case 'text':
        scan(block.html);
        break;
      case 'callout':
        scan(block.title);
        scan(block.text);
        break;
      case 'card':
        scan(block.title);
        scan(block.text);
        break;
      case 'grid':
        block.cells.forEach(scan);
        break;
      case 'image':
        scan(block.src);
        scan(block.alt);
        scan(block.caption);
        break;
      case 'hero':
        scan(block.backgroundImage);
        scan(block.heading);
        scan(block.subtext);
        break;
      case 'button':
        scan(block.text);
        scan(block.url);
        break;
      case 'references':
        scan(block.heading);
        block.items.forEach((item) => {
          scan(item.authors);
          scan(item.year);
          scan(item.title);
          scan(item.source);
          scan(item.doi);
        });
        break;
      case 'table':
        block.rows.flat().forEach(scan);
        break;
      case 'timeline':
        block.items.forEach((item) => {
          scan(item.title);
          scan(item.description);
          scan(item.date);
        });
        break;
      case 'objectives':
        scan(block.heading);
        block.items.forEach(scan);
        break;
      case 'profileCard':
        scan(block.name);
        scan(block.role);
        scan(block.email);
        scan(block.imageUrl);
        scan(block.bio);
        break;
      case 'quote':
        scan(block.text);
        scan(block.attribution);
        break;
      case 'linkCard':
        scan(block.title);
        scan(block.text);
        scan(block.url);
        break;
      case 'columnsLayout':
        block.columns.forEach(scanBlock);
        break;
      default:
        break;
    }
  };

  blocks.forEach(scanBlock);
  return [...collected];
}
