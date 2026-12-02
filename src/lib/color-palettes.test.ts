import { beforeEach, describe, expect, it } from 'vitest';
import {
  deleteColorPalette,
  loadColorPalettes,
  normalizeHexColor,
  parsePaletteColors,
  saveColorPalette,
} from './color-palettes';

describe('color palettes', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('normalizes valid six-digit hex colors', () => {
    expect(normalizeHexColor('211a52')).toBe('#211A52');
    expect(normalizeHexColor('#df8e2e')).toBe('#DF8E2E');
    expect(normalizeHexColor('#bad')).toBeNull();
    expect(normalizeHexColor('not-a-color')).toBeNull();
  });

  it('parses mixed pasted text into unique colors', () => {
    const colors = parsePaletteColors(`
      Brand colors: #211a52, 594fbf
      --accent: #df8e2e;
      duplicate: #211A52;
      invalid: #12345g;
    `);

    expect(colors).toEqual(['#211A52', '#594FBF', '#DF8E2E']);
  });

  it('saves and loads custom palettes from localStorage', () => {
    const palette = saveColorPalette('Brand test', ['#211A52', '#DF8E2E']);

    expect(loadColorPalettes()).toEqual([palette]);
  });

  it('deletes saved palettes', () => {
    const palette = saveColorPalette('Temporary', ['#211A52']);

    deleteColorPalette(palette.id);

    expect(loadColorPalettes()).toEqual([]);
  });

  it('loads safely when stored data is malformed', () => {
    localStorage.setItem('noodle-custom-color-palettes', '{bad json');

    expect(loadColorPalettes()).toEqual([]);
  });
});
