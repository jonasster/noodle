import type { ContentBlock, CalloutVariant } from './block-types';
import { getThemeTokens, type OutputThemeTokens } from './themes';
import { wrapBlockHtml } from './noodle-metadata';

const FONT_LINK = `<link href="https://fonts.googleapis.com/css2?family=Barlow:wght@900&family=Inter:wght@400;600;700&family=JetBrains+Mono:wght@400;700&display=swap" rel="stylesheet">`;

export type HtmlExportProfile = 'moodle' | 'editable';

interface RenderOptions {
  profile: HtmlExportProfile;
}

// Adaptive callout backgrounds: semi-transparent tints that work in both light and dark mode
const ADAPTIVE_CALLOUT_BG: Record<CalloutVariant, string> = {
  info: 'rgba(0,127,163,0.12)',
  tip: 'rgba(14,133,99,0.12)',
  warning: 'rgba(223,142,46,0.12)',
  success: 'rgba(92,175,141,0.12)',
};

const CALLOUT_STYLES: Record<CalloutVariant, { border: string; icon: string; emoji: string }> = {
  info: { border: '#007fa3', icon: 'ℹ️', emoji: '💬' },
  tip: { border: '#0e8563', icon: '💡', emoji: '✨' },
  warning: { border: '#df8e2e', icon: '⚠️', emoji: '🔔' },
  success: { border: '#5caf8d', icon: '✅', emoji: '🎉' },
};

function textAlign(a: string) {
  return a !== 'left' ? `text-align:${a};` : '';
}

/** Resolve accent-block-shadow token to actual CSS value */
function resolveBlockShadow(shadow: string, accentColor: string, opacity?: number): string {
  if (shadow === 'accent-block-shadow') {
    if (opacity !== undefined) {
      // Convert hex to rgba
      const hex = accentColor.replace('#', '');
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      return `5px 5px 0 rgba(${r},${g},${b},${opacity})`;
    }
    return `5px 5px 0 ${accentColor}`;
  }
  return shadow;
}

function isSolidBlockShadow(s: string): boolean {
  if (!s || s === 'none') return false;
  return s === 'accent-block-shadow' || /^\d+px\s+\d+px\s+0(px)?\s+/.test(s.trim());
}

/** Transform theme tokens to adaptive values for Moodle dark/light compatibility */
function adaptiveTokens(t: OutputThemeTokens): OutputThemeTokens {
  return {
    ...t,
    // Text — inherit from Moodle page
    textColor: 'inherit',
    headingColor: 'inherit',
    cardTextColor: 'inherit',
    timelineHeadingColor: 'inherit',
    mutedTextColor: 'inherit', // will use opacity:0.6 instead

    // Backgrounds — semi-transparent for subtle contrast in both modes
    cardBg: 'rgba(128,128,128,0.06)',
    quoteBg: 'rgba(128,128,128,0.04)',
    objectivesBg: 'rgba(128,128,128,0.04)',

    // Shadows — keep solid block shadows (e.g. "5px 5px 0 #000"), remove blurred ones
    cardShadow: isSolidBlockShadow(t.cardShadow) ? t.cardShadow : 'none',
    profileCardShadow: isSolidBlockShadow(t.profileCardShadow) ? t.profileCardShadow : 'none',

    // Borders — neutral semi-transparent
    dividerColor: 'rgba(128,128,128,0.15)',
    tableBorderColor: 'rgba(128,128,128,0.15)',

    // No wrapper — always inherit from Moodle
    wrapperBg: null,
    wrapperColor: null,
  };
}

// ─── HEADING ────────────────────────────────────────────────
function renderHeading(block: Extract<ContentBlock, { type: 'heading' }>, t: OutputThemeTokens): string {
  const sizes: Record<string, string> = { h1: '36px', h2: '28px', h3: '22px', h4: '18px' };
  const base = `font-family:'Barlow',sans-serif;font-weight:900;font-size:${sizes[block.level]};margin:0 0 16px 0;${textAlign(block.alignment)}`;

  // No explicit color — inherits from Moodle page
  let decoration = '';
  switch (t.headingDecoration) {
    case 'underline':
      if (block.level === 'h2') {
        decoration = `<div style="width:40px;height:3px;background:${t.accentColor};margin-top:8px;border-radius:2px;"></div>`;
      }
      break;
    case 'uppercase-spaced':
      return `<${block.level} style="${base}text-transform:uppercase;letter-spacing:3px;font-size:${block.level === 'h1' ? '32px' : block.level === 'h2' ? '24px' : '18px'};">${block.text}</${block.level}>`;
    case 'small-caps':
      if (block.level === 'h2' || block.level === 'h3') {
        return `<${block.level} style="${base}font-variant:small-caps;letter-spacing:1px;">${block.text}</${block.level}>`;
      }
      break;
    case 'numbered':
      if (block.level === 'h2') {
        return `<${block.level} style="${base}"><span style="font-family:'JetBrains Mono',monospace;font-size:14px;color:${t.accentColor};margin-right:8px;">§</span>${block.text}</${block.level}>`;
      }
      break;
    case 'uppercase-bold':
      return `<${block.level} style="${base}text-transform:uppercase;font-size:${block.level === 'h1' ? '42px' : block.level === 'h2' ? '34px' : block.level === 'h3' ? '26px' : '20px'};">${block.text}</${block.level}>`;
    case 'gradient-underline':
      if (block.level === 'h2') {
        decoration = `<div style="width:60px;height:3px;background:linear-gradient(90deg,${t.accentColor},${t.linkColor});margin-top:8px;border-radius:2px;"></div>`;
      }
      break;
  }

  return `<${block.level} style="${base}">${block.text}</${block.level}>${decoration}`;
}

