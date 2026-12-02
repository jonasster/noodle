import { beforeEach, describe, expect, it } from 'vitest';
import { createDefaultBlock } from './block-types';
import { clearDraft, loadDraft, saveDraft } from './drafts';

describe('draft persistence', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('saves and reloads the active draft', () => {
    const saved = saveDraft({
      blocks: [createDefaultBlock('heading')],
      themeId: 'nordic',
      accentColor: '#211a52',
      isDarkMode: true,
    });

    const loaded = loadDraft();

    expect(loaded).toEqual(saved);
    expect(loaded?.version).toBe(1);
  });

  it('clears the stored draft', () => {
    saveDraft({
      blocks: [createDefaultBlock('text')],
      themeId: 'soft',
      accentColor: '#594fbf',
      isDarkMode: false,
    });

    clearDraft();

    expect(loadDraft()).toBeNull();
  });
});
