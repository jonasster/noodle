import { describe, expect, it } from 'vitest';
import { createDefaultBlock } from './block-types';
import { buildExportHtml, buildHtmlDocument, buildHtmlFragment } from './export';
import { parseHtmlToBlocks } from './html-parser';

describe('export helpers', () => {
  it('builds a Moodle paste fragment without a document wrapper or Noodle metadata', () => {
    const html = buildHtmlFragment([createDefaultBlock('heading')], 'nordic', '#211a52');

    expect(html).not.toContain('<link href="https://fonts.googleapis.com');
    expect(html).not.toContain('data-noodle-payload');
    expect(html).toContain('<div style="max-width:1080px;margin:0 auto;padding:32px 24px;font-family:\'Inter\',sans-serif;">');
    expect(html).toContain('\n  <');
    expect(html).toContain('style=');
    expect(html).not.toContain('<!DOCTYPE html>');
  });

  it('keeps link cards free of inline SVG in Moodle paste output', () => {
    const html = buildHtmlFragment([createDefaultBlock('linkCard')], 'nordic', '#211a52');

    expect(html).not.toContain('<svg');
    expect(html).toContain('→');
  });

  it('strips script-like rich text from Moodle paste output', () => {
    const textBlock = {
      ...createDefaultBlock('text'),
      html: '<p onclick="alert(1)"><a href="javascript:alert(1)">Unsafe</a><script>alert(1)</script></p><iframe src="https://example.com"></iframe>',
    };
    const html = buildHtmlFragment([textBlock], 'nordic', '#211a52');

    expect(html).not.toContain('onclick');
    expect(html).not.toContain('javascript:');
    expect(html).not.toContain('<script');
    expect(html).not.toContain('<iframe');
    expect(html).toContain('<a>Unsafe</a>');
  });

  it('builds editable HTML with Noodle metadata for round-trip imports', () => {
    const block = createDefaultBlock('heading');
    const html = buildHtmlFragment([block], 'nordic', '#211a52', { profile: 'editable' });
    const parsed = parseHtmlToBlocks(html);

    expect(html).toContain('<link href="https://fonts.googleapis.com');
    expect(html).toContain('data-noodle-block="heading"');
    expect(html).toContain('data-noodle-payload');
    expect(parsed).toHaveLength(1);
    expect(parsed[0]).toMatchObject({ type: 'heading', text: block.text });
  });

  it('wraps fragments as a full HTML document', () => {
    const fragment = buildHtmlFragment([createDefaultBlock('text')], 'nordic', '#211a52');
    const html = buildHtmlDocument(fragment, 'nordic', { title: 'Test Title' });

    expect(html).toContain('<!DOCTYPE html>\n<html lang="en">');
    expect(html).toContain('<head>');
    expect(html).toContain('<body style="margin:0;padding:0;">');
    expect(html).toContain('<title>Test Title</title>');
  });

  it('switches output by export mode', () => {
    const blocks = [createDefaultBlock('hero')];

    expect(buildExportHtml(blocks, 'nordic', '#211a52', 'fragment')).not.toContain('<!DOCTYPE html>');
    expect(buildExportHtml(blocks, 'nordic', '#211a52', 'document')).toContain('<!DOCTYPE html>');
  });
});