// ─── TEXT ────────────────────────────────────────────────────
function renderText(block: Extract<ContentBlock, { type: 'text' }>, t: OutputThemeTokens): string {
  return `<div style="font-family:'Inter',sans-serif;font-size:16px;line-height:1.7;margin:0 0 16px 0;${textAlign(block.alignment)}">${block.html}</div>`;
}

// ─── CALLOUT ────────────────────────────────────────────────
function renderCallout(block: Extract<ContentBlock, { type: 'callout' }>, t: OutputThemeTokens): string {
  const s = CALLOUT_STYLES[block.variant];
  const adaptiveBg = ADAPTIVE_CALLOUT_BG[block.variant];

  switch (t.calloutStyle) {
    case 'terminal':
      return `<div style="background:${t.cardBg};border:1px solid ${t.tableBorderColor};border-left:3px solid ${s.border};border-radius:${t.calloutRadius};padding:16px 20px;margin:0 0 16px 0;font-family:'JetBrains Mono',monospace;font-size:14px;line-height:1.6;"><strong style="display:block;margin-bottom:6px;color:${s.border};font-family:'JetBrains Mono',monospace;font-size:13px;text-transform:uppercase;letter-spacing:1px;">&gt; ${block.title}</strong><span style="opacity:0.7;">${block.text}</span></div>`;
    case 'minimal':
      return `<div style="border-left:4px solid ${s.border};padding:12px 20px;margin:0 0 16px 0;font-family:'Inter',sans-serif;font-size:15px;line-height:1.6;"><strong style="display:block;margin-bottom:4px;">${s.icon} ${block.title}</strong>${block.text}</div>`;
    case 'pill':
      return `<div style="background:${adaptiveBg};border-radius:${t.calloutRadius};padding:20px 24px;margin:0 0 16px 0;font-family:'Inter',sans-serif;font-size:15px;line-height:1.6;"><strong style="display:block;margin-bottom:6px;font-size:16px;">${s.emoji} ${block.title}</strong>${block.text}</div>`;
    case 'annotation': {
      const corner = `position:absolute;width:12px;height:12px;border-color:${s.border};`;
      return `<div style="position:relative;border:1px solid ${s.border};border-radius:${t.calloutRadius};padding:20px 24px;margin:0 0 16px 0;font-family:'JetBrains Mono',monospace;font-size:14px;line-height:1.6;background:${t.cardBg};"><div style="${corner}top:-1px;left:-1px;border-top:3px solid;border-left:3px solid;"></div><div style="${corner}top:-1px;right:-1px;border-top:3px solid;border-right:3px solid;"></div><div style="${corner}bottom:-1px;left:-1px;border-bottom:3px solid;border-left:3px solid;"></div><div style="${corner}bottom:-1px;right:-1px;border-bottom:3px solid;border-right:3px solid;"></div><strong style="display:block;margin-bottom:6px;color:${t.accentColor};font-size:12px;text-transform:uppercase;letter-spacing:1px;">[ ${block.title} ]</strong><span style="font-family:'Inter',sans-serif;font-size:15px;">${block.text}</span></div>`;
    }
    case 'bold-block':
      return `<div style="background:${t.accentColor};padding:20px 24px;margin:0 0 16px 0;font-family:'Inter',sans-serif;font-size:15px;line-height:1.6;color:#FFFFFF;"><strong style="display:block;margin-bottom:6px;font-size:16px;text-transform:uppercase;letter-spacing:1px;">${s.icon} ${block.title}</strong>${block.text}</div>`;
    case 'sleek':
      return `<div style="background:${t.cardBg};border-left:3px solid ${t.accentColor};border-radius:${t.calloutRadius};padding:16px 20px;margin:0 0 16px 0;font-family:'Inter',sans-serif;font-size:14px;line-height:1.6;"><strong style="display:block;margin-bottom:6px;font-size:14px;">${s.icon} ${block.title}</strong><span style="opacity:0.7;">${block.text}</span></div>`;
    case 'notion-tint':
      return `<div style="background:${adaptiveBg};border-radius:${t.calloutRadius};padding:16px 20px;margin:0 0 16px 0;font-family:'Inter',sans-serif;font-size:15px;line-height:1.6;"><strong style="display:block;margin-bottom:4px;">${s.icon} ${block.title}</strong>${block.text}</div>`;
    case 'gradient-bar':
      return `<div style="background:${t.cardBg};border-left:4px solid;border-image:linear-gradient(to bottom,${t.accentColor},${t.linkColor}) 1;border-radius:${t.calloutRadius};padding:16px 20px;margin:0 0 16px 0;font-family:'Inter',sans-serif;font-size:15px;line-height:1.6;box-shadow:${t.cardShadow};"><strong style="display:block;margin-bottom:4px;">${s.icon} ${block.title}</strong>${block.text}</div>`;
    default: // classic
      return `<div style="background:${adaptiveBg};border-left:4px solid ${s.border};border-radius:${t.calloutRadius};padding:16px 20px;margin:0 0 16px 0;font-family:'Inter',sans-serif;font-size:15px;line-height:1.6;"><strong style="display:block;margin-bottom:4px;">${s.icon} ${block.title}</strong>${block.text}</div>`;
  }
}

