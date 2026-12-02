import { describe, expect, it } from 'vitest';
import { createDefaultBlock } from './block-types';
import { Snippet, filterSnippets } from './snippets';
import { PAGE_TEMPLATES, filterTemplates } from './templates';

describe('library search', () => {
  it('filters snippets by name', () => {
    const snippet = (id: string, name: string, block: Snippet['block']): Snippet => ({
      id, name, block, description: '', tags: [], favorite: false, createdAt: '', updatedAt: '',
    });
    const snippets = [
      snippet('1', 'CTA Button', createDefaultBlock('button')),
      snippet('2', 'Lecturer Profile', createDefaultBlock('profileCard')),
    ];

    expect(filterSnippets(snippets, 'cta')[0]).toMatchObject({ id: '1', name: 'CTA Button' });
  });

  it('filters templates by name and description', () => {
    const byName = filterTemplates(PAGE_TEMPLATES, 'weekly');
    const byDescription = filterTemplates(PAGE_TEMPLATES, 'assignment brief');

    expect(byName.map((template) => template.id)).toContain('weekly-plan');
    expect(byDescription.map((template) => template.id)).toContain('assignment-page');
  });
});
