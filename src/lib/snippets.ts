import type { ContentBlock } from './block-types';
import { generateBlockId } from './block-types';
import { readRenamedKey } from './local-storage';

export interface Snippet {
  id: string;
  name: string;
  description: string;
  tags: string[];
  favorite: boolean;
  createdAt: string;
  updatedAt: string;
  block: ContentBlock;
}

const STORAGE_KEY = 'noodle-snippets';
const LEGACY_STORAGE_KEY = 'aau-snippets';

type LegacySnippet = {
  id: string;
  name: string;
  block: ContentBlock;
};

function normalizeSnippet(snippet: Snippet | LegacySnippet): Snippet {
  const now = new Date().toISOString();
  if ('description' in snippet) return snippet;
  return {
    ...snippet,
    description: '',
    tags: [],
    favorite: false,
    createdAt: now,
    updatedAt: now,
  };
}

export function loadSnippets(): Snippet[] {
  try {
    const raw = readRenamedKey(STORAGE_KEY, LEGACY_STORAGE_KEY);
    if (!raw) return [];
    return (JSON.parse(raw) as Array<Snippet | LegacySnippet>).map(normalizeSnippet);
  } catch {
    return [];
  }
}

function saveAllSnippets(snippets: Snippet[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(snippets));
}

export function saveSnippet(name: string, block: ContentBlock, partial?: Partial<Omit<Snippet, 'id' | 'name' | 'block' | 'createdAt' | 'updatedAt'>>): Snippet {
  const snippets = loadSnippets();
  const now = new Date().toISOString();
  const snippet: Snippet = {
    id: `snip-${Date.now()}`,
    name,
    description: partial?.description ?? '',
    tags: partial?.tags ?? [],
    favorite: partial?.favorite ?? false,
    createdAt: now,
    updatedAt: now,
    block,
  };
  snippets.push(snippet);
  saveAllSnippets(snippets);
  return snippet;
}

export function updateSnippet(id: string, updates: Partial<Omit<Snippet, 'id' | 'block' | 'createdAt'>>): Snippet | null {
  const snippets = loadSnippets();
  const index = snippets.findIndex((snippet) => snippet.id === id);
  if (index < 0) return null;

  const nextSnippet: Snippet = {
    ...snippets[index],
    ...updates,
    updatedAt: new Date().toISOString(),
  };
  snippets[index] = nextSnippet;
  saveAllSnippets(snippets);
  return nextSnippet;
}

export function deleteSnippet(id: string): void {
  const snippets = loadSnippets().filter((snippet) => snippet.id !== id);
  saveAllSnippets(snippets);
}

export function instantiateSnippet(snippet: Snippet): ContentBlock {
  return { ...snippet.block, id: generateBlockId() } as ContentBlock;
}

export function filterSnippets(snippets: Snippet[], query: string, activeTags: string[] = []): Snippet[] {
  const normalizedQuery = query.trim().toLowerCase();
  return snippets.map(normalizeSnippet).filter((snippet) => {
    const matchesQuery = !normalizedQuery || [snippet.name, snippet.description, ...snippet.tags].some((value) =>
      value.toLowerCase().includes(normalizedQuery),
    );
    const matchesTags = activeTags.length === 0 || activeTags.every((tag) => snippet.tags.includes(tag));
    return matchesQuery && matchesTags;
  });
}