// ─── CARD ───────────────────────────────────────────────────
function renderCard(block: Extract<ContentBlock, { type: 'card' }>, t: OutputThemeTokens): string {
  const base = `background:${t.cardBg};border-radius:${t.cardRadius};box-shadow:${t.cardShadow};padding:24px;margin:0 0 16px 0;font-family:'Inter',sans-serif;`;
  const title = `<strong style="font-size:18px;display:block;margin-bottom:8px;">${block.title}</strong>`;
  const text = `<p style="font-size:15px;line-height:1.6;opacity:0.7;margin:0;">${block.text}</p>`;

  switch (t.cardBorderStyle) {
    case 'left-accent':
      return `<div style="${base}border-left:4px solid ${block.accentColor};">${title}${text}</div>`;
    case 'bottom-rule':
      return `<div style="padding:24px 0;margin:0 0 16px 0;font-family:'Inter',sans-serif;border-bottom:3px solid ${block.accentColor};">${title}${text}</div>`;
    case 'gradient-top':
      return `<div style="${base}border-top:none;overflow:hidden;position:relative;"><div style="position:absolute;top:0;left:0;right:0;height:4px;background:linear-gradient(90deg,${t.accentColor},${t.linkColor}80);"></div>${title}${text}</div>`;
    case 'dashed':
      return `<div style="border:2px dashed ${t.tableBorderColor};border-radius:${t.cardRadius};padding:24px;margin:0 0 16px 0;font-family:'Inter',sans-serif;background:${t.cardBg};"><span style="font-family:'JetBrains Mono',monospace;font-size:10px;text-transform:uppercase;letter-spacing:2px;color:${t.accentColor};display:block;margin-bottom:8px;">CARD</span>${title}${text}</div>`;
    case 'subtle-border':
      return `<div style="${base}border:1px solid ${t.tableBorderColor};">${title}${text}</div>`;
    case 'block-shadow': {
      const shadow = resolveBlockShadow(t.cardShadow, block.accentColor);
      return `<div style="background:${t.cardBg};border-radius:${t.cardRadius};box-shadow:${shadow};border:2px solid ${block.accentColor};padding:24px;margin:0 0 20px 0;font-family:'Inter',sans-serif;">${title}${text}</div>`;
    }
    default: // top-accent
      return `<div style="${base}border-top:${t.id === 'brutalist' ? '5px' : '4px'} solid ${block.accentColor};">${title}${text}</div>`;
  }
}

// ─── LINK CARD ──────────────────────────────────────────────
function renderLinkCard(block: Extract<ContentBlock, { type: 'linkCard' }>, t: OutputThemeTokens, options: RenderOptions): string {
  const icon = options.profile === 'moodle'
    ? `<span aria-hidden="true" style="font-family:'Inter',sans-serif;font-size:18px;font-weight:700;color:${block.accentColor};line-height:1;">&rarr;</span>`
    : `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="${block.accentColor}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>`;
  const iconWrap = `<span style="position:absolute;top:16px;right:16px;line-height:0;">${icon}</span>`;
  const title = `<strong style="font-size:18px;display:block;margin-bottom:8px;">${block.title}</strong>`;
  const text = `<p style="font-size:15px;line-height:1.6;opacity:0.7;margin:0;">${block.text}</p>`;
  const base = `position:relative;display:block;background:${t.cardBg};border-radius:${t.cardRadius};box-shadow:${t.cardShadow};padding:24px;padding-right:48px;margin:0 0 16px 0;font-family:'Inter',sans-serif;text-decoration:none;color:inherit;`;

  switch (t.cardBorderStyle) {
    case 'left-accent':
      return `<a href="${block.url}" style="${base}border-left:4px solid ${block.accentColor};">${iconWrap}${title}${text}</a>`;
    case 'bottom-rule':
      return `<a href="${block.url}" style="position:relative;display:block;padding:24px 48px 24px 0;margin:0 0 16px 0;font-family:'Inter',sans-serif;border-bottom:3px solid ${block.accentColor};text-decoration:none;color:inherit;">${iconWrap}${title}${text}</a>`;
    case 'gradient-top':
      return `<a href="${block.url}" style="${base}border-top:none;overflow:hidden;"><div style="position:absolute;top:0;left:0;right:0;height:4px;background:linear-gradient(90deg,${t.accentColor},${t.linkColor}80);"></div>${iconWrap}${title}${text}</a>`;
    case 'dashed':
      return `<a href="${block.url}" style="position:relative;display:block;border:2px dashed ${t.tableBorderColor};border-radius:${t.cardRadius};padding:24px;padding-right:48px;margin:0 0 16px 0;font-family:'Inter',sans-serif;background:${t.cardBg};text-decoration:none;color:inherit;"><span style="font-family:'JetBrains Mono',monospace;font-size:10px;text-transform:uppercase;letter-spacing:2px;color:${t.accentColor};display:block;margin-bottom:8px;">LINK</span>${iconWrap}${title}${text}</a>`;
    case 'subtle-border':
      return `<a href="${block.url}" style="${base}border:1px solid ${t.tableBorderColor};">${iconWrap}${title}${text}</a>`;
    case 'block-shadow': {
      const shadow = resolveBlockShadow(t.cardShadow, block.accentColor);
      return `<a href="${block.url}" style="position:relative;display:block;background:${t.cardBg};border-radius:${t.cardRadius};box-shadow:${shadow};border:2px solid ${block.accentColor};padding:24px;padding-right:48px;margin:0 0 20px 0;font-family:'Inter',sans-serif;text-decoration:none;color:inherit;">${iconWrap}${title}${text}</a>`;
    }
    default: // top-accent
      return `<a href="${block.url}" style="${base}border-top:${t.id === 'brutalist' ? '5px' : '4px'} solid ${block.accentColor};">${iconWrap}${title}${text}</a>`;
  }
}

