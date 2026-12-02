import { describe, expect, it } from 'vitest';
import type { ContentBlock } from './block-types';
import { buildPublishChecklist } from './publish-checklist';

describe('publish checklist', () => {
  it('flags missing alt text, empty image source, placeholder links, and heading skips', () => {
    const blocks: ContentBlock[] = [
      {
        id: 'hero-1',
        type: 'hero',
        backgroundType: 'color',
        backgroundColor: '#211a52',
        backgroundImage: '',
        heading: 'Course homepage',
        subtext: 'Welcome',
        textColor: '#ffffff',
      },
      { id: 'heading-1', type: 'heading', level: 'h3', text: 'Jumped heading', alignment: 'left', color: '#211a52' },
      { id: 'image-1', type: 'image', src: '', alt: '', caption: '', width: '100%', alignment: 'center' },
      { id: 'button-1', type: 'button', text: '', url: '#', color: '#211a52', alignment: 'left' },
      { id: 'link-card-1', type: 'linkCard', title: '', text: 'Desc', url: 'https://', accentColor: '#211a52' },
    ];

    const warnings = buildPublishChecklist(blocks);

    expect(warnings.map((warning) => warning.title)).toEqual(expect.arrayContaining([
      'Heading level jump',
      'Image is missing a source',
      'Image is missing alt text',
      'Button label is empty',
      'Button link needs a real URL',
      'Link card title is empty',
      'Link card URL needs a real destination',
    ]));
  });

  it('returns no warnings for a well-formed minimal page', () => {
    const blocks: ContentBlock[] = [
      {
        id: 'heading-1',
        type: 'heading',
        level: 'h1',
        text: 'Week 1 overview',
        alignment: 'left',
        color: '#211a52',
      },
      {
        id: 'text-1',
        type: 'text',
        html: '<p>Welcome to the module.</p>',
        alignment: 'left',
      },
      {
        id: 'button-1',
        type: 'button',
        text: 'Open reading list',
        url: 'https://example.com/reading-list',
        color: '#211a52',
        alignment: 'left',
      },
    ];

    expect(buildPublishChecklist(blocks)).toEqual([]);
  });
});
