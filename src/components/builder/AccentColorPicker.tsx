import { useMemo, useState } from 'react';
import { Paintbrush, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Textarea } from '@/components/ui/textarea';
import { ColorPicker } from '@/components/builder/ColorPicker';
import {
  ColorPaletteRecord,
  deleteColorPalette,
  loadColorPalettes,
  parsePaletteColors,
  saveColorPalette,
} from '@/lib/color-palettes';

interface AccentColorPickerProps {
  value: string;
  onChange: (color: string) => void;
}

function PaletteSwatch({
  color,
  isSelected,
  label,
  onSelect,
}: {
  color: string;
  isSelected: boolean;
  label: string;
  onSelect: (color: string) => void;
}) {
  return (
    <button
      type="button"
      title={label}
      onClick={() => onSelect(color)}
      className="h-6 w-6 rounded border-2 transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      style={{
        backgroundColor: color,
        borderColor: isSelected ? '#000' : 'transparent',
      }}
    />
  );
}

function CustomPaletteList({
  palettes,
  value,
  onChange,
  onDelete,
}: {
  palettes: ColorPaletteRecord[];
  value: string;
  onChange: (color: string) => void;
  onDelete: (id: string) => void;
}) {
  if (palettes.length === 0) {
    return (
      <p className="rounded-md border border-dashed border-border px-3 py-2 text-xs leading-5 text-muted-foreground">
        No custom palettes yet. Paste brand colors below to save your first one.
      </p>
    );
  }

  return (
    <div className="max-h-48 space-y-3 overflow-auto pr-1">
      {palettes.map((palette) => (
        <div key={palette.id} className="space-y-2 rounded-md border border-border/70 p-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-xs font-medium">{palette.name}</p>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-6 w-6 shrink-0 text-muted-foreground hover:text-destructive"
              title={`Delete ${palette.name}`}
              onClick={() => onDelete(palette.id)}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {palette.colors.map((color) => (
              <PaletteSwatch
                key={`${palette.id}-${color}`}
                color={color}
                isSelected={value.toUpperCase() === color}
                label={`${palette.name}: ${color}`}
                onSelect={onChange}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function AccentColorPicker({ value, onChange }: AccentColorPickerProps) {
  const [palettes, setPalettes] = useState<ColorPaletteRecord[]>(() => loadColorPalettes());
  const [paletteName, setPaletteName] = useState('');
  const [paletteInput, setPaletteInput] = useState('');
  const [paletteError, setPaletteError] = useState('');
  const parsedColors = useMemo(() => parsePaletteColors(paletteInput), [paletteInput]);

  const handleSavePalette = () => {
    const name = paletteName.trim();

    if (!name) {
      setPaletteError('Give this palette a name.');
      return;
    }

    if (parsedColors.length === 0) {
      setPaletteError('Paste at least one six-digit hex color.');
      return;
    }

    const palette = saveColorPalette(name, parsedColors);
    setPalettes((current) => [...current, palette]);
    setPaletteName('');
    setPaletteInput('');
    setPaletteError('');
  };

  const handleDeletePalette = (id: string) => {
    deleteColorPalette(id);
    setPalettes((current) => current.filter((palette) => palette.id !== id));
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="h-8 gap-1.5"
          title="Accent Color"
        >
          <div className="h-4 w-4 rounded-full border-[1.5px]" style={{ backgroundColor: value, borderColor: 'hsl(var(--outline))' }} />
          <Paintbrush className="h-3.5 w-3.5" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-3" align="start">
        <div className="space-y-4">
          <ColorPicker value={value} onChange={onChange} label="Accent Color" />

          <div className="space-y-2 border-t border-border pt-3">
            <div className="flex items-center justify-between gap-3">
              <Label className="text-xs font-medium text-muted-foreground">Custom palettes</Label>
              <span className="label-mono text-muted-foreground">
                {palettes.length} saved
              </span>
            </div>
            <CustomPaletteList
              palettes={palettes}
              value={value}
              onChange={onChange}
              onDelete={handleDeletePalette}
            />
          </div>

          <div className="space-y-2 border-t border-border pt-3">
            <Label className="text-xs font-medium text-muted-foreground">Import palette</Label>
            <Input
              value={paletteName}
              onChange={(event) => {
                setPaletteName(event.target.value);
                setPaletteError('');
              }}
              placeholder="Palette name"
              className="h-8 text-xs"
            />
            <Textarea
              value={paletteInput}
              onChange={(event) => {
                setPaletteInput(event.target.value);
                setPaletteError('');
              }}
              placeholder="#211A52, #594FBF, #DF8E2E"
              className="min-h-[74px] resize-y text-xs"
            />
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-muted-foreground">
                {parsedColors.length} color{parsedColors.length === 1 ? '' : 's'} found
              </span>
              <Button type="button" size="sm" className="h-8 gap-1.5" onClick={handleSavePalette}>
                <Plus className="h-3.5 w-3.5" />
                Save palette
              </Button>
            </div>
            {paletteError && (
              <p className="text-xs leading-5 text-destructive">{paletteError}</p>
            )}
            {parsedColors.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {parsedColors.map((color) => (
                  <PaletteSwatch
                    key={`preview-${color}`}
                    color={color}
                    isSelected={value.toUpperCase() === color}
                    label={`Preview ${color}`}
                    onSelect={onChange}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