// ─── QUOTE ──────────────────────────────────────────────────
function renderQuote(block: Extract<ContentBlock, { type: 'quote' }>, t: OutputThemeTokens): string {
  const attr = block.attribution ? `<p style="font-family:'Inter',sans-serif;font-size:14px;opacity:0.6;margin:8px 0 0 0;font-style:normal;">${block.attribution}</p>` : '';

  switch (t.quoteStyle) {
    case 'decorative-mark':
      return `<blockquote style="position:relative;border-left:4px solid ${block.borderColor};margin:0 0 16px 0;padding:24px 24px 16px 32px;background:${t.quoteBg};border-radius:${t.quoteBorderRadius};"><span style="position:absolute;top:-8px;left:12px;font-size:60px;color:${t.accentColor};opacity:0.15;font-family:Georgia,serif;line-height:1;">"</span><p style="font-family:'Inter',sans-serif;font-size:16px;line-height:1.7;margin:0;font-style:italic;">${block.text}</p>${attr}</blockquote>`;
    case 'double-bar':
      return `<blockquote style="border-left:4px double ${t.accentColor};margin:0 0 16px 0;padding:16px 24px;background:${t.quoteBg};border-radius:${t.quoteBorderRadius};"><p style="font-family:'Inter',sans-serif;font-size:16px;line-height:1.7;margin:0;font-style:italic;">${block.text}</p>${attr}</blockquote>`;
    case 'indent-only':
      return `<blockquote style="margin:0 0 16px 40px;padding:0;"><p style="font-family:'Inter',sans-serif;font-size:16px;line-height:1.7;margin:0;font-style:italic;">${block.text}</p>${attr}</blockquote>`;
    case 'watermark':
      return `<blockquote style="position:relative;margin:0 0 16px 0;padding:24px 28px;background:${t.quoteBg};border-radius:${t.quoteBorderRadius};overflow:hidden;"><span style="position:absolute;top:-10px;left:10px;font-size:120px;color:${t.accentColor};opacity:0.06;font-family:Georgia,serif;line-height:1;">"</span><p style="position:relative;font-family:'Inter',sans-serif;font-size:16px;line-height:1.7;margin:0;font-style:italic;">${block.text}</p>${attr}</blockquote>`;
    case 'bracket':
      return `<blockquote style="margin:0 0 16px 0;padding:16px 24px 16px 32px;border-left:3px solid ${t.accentColor};background:${t.quoteBg};border-radius:${t.quoteBorderRadius};font-family:'JetBrains Mono',monospace;"><p style="font-family:'Inter',sans-serif;font-size:16px;line-height:1.7;margin:0;font-style:italic;">${block.text}</p>${attr}</blockquote>`;
    case 'thick-rule':
      return `<blockquote style="border-left:8px solid ${block.borderColor};margin:0 0 16px 0;padding:16px 24px;"><p style="font-family:'Inter',sans-serif;font-size:17px;line-height:1.7;margin:0;font-weight:600;">${block.text}</p>${attr}</blockquote>`;
    case 'thin-line':
      return `<blockquote style="border-left:1px solid ${t.accentColor};margin:0 0 16px 0;padding:12px 20px;"><p style="font-family:'Inter',sans-serif;font-size:15px;line-height:1.7;margin:0;font-style:italic;">${block.text}</p>${attr}</blockquote>`;
    case 'gradient-bar':
      return `<blockquote style="border-left:4px solid;border-image:linear-gradient(to bottom,${t.accentColor},${t.linkColor}) 1;margin:0 0 16px 0;padding:16px 24px;background:${t.quoteBg};border-radius:${t.quoteBorderRadius};"><p style="font-family:'Inter',sans-serif;font-size:16px;line-height:1.7;margin:0;font-style:italic;">${block.text}</p>${attr}</blockquote>`;
    default:
      return `<blockquote style="border-left:4px solid ${block.borderColor};margin:0 0 16px 0;padding:16px 24px;background:${t.quoteBg};border-radius:${t.quoteBorderRadius};"><p style="font-family:'Inter',sans-serif;font-size:16px;line-height:1.7;margin:0;font-style:italic;">${block.text}</p>${attr}</blockquote>`;
  }
}

