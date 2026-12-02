export type BlockType =
  | 'heading'
  | 'text'
  | 'callout'
  | 'card'
  | 'grid'
  | 'image'
  | 'hero'
  | 'button'
  | 'divider'
  | 'references'
  | 'table'
  | 'timeline'
  | 'objectives'
  | 'profileCard'
  | 'quote'
  | 'linkCard'
  | 'columnsLayout'
  | 'importPlaceholder';

export type HeadingLevel = 'h1' | 'h2' | 'h3' | 'h4';
export type Alignment = 'left' | 'center' | 'right';
export type CalloutVariant = 'info' | 'tip' | 'warning' | 'success';
export type GridColumns = 2 | 3;

export interface BaseBlock {
  id: string;
  type: BlockType;
}

export interface HeadingBlock extends BaseBlock {
  type: 'heading';
  level: HeadingLevel;
  text: string;
  alignment: Alignment;
  color: string;
}

export interface TextBlock extends BaseBlock {
  type: 'text';
  html: string;
  alignment: Alignment;
}

export interface CalloutBlock extends BaseBlock {
  type: 'callout';
  variant: CalloutVariant;
  title: string;
  text: string;
}

export interface CardBlock extends BaseBlock {
  type: 'card';
  title: string;
  text: string;
  accentColor: string;
}

export interface GridBlock extends BaseBlock {
  type: 'grid';
  columns: GridColumns;
  cells: string[];
}


export interface ImageBlock extends BaseBlock {
  type: 'image';
  src: string;
  assetId?: string;
  alt: string;
  caption: string;
  width: string;
  alignment: Alignment;
}

export interface HeroBlock extends BaseBlock {
  type: 'hero';
  backgroundType: 'color' | 'image';
  backgroundColor: string;
  backgroundImage: string;
  backgroundAssetId?: string;
  heading: string;
  subtext: string;
  textColor: string;
}

export interface ButtonBlock extends BaseBlock {
  type: 'button';
  text: string;
  url: string;
  color: string;
  alignment: Alignment;
}

export interface DividerBlock extends BaseBlock {
  type: 'divider';
  variant: 'line' | 'spacer';
  spacerHeight: number;
}

export interface ReferenceItem {
  authors: string;
  year: string;
  title: string;
  source: string;
  doi: string;
}

export interface ReferencesBlock extends BaseBlock {
  type: 'references';
  heading: string;
  items: ReferenceItem[];
}

// --- New block types ---

export interface TableBlock extends BaseBlock {
  type: 'table';
  rows: string[][];
  hasHeader: boolean;
  stripeColor: string;
}

export interface TimelineItemData {
  title: string;
  description: string;
  date: string;
}

export interface TimelineBlock extends BaseBlock {
  type: 'timeline';
  items: TimelineItemData[];
  color: string;
}

export interface ObjectivesBlock extends BaseBlock {
  type: 'objectives';
  heading: string;
  items: string[];
  iconColor: string;
}

export interface ProfileCardBlock extends BaseBlock {
  type: 'profileCard';
  name: string;
  role: string;
  email: string;
  imageUrl: string;
  imageAssetId?: string;
  bio: string;
}

export interface QuoteBlock extends BaseBlock {
  type: 'quote';
  text: string;
  attribution: string;
  borderColor: string;
}

export interface LinkCardBlock extends BaseBlock {
  type: 'linkCard';
  title: string;
  text: string;
  url: string;
  accentColor: string;
}

export interface ImportPlaceholderBlock extends BaseBlock {
  type: 'importPlaceholder';
  title: string;
  moodleType: string;
  description: string;
  sourceLabel: string;
  sourcePath: string;
  manualRebuild: boolean;
}

export type ColumnsLayout = '50-50' | '25-75' | '75-25' | '33-33-33';

export interface ColumnsLayoutBlock extends BaseBlock {
  type: 'columnsLayout';
  layout: ColumnsLayout;
  columns: ContentBlock[];
}

