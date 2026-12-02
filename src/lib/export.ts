import type { AssetRecord } from './assets';
import type { ContentBlock } from './block-types';
import { formatHtmlDocument, formatHtmlFragment } from './html-format';
import { generateFullHtml, type HtmlExportProfile } from './html-generator';
import { getThemeTokens } from './themes';
import type { VariableRecord } from './variables';
import { resolveVariablesInBlocks } from './variables';

export type ExportMode = 'fragment' | 'document';
export type { HtmlExportProfile };

interface HtmlDocumentOptions {
  title?: string;
}

interface BuildFragmentOptions {
  variables?: VariableRecord[];
  assetsById?: Record<string, AssetRecord>;
  profile?: HtmlExportProfile;
}

function applyAssetSources(block: ContentBlock, assetsById: Record<string, AssetRecord>): ContentBlock {
  switch (block.type) {
    case 'image':
      return block.assetId && assetsById[block.assetId]
        ? { ...block, src: assetsById[block.assetId].dataUrl, assetId: undefined }
        : block;
    case 'hero':
      return block.backgroundAssetId && assetsById[block.backgroundAssetId]
        ? { ...block, backgroundImage: assetsById[block.backgroundAssetId].dataUrl, backgroundAssetId: undefined }
        : block;
    case 'profileCard':
      return block.imageAssetId && assetsById[block.imageAssetId]
        ? { ...block, imageUrl: assetsById[block.imageAssetId].dataUrl, imageAssetId: undefined }
        : block;
    case 'columnsLayout':
      return {
        ...block,
        columns: block.columns.map((child) => applyAssetSources(child, assetsById)),
      };
    default:
      return block;
  }
}

export function prepareBlocksForOutput(
  blocks: ContentBlock[],
  options: BuildFragmentOptions = {},
): { metadataBlocks: ContentBlock[]; renderBlocks: ContentBlock[] } {
  const withAssets = blocks.map((block) => applyAssetSources(block, options.assetsById ?? {}));
  const renderBlocks = resolveVariablesInBlocks(withAssets, options.variables ?? []);
  return {
    metadataBlocks: withAssets,
    renderBlocks,
  };
}

export function buildHtmlFragment(
  blocks: ContentBlock[],
  themeId: string = 'nordic',
  accentColor?: string,
  options: BuildFragmentOptions = {},
): string {
  const prepared = prepareBlocksForOutput(blocks, options);
  const profile = options.profile ?? 'moodle';
  const html = generateFullHtml(prepared.renderBlocks, themeId, accentColor, prepared.metadataBlocks, profile);
  return formatHtmlFragment(html, { moodleSafe: profile === 'moodle' });
}

export function buildHtmlDocument(
  fragmentHtml: string,
  themeId: string,
  options: HtmlDocumentOptions = {},
): string {
  const themeTokens = getThemeTokens(themeId);
  const bgStyle = themeTokens.wrapperBg ? `background:${themeTokens.wrapperBg};` : '';
  const title = options.title ?? 'Content';

  return formatHtmlDocument(`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title></head><body style="margin:0;padding:0;${bgStyle}">${fragmentHtml}</body></html>`);
}

export function buildExportHtml(
  blocks: ContentBlock[],
  themeId: string,
  accentColor: string | undefined,
  mode: ExportMode,
  options: BuildFragmentOptions = {},
): string {
  const fragmentHtml = buildHtmlFragment(blocks, themeId, accentColor, options);
  return mode === 'document'
    ? buildHtmlDocument(fragmentHtml, themeId, { title: 'Noodle Content' })
    : fragmentHtml;
}