// ─── TABLE ──────────────────────────────────────────────────
function renderTable(block: Extract<ContentBlock, { type: 'table' }>, t: OutputThemeTokens): string {
  const headerRow = block.hasHeader && block.rows.length > 0
    ? `<tr>${block.rows[0].map(c => `<th style="padding:10px 14px;font-family:'Inter',sans-serif;font-weight:700;font-size:14px;color:${t.tableHeaderColor};background:${t.tableHeaderBg};border:1px solid ${t.tableBorderColor};text-align:left;">${c}</th>`).join('')}</tr>`
    : '';
  const stripeAlpha = 'rgba(128,128,128,0.04)';
  const dataRows = (block.hasHeader ? block.rows.slice(1) : block.rows).map((row, ri) => {
    const bg = ri % 2 === 1 ? `background:${stripeAlpha};` : '';
    return `<tr>${row.map(c => `<td style="padding:10px 14px;font-family:'Inter',sans-serif;font-size:14px;border:1px solid ${t.tableBorderColor};${bg}">${c}</td>`).join('')}</tr>`;
  }).join('');

  switch (t.tableStyle) {
    case 'rounded':
      return `<div style="border-radius:8px;overflow:hidden;margin:0 0 16px 0;border:1px solid ${t.tableBorderColor};"><table style="width:100%;border-collapse:collapse;">${headerRow}${dataRows}</table></div>`;
    case 'dark-accent': {
      const accentHeader = block.hasHeader && block.rows.length > 0
        ? `<tr>${block.rows[0].map(c => `<th style="padding:10px 14px;font-family:'JetBrains Mono',monospace;font-weight:700;font-size:13px;color:${t.tableHeaderColor};background:${t.tableHeaderBg};border:1px solid ${t.tableBorderColor};border-bottom:2px solid ${t.accentColor};text-align:left;">${c}</th>`).join('')}</tr>`
        : '';
      return `<table style="width:100%;border-collapse:collapse;margin:0 0 16px 0;">${accentHeader}${dataRows}</table>`;
    }
    case 'double-rule': {
      const doubleHeader = block.hasHeader && block.rows.length > 0
        ? `<tr>${block.rows[0].map(c => `<th style="padding:10px 14px;font-family:'Inter',sans-serif;font-weight:700;font-size:14px;color:${t.tableHeaderColor};background:${t.tableHeaderBg};border:3px double ${t.tableBorderColor};text-align:left;">${c}</th>`).join('')}</tr>`
        : '';
      const doubleRows = (block.hasHeader ? block.rows.slice(1) : block.rows).map((row, ri) => {
        const bg = ri % 2 === 1 ? `background:${stripeAlpha};` : '';
        return `<tr>${row.map(c => `<td style="padding:10px 14px;font-family:'Inter',sans-serif;font-size:14px;border:3px double ${t.tableBorderColor};${bg}">${c}</td>`).join('')}</tr>`;
      }).join('');
      return `<table style="width:100%;border-collapse:collapse;margin:0 0 16px 0;">${doubleHeader}${doubleRows}</table>`;
    }
    case 'soft-rounded':
      return `<div style="border-radius:16px;overflow:hidden;margin:0 0 16px 0;"><table style="width:100%;border-collapse:collapse;">${headerRow}${dataRows}</table></div>`;
    case 'dashed-grid': {
      const dashedHeader = block.hasHeader && block.rows.length > 0
        ? `<tr>${block.rows[0].map(c => `<th style="padding:10px 14px;font-family:'JetBrains Mono',monospace;font-weight:700;font-size:13px;color:${t.tableHeaderColor};background:${t.tableHeaderBg};border:1px dashed ${t.tableBorderColor};text-align:left;">${c}</th>`).join('')}</tr>`
        : '';
      const dashedRows = (block.hasHeader ? block.rows.slice(1) : block.rows).map((row, ri) => {
        const bg = ri % 2 === 1 ? `background:${stripeAlpha};` : '';
        return `<tr>${row.map(c => `<td style="padding:10px 14px;font-family:'Inter',sans-serif;font-size:14px;border:1px dashed ${t.tableBorderColor};${bg}">${c}</td>`).join('')}</tr>`;
      }).join('');
      return `<table style="width:100%;border-collapse:collapse;margin:0 0 16px 0;">${dashedHeader}${dashedRows}</table>`;
    }
    case 'bold-header': {
      const boldHeader = block.hasHeader && block.rows.length > 0
        ? `<tr>${block.rows[0].map(c => `<th style="padding:12px 14px;font-family:'Barlow',sans-serif;font-weight:900;font-size:15px;color:${t.tableHeaderColor};background:${t.tableHeaderBg};border:2px solid ${t.tableBorderColor};border-bottom:4px solid ${t.accentColor};text-align:left;text-transform:uppercase;">${c}</th>`).join('')}</tr>`
        : '';
      const boldRows = (block.hasHeader ? block.rows.slice(1) : block.rows).map((row, ri) => {
        const bg = ri % 2 === 1 ? `background:${stripeAlpha};` : '';
        return `<tr>${row.map(c => `<td style="padding:10px 14px;font-family:'Inter',sans-serif;font-size:14px;border:2px solid ${t.tableBorderColor};${bg}">${c}</td>`).join('')}</tr>`;
      }).join('');
      return `<table style="width:100%;border-collapse:collapse;margin:0 0 16px 0;">${boldHeader}${boldRows}</table>`;
    }
    case 'minimal-dark': {
      const darkHeader = block.hasHeader && block.rows.length > 0
        ? `<tr>${block.rows[0].map(c => `<th style="padding:10px 14px;font-family:'Inter',sans-serif;font-weight:600;font-size:13px;color:${t.tableHeaderColor};background:${t.tableHeaderBg};border-bottom:1px solid ${t.tableBorderColor};text-align:left;">${c}</th>`).join('')}</tr>`
        : '';
      const darkRows = (block.hasHeader ? block.rows.slice(1) : block.rows).map((row, ri) => {
        const bg = ri % 2 === 1 ? `background:${stripeAlpha};` : '';
        return `<tr>${row.map(c => `<td style="padding:10px 14px;font-family:'Inter',sans-serif;font-size:14px;border-bottom:1px solid ${t.tableBorderColor};${bg}">${c}</td>`).join('')}</tr>`;
      }).join('');
      return `<table style="width:100%;border-collapse:collapse;margin:0 0 16px 0;">${darkHeader}${darkRows}</table>`;
    }
    case 'row-lines': {
      const rowHeader = block.hasHeader && block.rows.length > 0
        ? `<tr>${block.rows[0].map(c => `<th style="padding:10px 14px;font-family:'Inter',sans-serif;font-weight:600;font-size:14px;border-bottom:2px solid ${t.tableBorderColor};text-align:left;">${c}</th>`).join('')}</tr>`
        : '';
      const rowDataRows = (block.hasHeader ? block.rows.slice(1) : block.rows).map(row =>
        `<tr>${row.map(c => `<td style="padding:10px 14px;font-family:'Inter',sans-serif;font-size:14px;border-bottom:1px solid ${t.tableBorderColor};">${c}</td>`).join('')}</tr>`
      ).join('');
      return `<table style="width:100%;border-collapse:collapse;margin:0 0 16px 0;">${rowHeader}${rowDataRows}</table>`;
    }
    case 'gradient-header': {
      const gradHeader = block.hasHeader && block.rows.length > 0
        ? `<tr>${block.rows[0].map(c => `<th style="padding:12px 14px;font-family:'Inter',sans-serif;font-weight:700;font-size:14px;color:${t.tableHeaderColor};text-align:left;">${c}</th>`).join('')}</tr>`
        : '';
      const gradRows = (block.hasHeader ? block.rows.slice(1) : block.rows).map((row, ri) => {
        const bg = ri % 2 === 1 ? `background:${stripeAlpha};` : '';
        return `<tr>${row.map(c => `<td style="padding:10px 14px;font-family:'Inter',sans-serif;font-size:14px;border-bottom:1px solid ${t.tableBorderColor};${bg}">${c}</td>`).join('')}</tr>`;
      }).join('');
      return `<div style="border-radius:10px;overflow:hidden;margin:0 0 16px 0;border:1px solid ${t.tableBorderColor};"><table style="width:100%;border-collapse:collapse;"><thead style="background:${t.tableHeaderBg};">${gradHeader}</thead><tbody>${gradRows}</tbody></table></div>`;
    }
    default:
      return `<table style="width:100%;border-collapse:collapse;margin:0 0 16px 0;">${headerRow}${dataRows}</table>`;
  }
}