export type ContentBlock =
  | HeadingBlock
  | TextBlock
  | CalloutBlock
  | CardBlock
  | GridBlock
  | ImageBlock
  | HeroBlock
  | ButtonBlock
  | DividerBlock
  | ReferencesBlock
  | TableBlock
  | TimelineBlock
  | ObjectivesBlock
  | ProfileCardBlock
  | QuoteBlock
  | LinkCardBlock
  | ColumnsLayoutBlock
  | ImportPlaceholderBlock;

let _blockId = 0;
export function generateBlockId(): string {
  return `block-${Date.now()}-${++_blockId}`;
}

export type BlockOfType<T extends BlockType> = Extract<ContentBlock, { type: T }>;

export function createDefaultBlock<T extends BlockType>(type: T): BlockOfType<T> {
  return buildDefaultBlock(type) as BlockOfType<T>;
}

function buildDefaultBlock(type: BlockType): ContentBlock {
  const id = generateBlockId();
  switch (type) {
    case 'heading':
      return { id, type, level: 'h2', text: 'Heading', alignment: 'left', color: '#211a52' };
    case 'text':
      return { id, type, html: '<p>Enter your text here...</p>', alignment: 'left' };
    case 'callout':
      return { id, type, variant: 'info', title: 'Note', text: 'Enter callout text here.' };
    case 'card':
      return { id, type, title: 'Card Title', text: 'Card content goes here.', accentColor: '#211a52' };
    case 'image':
      return { id, type, src: '', assetId: undefined, alt: 'Image description', caption: '', width: '100%', alignment: 'center' };
    case 'hero':
      return { id, type, backgroundType: 'color', backgroundColor: '#211a52', backgroundImage: '', backgroundAssetId: undefined, heading: 'Hero Title', subtext: 'Subtitle text', textColor: '#ffffff' };
    case 'button':
      return { id, type, text: 'Click Here', url: '#', color: '#211a52', alignment: 'left' };
    case 'divider':
      return { id, type, variant: 'line', spacerHeight: 32 };
    case 'references':
      return { id, type, heading: 'References', items: [{ authors: 'Author, A. A.', year: '2023', title: 'Title of the article', source: 'Journal Name, 1(2), 10–20.', doi: '' }] };
    case 'grid':
      return { id, type, columns: 2, cells: ['Column 1 content', 'Column 2 content'] };
    case 'table':
      return { id, type, rows: [['Header 1', 'Header 2', 'Header 3'], ['Cell 1', 'Cell 2', 'Cell 3'], ['Cell 4', 'Cell 5', 'Cell 6']], hasHeader: true, stripeColor: '#f8f8fa' };
    case 'timeline':
      return { id, type, items: [{ title: 'Step 1', description: 'Description for step 1.', date: '' }], color: '#211a52' };
    case 'objectives':
      return { id, type, heading: 'Learning Objectives', items: ['Objective 1', 'Objective 2'], iconColor: '#211a52' };
    case 'profileCard':
      return { id, type, name: 'Name', role: 'Role', email: 'email@example.com', imageUrl: '', imageAssetId: undefined, bio: 'Short bio here.' };
    case 'quote':
      return { id, type, text: 'Enter quote text here...', attribution: '— Author Name', borderColor: '#594fbf' };
    case 'linkCard':
      return { id, type, title: 'Link Title', text: 'Description of the link destination.', url: '#', accentColor: '#211a52' };
    case 'columnsLayout':
      return { id, type, layout: '50-50', columns: [createDefaultBlock('text'), createDefaultBlock('image')] };
    case 'importPlaceholder':
      return {
        id,
        type,
        title: 'Imported Moodle item',
        moodleType: 'unsupported',
        description: 'This Moodle item could not be converted into editable Noodle blocks automatically.',
        sourceLabel: 'Imported source',
        sourcePath: '',
        manualRebuild: true,
      };
  }
}
