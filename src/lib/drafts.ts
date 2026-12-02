import type { ContentBlock } from './block-types';

const STORAGE_KEY = 'noodle-active-draft';
const DRAFT_VERSION = 1;

export interface DraftPayload {
  version: number;
  blocks: ContentBlock[];
  themeId: string;
  accentColor: string;
  isDarkMode: boolean;
  updatedAt: string;
}

function isDraftPayload(value: unknown): value is DraftPayload {
  if (!value || typeof value !== 'object') return false;
  const draft = value as Partial<DraftPayload>;
  return (
    draft.version === DRAFT_VERSION &&
    Array.isArray(draft.blocks) &&
    typeof draft.themeId === 'string' &&
    typeof draft.accentColor === 'string' &&
    typeof draft.isDarkMode === 'boolean' &&
    typeof draft.updatedAt === 'string'
  );
}

export function loadDraft(): DraftPayload | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return isDraftPayload(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveDraft(payload: Omit<DraftPayload, 'version' | 'updatedAt'>): DraftPayload {
  const draft: DraftPayload = {
    version: DRAFT_VERSION,
    updatedAt: new Date().toISOString(),
    ...payload,
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
  return draft;
}

export function clearDraft(): void {
  localStorage.removeItem(STORAGE_KEY);
}