// ─── TIMELINE ───────────────────────────────────────────────
function renderTimeline(block: Extract<ContentBlock, { type: 'timeline' }>, t: OutputThemeTokens): string {
  const steps = block.items.map((item, i) => {
    const dateStr = item.date ? `<span style="font-size:12px;opacity:0.6;display:block;margin-bottom:2px;">${item.date}</span>` : '';
    const isLast = i >= block.items.length - 1;

    let marker: string;
    let connector: string;

    switch (t.timelineMarker) {
      case 'diamond':
        marker = `<div style="width:20px;height:20px;background:${block.color};transform:rotate(45deg);margin:6px 0;"></div>`;
        connector = !isLast ? `<div style="width:2px;flex:1;background:${block.color};opacity:0.3;margin-top:4px;"></div>` : '';
        break;
      case 'bracket-number':
        marker = `<span style="font-family:'JetBrains Mono',monospace;font-size:14px;font-weight:700;">[${i + 1}]</span>`;
        connector = '';
        break;
      case 'soft-dot':
        marker = `<div style="width:16px;height:16px;border-radius:50%;background:linear-gradient(135deg,${t.accentColor},${t.linkColor}80);box-shadow:0 2px 8px ${t.accentColor}40;"></div>`;
        connector = !isLast ? `<div style="width:2px;flex:1;background:linear-gradient(to bottom,${t.accentColor}40,${t.accentColor}10);margin-top:4px;"></div>` : '';
        break;
      case 'square':
        marker = `<div style="width:16px;height:16px;border:2px solid ${t.accentColor};background:${t.cardBg};"></div>`;
        connector = !isLast ? `<div style="width:2px;flex:1;background:${t.accentColor};opacity:0.2;margin-top:4px;"></div>` : '';
        break;
      case 'filled-square':
        marker = `<div style="width:20px;height:20px;background:${block.color};"></div>`;
        connector = !isLast ? `<div style="width:3px;flex:1;background:${block.color};opacity:0.4;margin-top:4px;"></div>` : '';
        break;
      case 'ring':
        marker = `<div style="width:16px;height:16px;border-radius:50%;border:2px solid ${t.accentColor};background:transparent;"></div>`;
        connector = !isLast ? `<div style="width:1px;flex:1;background:${t.accentColor};opacity:0.2;margin-top:4px;"></div>` : '';
        break;
      case 'small-dot':
        marker = `<div style="width:10px;height:10px;border-radius:50%;background:${block.color};margin:5px 0;"></div>`;
        connector = !isLast ? `<div style="width:1px;flex:1;background:${t.dividerColor};margin-top:4px;"></div>` : '';
        break;
      default: // circle
        marker = `<div style="width:32px;height:32px;border-radius:50%;background:${block.color};color:#fff;font-family:'Inter',sans-serif;font-weight:700;font-size:14px;display:flex;align-items:center;justify-content:center;">${i + 1}</div>`;
        connector = !isLast ? `<div style="width:2px;flex:1;background:${block.color};opacity:0.3;margin-top:4px;"></div>` : '';
    }

    return `<div style="display:flex;gap:16px;margin-bottom:24px;">
      <div style="display:flex;flex-direction:column;align-items:center;">${marker}${connector}</div>
      <div style="flex:1;padding-top:4px;">${dateStr}<strong style="font-family:'Inter',sans-serif;font-size:16px;display:block;margin-bottom:4px;">${item.title}</strong>
        <p style="font-family:'Inter',sans-serif;font-size:14px;line-height:1.6;opacity:0.7;margin:0;">${item.description}</p>
      </div>
    </div>`;
  }).join('');
  return `<div style="margin:0 0 16px 0;">${steps}</div>`;
}

