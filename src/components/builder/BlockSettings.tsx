import { ContentBlock, HeadingBlock, TextBlock, CalloutBlock, CardBlock, GridBlock, ImageBlock, HeroBlock, ButtonBlock, DividerBlock, ReferencesBlock, TableBlock, TimelineBlock, ObjectivesBlock, ProfileCardBlock, QuoteBlock, LinkCardBlock, ColumnsLayoutBlock, ColumnsLayout, BlockType, createDefaultBlock, ImportPlaceholderBlock } from '@/lib/block-types';
import { ColorPicker } from './ColorPicker';
import { RichTextEditor } from './RichTextEditor';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Trash2 } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import type { AssetRecord } from '@/lib/assets';
import { AssetPicker } from './AssetPicker';

interface BlockSettingsProps {
  block: ContentBlock;
  onChange: (updated: ContentBlock) => void;
  assets?: AssetRecord[];
  onUploadAsset?: (file: File) => Promise<AssetRecord | null>;
  onDeleteAsset?: (assetId: string) => Promise<void> | void;
}

export function BlockSettings({ block, onChange, assets = [], onUploadAsset, onDeleteAsset }: BlockSettingsProps) {
  switch (block.type) {
    case 'heading': return <HeadingSettings block={block} onChange={onChange} />;
    case 'text': return <TextSettings block={block} onChange={onChange} />;
    case 'callout': return <CalloutSettings block={block} onChange={onChange} />;
    case 'card': return <CardSettings block={block} onChange={onChange} />;
    case 'grid': return <GridSettings block={block} onChange={onChange} />;
    case 'image': return <ImageSettings block={block} onChange={onChange} assets={assets} onUploadAsset={onUploadAsset} onDeleteAsset={onDeleteAsset} />;
    case 'hero': return <HeroSettings block={block} onChange={onChange} assets={assets} onUploadAsset={onUploadAsset} onDeleteAsset={onDeleteAsset} />;
    case 'button': return <ButtonSettings block={block} onChange={onChange} />;
    case 'divider': return <DividerSettings block={block} onChange={onChange} />;
    case 'references': return <ReferencesSettings block={block} onChange={onChange} />;
    case 'table': return <TableSettings block={block} onChange={onChange} />;
    case 'timeline': return <TimelineSettings block={block} onChange={onChange} />;
    case 'objectives': return <ObjectivesSettings block={block} onChange={onChange} />;
    case 'profileCard': return <ProfileCardSettings block={block} onChange={onChange} assets={assets} onUploadAsset={onUploadAsset} onDeleteAsset={onDeleteAsset} />;
    case 'quote': return <QuoteSettings block={block} onChange={onChange} />;
    case 'linkCard': return <LinkCardSettings block={block} onChange={onChange} />;
    case 'columnsLayout': return <ColumnsLayoutSettings block={block} onChange={onChange} assets={assets} onUploadAsset={onUploadAsset} onDeleteAsset={onDeleteAsset} />;
    case 'importPlaceholder': return <ImportPlaceholderSettings block={block} onChange={onChange} />;
  }
}

