import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ContentBlock } from '@/lib/block-types';
import { GripVertical, Copy, Trash2, Heading, Type, AlertCircle, CreditCard, Columns, ImageIcon, Sparkles, MousePointerClick, Minus, BookOpen, Table2, GitBranch, Target, UserCircle, Quote, ArrowUp, ArrowDown, Save, LayoutGrid, ExternalLink, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { InlineBlockPicker } from './AddBlockMenu';

const BLOCK_ICONS: Record<string, React.ElementType> = {
  heading: Heading, text: Type, callout: AlertCircle, card: CreditCard, grid: Columns,
  image: ImageIcon, hero: Sparkles, button: MousePointerClick,
  divider: Minus, references: BookOpen, table: Table2, timeline: GitBranch,
  objectives: Target, profileCard: UserCircle, quote: Quote, linkCard: ExternalLink, columnsLayout: LayoutGrid, importPlaceholder: ShieldAlert,
};

const BLOCK_LABELS: Record<string, string> = {
  heading: 'Heading', text: 'Text', callout: 'Callout', card: 'Card', grid: 'Grid',
  image: 'Image', hero: 'Hero Banner', button: 'Button',
  divider: 'Divider', references: 'References', table: 'Table', timeline: 'Timeline',
  objectives: 'Objectives', profileCard: 'Profile Card', quote: 'Quote', linkCard: 'Link Card', columnsLayout: 'Columns Layout', importPlaceholder: 'Imported Placeholder',
};

function blockSummary(block: ContentBlock): string {
  switch (block.type) {
    case 'heading': return `${block.level.toUpperCase()}: ${block.text}`;
    case 'text': return block.html.replace(/<[^>]+>/g, '').slice(0, 40);
    case 'callout': return `${block.variant}: ${block.title}`;
    case 'card': return block.title;
    case 'grid': return `${block.columns}-col grid`;
    case 'image': return block.alt || 'Image';
    case 'hero': return block.heading;
    case 'button': return block.text;
    case 'divider': return block.variant;
    case 'references': return `${block.items.length} reference(s)`;
    case 'table': return `${block.rows.length}×${block.rows[0]?.length || 0}`;
    case 'timeline': return `${block.items.length} step(s)`;
    case 'objectives': return `${block.items.length} objective(s)`;
    case 'profileCard': return block.name;
    case 'quote': return block.text.slice(0, 30);
    case 'linkCard': return block.title;
    case 'columnsLayout': return `${block.layout} (${block.columns.length} cols)`;
    case 'importPlaceholder': return `${block.moodleType}: ${block.title}`;
  }
}

interface SortableBlockItemProps {
  block: ContentBlock;
  isSelected: boolean;
  onSelect: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onInsertAbove?: (block: ContentBlock) => void;
  onInsertBelow?: (block: ContentBlock) => void;
  onSaveSnippet?: () => void;
}

export function SortableBlockItem({ block, isSelected, onSelect, onDuplicate, onDelete, onInsertAbove, onInsertBelow, onSaveSnippet }: SortableBlockItemProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: block.id });
  const style = { transform: CSS.Transform.toString(transform), transition };
  const Icon = BLOCK_ICONS[block.type] || Type;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'group flex cursor-pointer items-center gap-2 rounded-[12px] border-[1.5px] p-2 text-card-foreground transition-colors duration-150',
        isSelected ? 'border-outline bg-gold-tint' : 'border-border bg-card hover:border-input',
        isDragging && 'opacity-50'
      )}
      onClick={onSelect}
    >
      <button {...attributes} {...listeners} aria-label={`Move ${BLOCK_LABELS[block.type]}`} className="cursor-grab touch-none rounded text-muted-foreground hover:text-foreground">
        <GripVertical className="h-4 w-4" />
      </button>
      <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
      <div className="flex-1 min-w-0">
        <p className="truncate text-[13px] font-medium">{BLOCK_LABELS[block.type]}</p>
        {block.type === 'columnsLayout' ? (
          <div className="flex gap-1 mt-1">
            {block.columns.map((child, i) => {
              const ChildIcon = BLOCK_ICONS[child.type] || Type;
              return (
                <div key={i} className="flex items-center gap-0.5 rounded-md bg-surface-3 px-1 py-0.5 text-[10px] text-muted-foreground">
                  <ChildIcon className="h-3 w-3" />
                  <span className="truncate max-w-[60px]">{BLOCK_LABELS[child.type]}</span>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="truncate text-[11px] text-muted-foreground">{blockSummary(block)}</p>
        )}
      </div>
      <div className="flex gap-0.5 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
        {onInsertAbove && (
          <InlineBlockPicker onPick={onInsertAbove}>
            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={e => e.stopPropagation()} title="Insert above"><ArrowUp className="h-3 w-3" /></Button>
          </InlineBlockPicker>
        )}
        {onInsertBelow && (
          <InlineBlockPicker onPick={onInsertBelow}>
            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={e => e.stopPropagation()} title="Insert below"><ArrowDown className="h-3 w-3" /></Button>
          </InlineBlockPicker>
        )}
        {onSaveSnippet && (
          <Button variant="ghost" size="icon" className="h-6 w-6" onClick={e => { e.stopPropagation(); onSaveSnippet(); }} title="Save as snippet"><Save className="h-3 w-3" /></Button>
        )}
        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={e => { e.stopPropagation(); onDuplicate(); }} title="Duplicate" aria-label="Duplicate"><Copy className="h-3 w-3" /></Button>
        <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={e => { e.stopPropagation(); onDelete(); }} title="Delete" aria-label="Delete"><Trash2 className="h-3 w-3" /></Button>
      </div>
    </div>
  );
}