// ─── DIVIDER ────────────────────────────────────────────────
function renderDivider(block: Extract<ContentBlock, { type: 'divider' }>, t: OutputThemeTokens): string {
  if (block.variant !== 'line') {
    return `<div style="height:${block.spacerHeight}px;"></div>`;
  }
  switch (t.dividerStyle) {
    case 'ornament':
      return `<div style="text-align:center;margin:24px 0;font-family:Georgia,serif;font-size:18px;letter-spacing:12px;opacity:0.5;">* * *</div>`;
    case 'gradient':
      return `<hr style="border:none;height:2px;background:linear-gradient(90deg,transparent,${t.dividerColor},transparent);margin:24px 0;" />`;
    case 'dotted':
      return `<hr style="border:none;border-top:2px dotted ${t.dividerColor};margin:24px 0;" />`;
    case 'line-dark':
      return `<hr style="border:none;border-top:1px solid ${t.dividerColor};margin:24px 0;" />`;
    case 'thick':
      return `<hr style="border:none;border-top:3px solid ${t.dividerColor};margin:24px 0;" />`;
    case 'subtle':
      return `<hr style="border:none;border-top:1px solid ${t.dividerColor};opacity:0.4;margin:24px 0;" />`;
    default:
      return `<hr style="border:none;border-top:1px solid ${t.dividerColor};margin:24px 0;" />`;
  }
}

// ─── PROFILE CARD ───────────────────────────────────────────
function renderProfileCard(block: Extract<ContentBlock, { type: 'profileCard' }>, t: OutputThemeTokens): string {
  const img = block.imageUrl
    ? `<img src="${block.imageUrl}" alt="${block.name}" style="width:80px;height:80px;border-radius:50%;object-fit:cover;" />`
    : `<div style="width:80px;height:80px;border-radius:50%;background:${t.accentColor};color:#fff;font-family:'Barlow',sans-serif;font-weight:900;font-size:28px;display:flex;align-items:center;justify-content:center;">${block.name.charAt(0)}</div>`;
  const emailLink = block.email ? `<a href="mailto:${block.email}" style="font-family:'Inter',sans-serif;font-size:13px;color:${t.linkColor};text-decoration:none;">${block.email}</a>` : '';

  if (t.profileLayout === 'centered') {
    return `<div style="text-align:center;background:${t.cardBg};border-radius:${t.cardRadius};box-shadow:${t.profileCardShadow};padding:28px;margin:0 0 16px 0;">
      <div style="display:inline-block;margin-bottom:12px;">${img}</div>
      <strong style="font-family:'Inter',sans-serif;font-size:18px;display:block;">${block.name}</strong>
      <span style="font-family:'Inter',sans-serif;font-size:14px;opacity:0.6;display:block;margin-bottom:4px;">${block.role}</span>
      ${emailLink}
      <p style="font-family:'Inter',sans-serif;font-size:14px;line-height:1.6;opacity:0.6;margin:8px 0 0 0;">${block.bio}</p>
    </div>`;
  }

  return `<div style="display:flex;gap:20px;align-items:flex-start;background:${t.cardBg};border-radius:${t.cardRadius};box-shadow:${t.profileCardShadow};padding:24px;margin:0 0 16px 0;">
    ${img}
    <div style="flex:1;">
      <strong style="font-family:'Inter',sans-serif;font-size:18px;display:block;">${block.name}</strong>
      <span style="font-family:'Inter',sans-serif;font-size:14px;opacity:0.6;display:block;margin-bottom:4px;">${block.role}</span>
      ${emailLink}
      <p style="font-family:'Inter',sans-serif;font-size:14px;line-height:1.6;opacity:0.6;margin:8px 0 0 0;">${block.bio}</p>
    </div>
  </div>`;
}

