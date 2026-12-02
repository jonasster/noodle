export interface SiteConfig {
  /** Link to this copy's source code, shown in the builder's top bar. Empty hides it. */
  sourceUrl: string;
  /** A site this copy belongs to, linked from "Toodls" next to the Noodle name. Empty leaves it unlinked. */
  hubUrl: string;
}

declare global {
  interface Window {
    NOODLE_CONFIG?: Partial<SiteConfig>;
  }
}

function cleanUrl(value: unknown): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim().replace(/\/+$/, '');
  return /^https?:\/\//i.test(trimmed) ? trimmed : '';
}

export function getSiteConfig(): SiteConfig {
  const raw = typeof window === 'undefined' ? undefined : window.NOODLE_CONFIG;
  return {
    sourceUrl: cleanUrl(raw?.sourceUrl),
    hubUrl: cleanUrl(raw?.hubUrl),
  };
}
