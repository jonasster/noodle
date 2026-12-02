import { ContentBlock, generateBlockId } from './block-types';
import { decodeBlockMetadata } from './noodle-metadata';

/**
 * Best-effort parser: converts raw HTML string into content blocks.
 * Uses DOMParser to walk through top-level elements.
 */
export function parseHtmlToBlocks(html: string): ContentBlock[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(`<div>${html}</div>`, 'text/html');
  const root = doc.body.firstElementChild;
  if (!root) return [];

  const metadataBlocks = Array.from(root.querySelectorAll('[data-noodle-block][data-noodle-payload]'))
    .map((element) => decodeBlockMetadata(element.getAttribute('data-noodle-payload') ?? ''))
    .filter((block): block is ContentBlock => Boolean(block))
    .map((block) => ({ ...block, id: generateBlockId() }));

  if (metadataBlocks.length > 0) {
    return metadataBlocks;
  }

  const blocks: ContentBlock[] = [];

  for (let i = 0; i < root.children.length; i++) {
    const el = root.children[i] as HTMLElement;
    const tag = el.tagName.toLowerCase();

    // Headings
    if (['h1', 'h2', 'h3', 'h4'].includes(tag)) {
      blocks.push({
        id: generateBlockId(),
        type: 'heading',
        level: tag as 'h1' | 'h2' | 'h3' | 'h4',
        text: el.textContent || '',
        alignment: 'left',
        color: el.style.color || '#211a52',
      });
      continue;
    }

    // Horizontal rules
    if (tag === 'hr') {
      blocks.push({ id: generateBlockId(), type: 'divider', variant: 'line', spacerHeight: 32 });
      continue;
    }

    // Tables
    if (tag === 'table') {
      const rows: string[][] = [];
      el.querySelectorAll('tr').forEach(tr => {
        const cells: string[] = [];
        tr.querySelectorAll('td, th').forEach(cell => cells.push(cell.textContent || ''));
        if (cells.length) rows.push(cells);
      });
      if (rows.length) {
        const firstRowHasTh = el.querySelector('tr')?.querySelector('th') !== null;
        blocks.push({ id: generateBlockId(), type: 'table', rows, hasHeader: firstRowHasTh, stripeColor: '#f8f8fa' });
      }
      continue;
    }

    // Images
    if (tag === 'img' || (tag === 'figure' && el.querySelector('img'))) {
      const img = tag === 'img' ? el : el.querySelector('img')!;
      blocks.push({
        id: generateBlockId(), type: 'image',
        src: img?.getAttribute('src') || '',
        assetId: undefined,
        alt: img?.getAttribute('alt') || '',
        caption: el.querySelector('figcaption')?.textContent || '',
        width: '100%', alignment: 'center',
      });
      continue;
    }

    // Fallback: text block
    const inner = el.innerHTML || el.textContent || '';
    if (inner.trim()) {
      if (el.tagName.toLowerCase() === 'div') {
        const buttonLink = el.querySelector('a[href]');
        const heading = el.querySelector('h1,h2,h3,h4');
        const image = el.querySelector('img');

        if (buttonLink && el.querySelector('a') === buttonLink && el.textContent?.trim() === buttonLink.textContent?.trim()) {
          blocks.push({
            id: generateBlockId(),
            type: 'button',
            text: buttonLink.textContent || 'Button',
            url: buttonLink.getAttribute('href') || '',
            color: '#211a52',
            alignment: 'left',
          });
          continue;
        }

        if (image && heading) {
          blocks.push({
            id: generateBlockId(),
            type: 'hero',
            backgroundType: image.getAttribute('src') ? 'image' : 'color',
            backgroundColor: '#211a52',
            backgroundImage: image.getAttribute('src') || '',
            backgroundAssetId: undefined,
            heading: heading.textContent || '',
            subtext: el.querySelector('p')?.textContent || '',
            textColor: '#ffffff',
          });
          continue;
        }
      }
      blocks.push({ id: generateBlockId(), type: 'text', html: el.outerHTML, alignment: 'left' });
    }
  }

  return blocks.length ? blocks : [{ id: generateBlockId(), type: 'text', html: html, alignment: 'left' }];
}