// ─── BLOCK ROUTER ───────────────────────────────────────────
function blockToHtml(block: ContentBlock, t: OutputThemeTokens, options: RenderOptions): string {
  switch (block.type) {
    case 'heading':
      return renderHeading(block, t);
    case 'text':
      return renderText(block, t);
    case 'callout':
      return renderCallout(block, t);
    case 'card':
      return renderCard(block, t);
    case 'linkCard':
      return renderLinkCard(block, t, options);
    case 'importPlaceholder': {
      const path = block.sourcePath ? `<p style="font-family:'JetBrains Mono',monospace;font-size:12px;opacity:0.7;margin:8px 0 0 0;">${block.sourceLabel}: ${block.sourcePath}</p>` : '';
      const badge = block.manualRebuild ? `<span style="display:inline-block;margin-bottom:8px;padding:4px 8px;border-radius:999px;background:${t.accentColor};color:#fff;font-family:'JetBrains Mono',monospace;font-size:11px;letter-spacing:0.04em;">Manual rebuild required</span>` : '';
      return `<div style="background:${t.cardBg};border:2px dashed ${t.tableBorderColor};border-radius:${t.cardRadius};padding:20px 24px;margin:0 0 16px 0;font-family:'Inter',sans-serif;"><span style="display:block;margin-bottom:6px;font-family:'JetBrains Mono',monospace;font-size:11px;letter-spacing:0.08em;opacity:0.7;">Moodle ${block.moodleType}</span>${badge}<strong style="display:block;font-size:18px;margin-bottom:8px;">${block.title}</strong><p style="font-size:15px;line-height:1.6;margin:0;">${block.description}</p>${path}</div>`;
    }
    case 'grid': {
      const cells = block.cells.map(c => `<div style="flex:1;min-width:0;font-family:'Inter',sans-serif;font-size:15px;line-height:1.6;">${c}</div>`).join('');
      return `<div style="display:flex;gap:20px;margin:0 0 16px 0;">${cells}</div>`;
    }
    case 'image': {
      const align = block.alignment === 'center' ? 'margin-left:auto;margin-right:auto;' : block.alignment === 'right' ? 'margin-left:auto;' : '';
      const cap = block.caption ? `<figcaption style="font-family:'Inter',sans-serif;font-size:13px;opacity:0.6;margin-top:6px;${textAlign(block.alignment)}">${block.caption}</figcaption>` : '';
      return `<figure style="margin:0 0 16px 0;max-width:${block.width};${align}"><img src="${block.src}" alt="${block.alt}" style="width:100%;border-radius:${t.cardRadius};display:block;" />${cap}</figure>`;
    }
    case 'hero': {
      const bg = block.backgroundType === 'image' && block.backgroundImage
        ? `background:url('${block.backgroundImage}') center/cover no-repeat;`
        : `background:${block.backgroundColor};`;
      const heroShadow = t.cardShadow === 'accent-block-shadow' ? `box-shadow:${resolveBlockShadow(t.cardShadow, block.backgroundColor, 0.15)};border:2px solid ${block.backgroundColor};` : '';
      return `<div style="${bg}border-radius:${t.heroRadius};padding:60px 40px;margin:0 0 20px 0;text-align:center;${heroShadow}"><h2 style="font-family:'Barlow',sans-serif;font-weight:900;font-size:36px;color:${block.textColor};margin:0 0 12px 0;">${block.heading}</h2><p style="font-family:'Inter',sans-serif;font-size:18px;color:${block.textColor};opacity:0.9;margin:0;">${block.subtext}</p></div>`;
    }
    case 'button': {
      const btnShadow = t.cardShadow === 'accent-block-shadow' ? `box-shadow:${resolveBlockShadow(t.cardShadow, block.color, 0.15)};` : '';
      return `<div style="margin:0 0 20px 0;${textAlign(block.alignment)}"><a href="${block.url}" style="display:inline-block;background:${block.color};color:#fff;font-family:'Inter',sans-serif;font-weight:600;font-size:15px;padding:12px 28px;border-radius:${t.buttonRadius};text-decoration:none;${btnShadow}">${block.text}</a></div>`;
    }
    case 'divider':
      return renderDivider(block, t);
    case 'references': {
      const heading = block.heading ? `<h2 style="font-family:'Barlow',sans-serif;font-weight:900;font-size:28px;margin:0 0 16px 0;">${block.heading}</h2>` : '';
      const refs = block.items.map(r => {
        const doi = r.doi ? ` <a href="${r.doi}" style="color:${t.linkColor};text-decoration:none;">${r.doi}</a>` : '';
        return `<p style="font-family:'Inter',sans-serif;font-size:15px;line-height:1.6;margin:0 0 12px 0;padding-left:40px;text-indent:-40px;">${r.authors} (${r.year}). <em>${r.title}</em>. ${r.source}${doi}</p>`;
      }).join('');
      return `<div style="margin:0 0 16px 0;">${heading}${refs}</div>`;
    }
    case 'table':
      return renderTable(block, t);
    case 'timeline':
      return renderTimeline(block, t);
    case 'objectives': {
      const heading = block.heading ? `<h3 style="font-family:'Barlow',sans-serif;font-weight:900;font-size:22px;margin:0 0 12px 0;">${block.heading}</h3>` : '';
      const items = block.items.map(item =>
        `<div style="display:flex;gap:10px;margin-bottom:8px;align-items:flex-start;"><span style="color:${block.iconColor};font-size:18px;line-height:1.4;">✓</span><span style="font-family:'Inter',sans-serif;font-size:15px;line-height:1.6;">${item}</span></div>`
      ).join('');
      return `<div style="border:2px solid ${block.iconColor};border-radius:${t.objectivesBorderRadius};padding:20px 24px;margin:0 0 16px 0;background:${t.objectivesBg};">${heading}${items}</div>`;
    }
    case 'profileCard':
      return renderProfileCard(block, t);
    case 'quote':
      return renderQuote(block, t);
    case 'columnsLayout': {
      const layoutWidths: Record<string, string[]> = {
        '50-50': ['50%', '50%'],
        '25-75': ['25%', '75%'],
        '75-25': ['75%', '25%'],
        '33-33-33': ['33.33%', '33.33%', '33.33%'],
      };
      const widths = layoutWidths[block.layout] || ['50%', '50%'];
      const cols = block.columns.map((child, i) => {
        const w = widths[i] || widths[widths.length - 1];
        const childHtml = blockToHtml(child, t, options);
        return `<div style="flex:0 0 calc(${w} - 10px);min-width:0;">${childHtml}</div>`;
      }).join('');
      return `<div style="display:flex;gap:20px;margin:0 0 16px 0;">${cols}</div>`;
    }
  }
}

function lightenHex(hex: string, amount: number = 0.3): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const lr = Math.min(255, Math.round(r + (255 - r) * amount));
  const lg = Math.min(255, Math.round(g + (255 - g) * amount));
  const lb = Math.min(255, Math.round(b + (255 - b) * amount));
  return `#${lr.toString(16).padStart(2, '0')}${lg.toString(16).padStart(2, '0')}${lb.toString(16).padStart(2, '0')}`;
}

export function generateFullHtml(
  blocks: ContentBlock[],
  themeId: string = 'nordic',
  accentOverride?: string,
  metadataBlocks?: ContentBlock[],
  profile: HtmlExportProfile = 'moodle',
): string {
  const base = getThemeTokens(themeId);
  const withAccent = accentOverride ? { ...base, accentColor: accentOverride, linkColor: lightenHex(accentOverride, 0.3) } : base;
  // Apply adaptive tokens for Moodle dark/light mode compatibility
  const t = adaptiveTokens(withAccent);
  const inner = blocks.map((block, index) => {
    const metadataBlock = metadataBlocks?.[index] ?? block;
    const html = blockToHtml(block, t, { profile });
    return profile === 'editable' ? wrapBlockHtml(metadataBlock, html) : html;
  }).join('\n');

  const fontLink = profile === 'editable' ? `${FONT_LINK}\n` : '';
  return `${fontLink}<div style="max-width:1080px;margin:0 auto;padding:32px 24px;font-family:'Inter',sans-serif;">\n${inner}\n</div>`;
}
