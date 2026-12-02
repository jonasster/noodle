import type { ContentBlock } from './block-types';

export const NOODLE_METADATA_VERSION = '2';

export function encodeBlockMetadata(block: ContentBlock): string {
  return encodeURIComponent(JSON.stringify(block));
}

export function decodeBlockMetadata(payload: string): ContentBlock | null {
  try {
    return JSON.parse(decodeURIComponent(payload)) as ContentBlock;
  } catch {
    return null;
  }
}

export function wrapBlockHtml(block: ContentBlock, html: string): string {
  const payload = encodeBlockMetadata(block);
  return `<div data-noodle-block="${block.type}" data-noodle-version="${NOODLE_METADATA_VERSION}" data-noodle-payload="${payload}">${html}</div>`;
}