function HeadingSettings({ block, onChange }: { block: HeadingBlock; onChange: (b: ContentBlock) => void }) {
  return (
    <div className="space-y-3">
      <div><Label className="text-xs">Text</Label><Input value={block.text} onChange={e => onChange({ ...block, text: e.target.value })} /></div>
      <div><Label className="text-xs">Level</Label>
        <Select value={block.level} onValueChange={v => onChange({ ...block, level: v as typeof block.level })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>{['h1','h2','h3','h4'].map(l => <SelectItem key={l} value={l}>{l.toUpperCase()}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <div><Label className="text-xs">Alignment</Label>
        <Select value={block.alignment} onValueChange={v => onChange({ ...block, alignment: v as typeof block.alignment })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>{['left','center','right'].map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <ColorPicker label="Color" value={block.color} onChange={color => onChange({ ...block, color })} />
    </div>
  );
}

function TextSettings({ block, onChange }: { block: TextBlock; onChange: (b: ContentBlock) => void }) {
  return (
    <div className="space-y-3">
      <div><Label className="text-xs">Content</Label><RichTextEditor value={block.html} onChange={html => onChange({ ...block, html })} /></div>
      <div><Label className="text-xs">Alignment</Label>
        <Select value={block.alignment} onValueChange={v => onChange({ ...block, alignment: v as typeof block.alignment })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>{['left','center','right'].map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent>
        </Select>
      </div>
    </div>
  );
}

function CalloutSettings({ block, onChange }: { block: CalloutBlock; onChange: (b: ContentBlock) => void }) {
  return (
    <div className="space-y-3">
      <div><Label className="text-xs">Variant</Label>
        <Select value={block.variant} onValueChange={v => onChange({ ...block, variant: v as typeof block.variant })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>{['info','tip','warning','success'].map(v => <SelectItem key={v} value={v}>{v}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <div><Label className="text-xs">Title</Label><Input value={block.title} onChange={e => onChange({ ...block, title: e.target.value })} /></div>
      <div><Label className="text-xs">Text</Label><RichTextEditor value={block.text} onChange={text => onChange({ ...block, text })} /></div>
    </div>
  );
}

function CardSettings({ block, onChange }: { block: CardBlock; onChange: (b: ContentBlock) => void }) {
  return (
    <div className="space-y-3">
      <div><Label className="text-xs">Title</Label><Input value={block.title} onChange={e => onChange({ ...block, title: e.target.value })} /></div>
      <div><Label className="text-xs">Text</Label><RichTextEditor value={block.text} onChange={text => onChange({ ...block, text })} /></div>
      <ColorPicker label="Accent Color" value={block.accentColor} onChange={accentColor => onChange({ ...block, accentColor })} />
    </div>
  );
}

function LinkCardSettings({ block, onChange }: { block: LinkCardBlock; onChange: (b: ContentBlock) => void }) {
  return (
    <div className="space-y-3">
      <div><Label className="text-xs">Title</Label><Input value={block.title} onChange={e => onChange({ ...block, title: e.target.value })} /></div>
      <div><Label className="text-xs">Description</Label><RichTextEditor value={block.text} onChange={text => onChange({ ...block, text })} /></div>
      <div><Label className="text-xs">URL</Label><Input value={block.url} onChange={e => onChange({ ...block, url: e.target.value })} placeholder="https://..." /></div>
      <ColorPicker label="Accent Color" value={block.accentColor} onChange={accentColor => onChange({ ...block, accentColor })} />
    </div>
  );
}

function GridSettings({ block, onChange }: { block: GridBlock; onChange: (b: ContentBlock) => void }) {
  const updateCell = (i: number, val: string) => { const cells = [...block.cells]; cells[i] = val; onChange({ ...block, cells }); };
  const setColumns = (columns: number) => { const cells = Array.from({ length: columns }, (_, i) => block.cells[i] || `Column ${i + 1} content`); onChange({ ...block, columns: columns as GridBlock["columns"], cells }); };
  return (
    <div className="space-y-3">
      <div><Label className="text-xs">Columns</Label>
        <Select value={String(block.columns)} onValueChange={v => setColumns(Number(v))}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="2">2 columns</SelectItem><SelectItem value="3">3 columns</SelectItem></SelectContent>
        </Select>
      </div>
      {block.cells.map((cell, i) => (
        <div key={i}><Label className="text-xs">Column {i + 1}</Label><RichTextEditor value={cell} onChange={val => updateCell(i, val)} /></div>
      ))}
    </div>
  );
}

function ImageSettings({
  block,
  onChange,
  assets,
  onUploadAsset,
  onDeleteAsset,
}: {
  block: ImageBlock;
  onChange: (b: ContentBlock) => void;
  assets: AssetRecord[];
  onUploadAsset?: (file: File) => Promise<AssetRecord | null>;
  onDeleteAsset?: (assetId: string) => Promise<void> | void;
}) {
  return (
    <div className="space-y-3">
      {onUploadAsset && (
        <AssetPicker
          label="Image Source"
          urlValue={block.src}
          assetId={block.assetId}
          assets={assets}
          onUrlChange={(src) => onChange({ ...block, src, assetId: undefined })}
          onAssetSelect={(assetId) => onChange({ ...block, assetId })}
          onUploadAsset={onUploadAsset}
          onDeleteAsset={onDeleteAsset}
        />
      )}
      <div><Label className="text-xs">Alt Text</Label><Input value={block.alt} onChange={e => onChange({ ...block, alt: e.target.value })} /></div>
      <div><Label className="text-xs">Caption</Label><Input value={block.caption} onChange={e => onChange({ ...block, caption: e.target.value })} /></div>
      <div><Label className="text-xs">Width</Label>
        <Select value={block.width} onValueChange={v => onChange({ ...block, width: v })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>{['100%','75%','50%','25%'].map(w => <SelectItem key={w} value={w}>{w}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <div><Label className="text-xs">Alignment</Label>
        <Select value={block.alignment} onValueChange={v => onChange({ ...block, alignment: v as typeof block.alignment })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>{['left','center','right'].map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent>
        </Select>
      </div>
    </div>
  );
}

function HeroSettings({
  block,
  onChange,
  assets,
  onUploadAsset,
  onDeleteAsset,
}: {
  block: HeroBlock;
  onChange: (b: ContentBlock) => void;
  assets: AssetRecord[];
  onUploadAsset?: (file: File) => Promise<AssetRecord | null>;
  onDeleteAsset?: (assetId: string) => Promise<void> | void;
}) {
  return (
    <div className="space-y-3">
      <div><Label className="text-xs">Heading</Label><Input value={block.heading} onChange={e => onChange({ ...block, heading: e.target.value })} /></div>
      <div><Label className="text-xs">Subtext</Label><Input value={block.subtext} onChange={e => onChange({ ...block, subtext: e.target.value })} /></div>
      <div><Label className="text-xs">Background</Label>
        <Select value={block.backgroundType} onValueChange={v => onChange({ ...block, backgroundType: v as typeof block.backgroundType })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="color">Color</SelectItem><SelectItem value="image">Image</SelectItem></SelectContent>
        </Select>
      </div>
      {block.backgroundType === 'color' ? (
        <ColorPicker label="Background Color" value={block.backgroundColor} onChange={backgroundColor => onChange({ ...block, backgroundColor })} />
      ) : (
        <>
          {onUploadAsset && (
            <AssetPicker
              label="Background Image"
              urlValue={block.backgroundImage}
              assetId={block.backgroundAssetId}
              assets={assets}
              onUrlChange={(backgroundImage) => onChange({ ...block, backgroundImage, backgroundAssetId: undefined })}
              onAssetSelect={(backgroundAssetId) => onChange({ ...block, backgroundAssetId })}
              onUploadAsset={onUploadAsset}
              onDeleteAsset={onDeleteAsset}
            />
          )}
          {!onUploadAsset && <div><Label className="text-xs">Background Image URL</Label><Input value={block.backgroundImage} onChange={e => onChange({ ...block, backgroundImage: e.target.value })} /></div>}
        </>
      )}
    </div>
  );
}

function ButtonSettings({ block, onChange }: { block: ButtonBlock; onChange: (b: ContentBlock) => void }) {
  return (
    <div className="space-y-3">
      <div><Label className="text-xs">Label</Label><Input value={block.text} onChange={e => onChange({ ...block, text: e.target.value })} /></div>
      <div><Label className="text-xs">URL</Label><Input value={block.url} onChange={e => onChange({ ...block, url: e.target.value })} /></div>
      <div><Label className="text-xs">Alignment</Label>
        <Select value={block.alignment} onValueChange={v => onChange({ ...block, alignment: v as typeof block.alignment })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>{['left','center','right'].map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <ColorPicker label="Button Color" value={block.color} onChange={color => onChange({ ...block, color })} />
    </div>
  );
}

function DividerSettings({ block, onChange }: { block: DividerBlock; onChange: (b: ContentBlock) => void }) {
  return (
    <div className="space-y-3">
      <div><Label className="text-xs">Type</Label>
        <Select value={block.variant} onValueChange={v => onChange({ ...block, variant: v as typeof block.variant })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="line">Horizontal Line</SelectItem><SelectItem value="spacer">Spacer</SelectItem></SelectContent>
        </Select>
      </div>
      {block.variant === 'spacer' && (
        <div><Label className="text-xs">Height (px)</Label><Input type="number" value={block.spacerHeight} onChange={e => onChange({ ...block, spacerHeight: Number(e.target.value) })} /></div>
      )}
    </div>
  );
}

function ReferencesSettings({ block, onChange }: { block: ReferencesBlock; onChange: (b: ContentBlock) => void }) {
  const update = (i: number, key: keyof ReferencesBlock['items'][0], val: string) => { const items = block.items.map((it, idx) => idx === i ? { ...it, [key]: val } : it); onChange({ ...block, items }); };
  const add = () => onChange({ ...block, items: [...block.items, { authors: '', year: '', title: '', source: '', doi: '' }] });
  const remove = (i: number) => onChange({ ...block, items: block.items.filter((_, idx) => idx !== i) });
  return (
    <div className="space-y-3">
      <div><Label className="text-xs">Section Heading</Label><Input value={block.heading} onChange={e => onChange({ ...block, heading: e.target.value })} /></div>
      {block.items.map((item, i) => (
        <div key={i} className="space-y-1 rounded border p-2">
          <div className="flex items-center justify-between"><Label className="text-xs font-semibold">Reference {i + 1}</Label><Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => remove(i)}><Trash2 className="h-3 w-3" /></Button></div>
          <Input placeholder="Authors" value={item.authors} onChange={e => update(i, 'authors', e.target.value)} />
          <Input placeholder="Year" value={item.year} onChange={e => update(i, 'year', e.target.value)} />
          <Input placeholder="Title" value={item.title} onChange={e => update(i, 'title', e.target.value)} />
          <Input placeholder="Source" value={item.source} onChange={e => update(i, 'source', e.target.value)} />
          <Input placeholder="DOI / URL" value={item.doi} onChange={e => update(i, 'doi', e.target.value)} />
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={add} className="w-full"><Plus className="mr-1 h-3 w-3" />Add Reference</Button>
    </div>
  );
}

function TableSettings({ block, onChange }: { block: TableBlock; onChange: (b: ContentBlock) => void }) {
  const rowCount = block.rows.length;
  const colCount = block.rows[0]?.length || 1;

  const updateCell = (r: number, c: number, val: string) => {
    const rows = block.rows.map((row, ri) => ri === r ? row.map((cell, ci) => ci === c ? val : cell) : [...row]);
    onChange({ ...block, rows });
  };

  const setSize = (newRows: number, newCols: number) => {
    const rows = Array.from({ length: newRows }, (_, ri) =>
      Array.from({ length: newCols }, (_, ci) => block.rows[ri]?.[ci] ?? '')
    );
    onChange({ ...block, rows });
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <div className="flex-1"><Label className="text-xs">Rows</Label><Input type="number" min={1} max={20} value={rowCount} onChange={e => setSize(Math.max(1, Number(e.target.value)), colCount)} /></div>
        <div className="flex-1"><Label className="text-xs">Columns</Label><Input type="number" min={1} max={10} value={colCount} onChange={e => setSize(rowCount, Math.max(1, Number(e.target.value)))} /></div>
      </div>
      <div className="flex items-center gap-2">
        <Switch checked={block.hasHeader} onCheckedChange={hasHeader => onChange({ ...block, hasHeader })} />
        <Label className="text-xs">Header row</Label>
      </div>
      <ColorPicker label="Stripe Color" value={block.stripeColor} onChange={stripeColor => onChange({ ...block, stripeColor })} />
      <div className="space-y-1">
        {block.rows.map((row, ri) => (
          <div key={ri} className="flex gap-1">
            {row.map((cell, ci) => (
              <Input key={ci} className="text-xs h-7" value={cell} onChange={e => updateCell(ri, ci, e.target.value)} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function TimelineSettings({ block, onChange }: { block: TimelineBlock; onChange: (b: ContentBlock) => void }) {
  const update = (i: number, key: 'title' | 'description' | 'date', val: string) => {
    const items = block.items.map((it, idx) => idx === i ? { ...it, [key]: val } : it);
    onChange({ ...block, items });
  };
  const add = () => onChange({ ...block, items: [...block.items, { title: `Step ${block.items.length + 1}`, description: '', date: '' }] });
  const remove = (i: number) => onChange({ ...block, items: block.items.filter((_, idx) => idx !== i) });
  return (
    <div className="space-y-3">
      <ColorPicker label="Accent Color" value={block.color} onChange={color => onChange({ ...block, color })} />
      {block.items.map((item, i) => (
        <div key={i} className="space-y-1 rounded border p-2">
          <div className="flex items-center justify-between"><Label className="text-xs">Step {i + 1}</Label><Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => remove(i)}><Trash2 className="h-3 w-3" /></Button></div>
          <Input placeholder="Title" value={item.title} onChange={e => update(i, 'title', e.target.value)} />
          <Input placeholder="Date (optional)" value={item.date} onChange={e => update(i, 'date', e.target.value)} />
          <Textarea rows={2} placeholder="Description" value={item.description} onChange={e => update(i, 'description', e.target.value)} />
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={add} className="w-full"><Plus className="mr-1 h-3 w-3" />Add Step</Button>
    </div>
  );
}

function ObjectivesSettings({ block, onChange }: { block: ObjectivesBlock; onChange: (b: ContentBlock) => void }) {
  const update = (i: number, val: string) => { const items = [...block.items]; items[i] = val; onChange({ ...block, items }); };
  const add = () => onChange({ ...block, items: [...block.items, `Objective ${block.items.length + 1}`] });
  const remove = (i: number) => onChange({ ...block, items: block.items.filter((_, idx) => idx !== i) });
  return (
    <div className="space-y-3">
      <div><Label className="text-xs">Heading</Label><Input value={block.heading} onChange={e => onChange({ ...block, heading: e.target.value })} /></div>
      <ColorPicker label="Icon Color" value={block.iconColor} onChange={iconColor => onChange({ ...block, iconColor })} />
      {block.items.map((item, i) => (
        <div key={i} className="flex gap-1 items-center">
          <Input className="text-xs" value={item} onChange={e => update(i, e.target.value)} />
          <Button variant="ghost" size="icon" className="h-6 w-6 shrink-0" onClick={() => remove(i)}><Trash2 className="h-3 w-3" /></Button>
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={add} className="w-full"><Plus className="mr-1 h-3 w-3" />Add Objective</Button>
    </div>
  );
}

function ProfileCardSettings({
  block,
  onChange,
  assets,
  onUploadAsset,
  onDeleteAsset,
}: {
  block: ProfileCardBlock;
  onChange: (b: ContentBlock) => void;
  assets: AssetRecord[];
  onUploadAsset?: (file: File) => Promise<AssetRecord | null>;
  onDeleteAsset?: (assetId: string) => Promise<void> | void;
}) {
  return (
    <div className="space-y-3">
      <div><Label className="text-xs">Name</Label><Input value={block.name} onChange={e => onChange({ ...block, name: e.target.value })} /></div>
      <div><Label className="text-xs">Role</Label><Input value={block.role} onChange={e => onChange({ ...block, role: e.target.value })} /></div>
      <div><Label className="text-xs">Email</Label><Input value={block.email} onChange={e => onChange({ ...block, email: e.target.value })} /></div>
      {onUploadAsset ? (
        <AssetPicker
          label="Profile Photo"
          urlValue={block.imageUrl}
          assetId={block.imageAssetId}
          assets={assets}
          onUrlChange={(imageUrl) => onChange({ ...block, imageUrl, imageAssetId: undefined })}
          onAssetSelect={(imageAssetId) => onChange({ ...block, imageAssetId })}
          onUploadAsset={onUploadAsset}
          onDeleteAsset={onDeleteAsset}
        />
      ) : (
        <div><Label className="text-xs">Photo URL</Label><Input value={block.imageUrl} onChange={e => onChange({ ...block, imageUrl: e.target.value })} placeholder="https://..." /></div>
      )}
      <div><Label className="text-xs">Bio</Label><Textarea rows={3} value={block.bio} onChange={e => onChange({ ...block, bio: e.target.value })} /></div>
    </div>
  );
}

function QuoteSettings({ block, onChange }: { block: QuoteBlock; onChange: (b: ContentBlock) => void }) {
  return (
    <div className="space-y-3">
      <div><Label className="text-xs">Quote Text</Label><Textarea rows={3} value={block.text} onChange={e => onChange({ ...block, text: e.target.value })} /></div>
      <div><Label className="text-xs">Attribution</Label><Input value={block.attribution} onChange={e => onChange({ ...block, attribution: e.target.value })} placeholder="— Author Name" /></div>
      <ColorPicker label="Border Color" value={block.borderColor} onChange={borderColor => onChange({ ...block, borderColor })} />
    </div>
  );
}

function ImportPlaceholderSettings({ block, onChange }: { block: ImportPlaceholderBlock; onChange: (b: ContentBlock) => void }) {
  return (
    <div className="space-y-3">
      <div><Label className="text-xs">Title</Label><Input value={block.title} onChange={e => onChange({ ...block, title: e.target.value })} /></div>
      <div><Label className="text-xs">Moodle Type</Label><Input value={block.moodleType} onChange={e => onChange({ ...block, moodleType: e.target.value })} /></div>
      <div><Label className="text-xs">Description</Label><Textarea rows={4} value={block.description} onChange={e => onChange({ ...block, description: e.target.value })} /></div>
      <div><Label className="text-xs">Source Label</Label><Input value={block.sourceLabel} onChange={e => onChange({ ...block, sourceLabel: e.target.value })} /></div>
      <div><Label className="text-xs">Source Path</Label><Input value={block.sourcePath} onChange={e => onChange({ ...block, sourcePath: e.target.value })} /></div>
      <div className="flex items-center gap-2">
        <Switch checked={block.manualRebuild} onCheckedChange={manualRebuild => onChange({ ...block, manualRebuild })} />
        <Label className="text-xs">Manual rebuild required</Label>
      </div>
    </div>
  );
}

const CHILD_BLOCK_TYPES: { value: BlockType; label: string }[] = [
  { value: 'heading', label: 'Heading' },
  { value: 'text', label: 'Text' },
  { value: 'callout', label: 'Callout' },
  { value: 'card', label: 'Card' },
  { value: 'image', label: 'Image' },
  { value: 'button', label: 'Button' },
  { value: 'quote', label: 'Quote' },
  { value: 'objectives', label: 'Objectives' },
  { value: 'profileCard', label: 'Profile Card' },
  { value: 'table', label: 'Table' },
];

const LAYOUT_OPTIONS: { value: ColumnsLayout; label: string }[] = [
  { value: '50-50', label: '50% / 50%' },
  { value: '25-75', label: '25% / 75%' },
  { value: '75-25', label: '75% / 25%' },
  { value: '33-33-33', label: '33% / 33% / 33%' },
];

function getColumnCount(layout: ColumnsLayout): number {
  return layout === '33-33-33' ? 3 : 2;
}

function ColumnsLayoutSettings({
  block,
  onChange,
  assets,
  onUploadAsset,
  onDeleteAsset,
}: {
  block: ColumnsLayoutBlock;
  onChange: (b: ContentBlock) => void;
  assets: AssetRecord[];
  onUploadAsset?: (file: File) => Promise<AssetRecord | null>;
  onDeleteAsset?: (assetId: string) => Promise<void> | void;
}) {
  const changeLayout = (layout: ColumnsLayout) => {
    const count = getColumnCount(layout);
    const columns = Array.from({ length: count }, (_, i) => block.columns[i] || createDefaultBlock('text'));
    onChange({ ...block, layout, columns: columns.slice(0, count) });
  };

  const changeChildType = (i: number, type: BlockType) => {
    const columns = block.columns.map((col, idx) => idx === i ? createDefaultBlock(type) : col);
    onChange({ ...block, columns });
  };

  const updateChild = (i: number, updated: ContentBlock) => {
    const columns = block.columns.map((col, idx) => idx === i ? updated : col);
    onChange({ ...block, columns });
  };

  return (
    <div className="space-y-4">
      <div>
        <Label className="text-xs">Layout</Label>
        <Select value={block.layout} onValueChange={v => changeLayout(v as ColumnsLayout)}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            {LAYOUT_OPTIONS.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {block.columns.map((child, i) => (
        <div key={i} className="space-y-2 rounded border p-3">
          <Label className="text-xs font-semibold">Column {i + 1}</Label>
          <Select value={child.type} onValueChange={v => changeChildType(i, v as BlockType)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {CHILD_BLOCK_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
            </SelectContent>
          </Select>
          <div className="pl-2 border-l-2 border-muted">
            <BlockSettings
              block={child}
              onChange={updated => updateChild(i, updated)}
              assets={assets}
              onUploadAsset={onUploadAsset}
              onDeleteAsset={onDeleteAsset}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
