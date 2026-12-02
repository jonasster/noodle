import { useEffect, useState } from 'react';
import { ALL_COLORS, COLOR_LABELS } from '@/lib/default-colors';

interface ColorPickerProps {
  value: string;
  onChange: (color: string) => void;
  label?: string;
}

const isValidHex = (v: string) => /^#[0-9A-Fa-f]{6}$/.test(v);

export function ColorPicker({ value, onChange, label }: ColorPickerProps) {
  const [hexInput, setHexInput] = useState(value);

  useEffect(() => {
    setHexInput(value);
  }, [value]);

  const handleHexChange = (raw: string) => {
    const v = raw.startsWith('#') ? raw : `#${raw}`;
    setHexInput(v);
    if (isValidHex(v)) {
      onChange(v);
    }
  };

  const handleSwatchClick = (color: string) => {
    setHexInput(color);
    onChange(color);
  };

  return (
    <div className="space-y-2">
      {label && <label className="text-xs font-medium text-muted-foreground">{label}</label>}
      <div className="flex flex-wrap gap-1.5">
        {ALL_COLORS.map((color) => (
          <button
            key={color}
            type="button"
            title={COLOR_LABELS[color] || color}
            onClick={() => handleSwatchClick(color)}
            className="h-6 w-6 rounded border-2 transition-transform hover:scale-110"
            style={{
              backgroundColor: color,
              borderColor: value === color ? '#000' : 'transparent',
            }}
          />
        ))}
      </div>
      <div className="flex items-center gap-2">
        <div
          className="h-6 w-6 shrink-0 rounded border"
          style={{ backgroundColor: isValidHex(hexInput) ? hexInput : value }}
        />
        <input
          type="text"
          value={hexInput}
          onChange={(e) => handleHexChange(e.target.value)}
          placeholder="#FF5500"
          maxLength={7}
          className="flex h-7 w-full rounded-lg border-[1.5px] border-input bg-card px-2 text-xs font-mono"
        />
      </div>
    </div>
  );
}
