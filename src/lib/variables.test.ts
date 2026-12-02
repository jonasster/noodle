import { describe, expect, it } from 'vitest';
import { createDefaultBlock } from './block-types';
import { createVariableToken, resolveVariablesInBlocks, resolveVariablesInString } from './variables';

describe('variables', () => {
  it('resolves tokens in plain strings', () => {
    const result = resolveVariablesInString('Welcome to {{course_name}}', [
      { id: '1', key: 'course_name', label: 'Course name', value: 'Digital Methods' },
    ]);

    expect(result).toBe('Welcome to Digital Methods');
  });

  it('resolves tokens inside blocks without mutating token syntax elsewhere', () => {
    const block = {
      ...createDefaultBlock('button'),
      text: 'Open {{resource_name}}',
      url: 'https://example.com/{{resource_slug}}',
    };

    const [resolved] = resolveVariablesInBlocks([block], [
      { id: '1', key: 'resource_name', label: 'Resource name', value: 'Reading list' },
      { id: '2', key: 'resource_slug', label: 'Slug', value: 'week-1' },
    ]);

    expect(createVariableToken('resource_name')).toBe('{{resource_name}}');
    expect(resolved).toMatchObject({
      text: 'Open Reading list',
      url: 'https://example.com/week-1',
    });
  });
});
