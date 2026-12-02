import { BlockType, createDefaultBlock } from '@/lib/block-types';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Plus, Heading, Type, AlertCircle, CreditCard, Columns, ImageIcon, Sparkles, MousePointerClick, Minus, BookOpen, Table2, GitBranch, Target, UserCircle, Quote, LayoutGrid, ExternalLink } from 'lucide-react';
import { useState } from 'react';
import type { ContentBlock } from '@/lib/block-types';

const BLOCK_OPTIONS: { type: BlockType; label: string; icon: React.ElementType }[] = [
  { type: 'heading', label: 'Heading', icon: Heading },
  { type: 'text', label: 'Text', icon: Type },
  { type: 'callout', label: 'Callout', icon: AlertCircle },
  { type: 'card', label: 'Card', icon: CreditCard },
  { type: 'grid', label: 'Grid', icon: Columns },
  { type: 'image', label: 'Image', icon: ImageIcon },
  { type: 'hero', label: 'Hero Banner', icon: Sparkles },
  { type: 'button', label: 'Button', icon: MousePointerClick },
  { type: 'divider', label: 'Divider', icon: Minus },
  { type: 'table', label: 'Table', icon: Table2 },
  { type: 'timeline', label: 'Timeline', icon: GitBranch },
  { type: 'objectives', label: 'Learning Objectives', icon: Target },
  { type: 'profileCard', label: 'Profile Card', icon: UserCircle },
  { type: 'quote', label: 'Quote', icon: Quote },
  { type: 'linkCard', label: 'Link Card', icon: ExternalLink },
  { type: 'columnsLayout', label: 'Columns Layout', icon: LayoutGrid },
  { type: 'references', label: 'References (APA)', icon: BookOpen },
];

export { BLOCK_OPTIONS };

interface AddBlockMenuProps {
  onAdd: (block: ContentBlock) => void;
}

export function AddBlockMenu({ onAdd }: AddBlockMenuProps) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button size="sm" variant="gold" className="gap-1.5">
          <Plus className="h-4 w-4" />Add block
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-48 p-1" align="start">
        {BLOCK_OPTIONS.map(({ type, label, icon: Icon }) => (
          <button
            key={type}
            className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-sm transition-colors hover:bg-gold-tint"
            onClick={() => { onAdd(createDefaultBlock(type)); setOpen(false); }}
          >
            <Icon className="h-4 w-4 text-muted-foreground" />
            {label}
          </button>
        ))}
      </PopoverContent>
    </Popover>
  );
}

interface InlineBlockPickerProps {
  onPick: (block: ContentBlock) => void;
  children: React.ReactNode;
}

export function InlineBlockPicker({ onPick, children }: InlineBlockPickerProps) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent className="w-48 p-1" align="start">
        {BLOCK_OPTIONS.map(({ type, label, icon: Icon }) => (
          <button
            key={type}
            className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-sm transition-colors hover:bg-gold-tint"
            onClick={() => { onPick(createDefaultBlock(type)); setOpen(false); }}
          >
            <Icon className="h-4 w-4 text-muted-foreground" />
            {label}
          </button>
        ))}
      </PopoverContent>
    </Popover>
  );
}
