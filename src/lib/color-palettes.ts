export interface ColorPaletteRecord {
  id: string;
  name: string;
  colors: string[];
  createdAt: string;
  updatedAt: string;
}

const STORAGE_KEY = 'noodle-custom-color-palettes';
const HEX_COLOR_PATTERN = /#?[0-9a-fA-F]{6}\b/g;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

export function normalizeHexColor(value: string): string | null {
  const trimmed = value.trim();
  const withHash = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;

  return /^#[0-9a-fA-F]{6}$/.test(withHash) ? withHash.toUpperCase() : null;
}

export function parsePaletteColors(input: string): string[] {
  const seen = new Set<string>();
  const colors: string[] = [];
  const matches = input.match(HEX_COLOR_PATTERN) ?? [];

  matches.forEach((match) => {
    const color = normalizeHexColor(match);
    if (color && !seen.has(color)) {
      seen.add(color);
      colors.push(color);
    }
  });

  return colors;
}

function validatePalette(value: unknown): value is ColorPaletteRecord {
  return isRecord(value)
    && isString(value.id)
    && isString(value.name)
    && Array.isArray(value.colors)
    && value.colors.every((color) => normalizeHexColor(color) === color.toUpperCase())
    && isString(value.createdAt)
    && isString(value.updatedAt);
}

function loadStoredPalettes(): ColorPaletteRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(validatePalette) : [];
  } catch {
    return [];
  }
}

function saveStoredPalettes(palettes: ColorPaletteRecord[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(palettes));
}

export function loadColorPalettes(): ColorPaletteRecord[] {
  return loadStoredPalettes();
}

export function saveColorPalette(name: string, colors: string[]): ColorPaletteRecord {
  const now = new Date().toISOString();
  const palette: ColorPaletteRecord = {
    id: `palette-${Date.now()}`,
    name: name.trim(),
    colors,
    createdAt: now,
    updatedAt: now,
  };
  const next = [...loadStoredPalettes(), palette];
  saveStoredPalettes(next);
  return palette;
}

export function deleteColorPalette(id: string): void {
  saveStoredPalettes(loadStoredPalettes().filter((palette) => palette.id !== id));
}
