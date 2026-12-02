import type { ContentBlock } from './block-types';
import { createDefaultBlock } from './block-types';
import { loadDraft } from './drafts';
import type { PresetRecord } from './presets';
import type { VariableRecord } from './variables';

const SUMMARIES_KEY = 'noodle-project-summaries';
const ACTIVE_PROJECT_KEY = 'noodle-active-project-id';
const DOC_KEY_PREFIX = 'noodle-project-doc:';
const HISTORY_LIMIT = 25;

export interface ProjectSummary {
  id: string;
  name: string;
  themeId: string;
  accentColor: string;
  isDarkMode: boolean;
  updatedAt: string;
  lastOpenedAt: string;
}

export interface ProjectDocument extends ProjectSummary {
  blocks: ContentBlock[];
  variables: VariableRecord[];
  history: ContentBlock[][];
  future: ContentBlock[][];
  createdAt: string;
}

export interface ProjectBootstrapResult {
  summaries: ProjectSummary[];
  activeProjectId: string;
  activeProject: ProjectDocument;
}

function createProjectId(): string {
  return `project-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function createBaseProject(name: string): ProjectDocument {
  const now = new Date().toISOString();
  return {
    id: createProjectId(),
    name,
    themeId: 'nordic',
    accentColor: '#211a52',
    isDarkMode: false,
    blocks: [
      createDefaultBlock('hero'),
      createDefaultBlock('heading'),
      createDefaultBlock('text'),
    ],
    variables: [],
    history: [],
    future: [],
    createdAt: now,
    updatedAt: now,
    lastOpenedAt: now,
  };
}

function toSummary(project: ProjectDocument): ProjectSummary {
  const { id, name, themeId, accentColor, isDarkMode, updatedAt, lastOpenedAt } = project;
  return { id, name, themeId, accentColor, isDarkMode, updatedAt, lastOpenedAt };
}

function documentKey(projectId: string): string {
  return `${DOC_KEY_PREFIX}${projectId}`;
}

function readSummaries(): ProjectSummary[] {
  try {
    const raw = localStorage.getItem(SUMMARIES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeSummaries(summaries: ProjectSummary[]): void {
  localStorage.setItem(SUMMARIES_KEY, JSON.stringify(summaries));
}

export function loadProjectDocument(projectId: string): ProjectDocument | null {
  try {
    const raw = localStorage.getItem(documentKey(projectId));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveProjectDocument(project: ProjectDocument): ProjectDocument {
  const nextProject: ProjectDocument = {
    ...project,
    history: project.history.slice(-HISTORY_LIMIT),
    future: project.future.slice(-HISTORY_LIMIT),
    updatedAt: new Date().toISOString(),
  };
  localStorage.setItem(documentKey(nextProject.id), JSON.stringify(nextProject));

  const summaries = readSummaries();
  const nextSummary = toSummary(nextProject);
  const index = summaries.findIndex((summary) => summary.id === nextProject.id);
  if (index >= 0) {
    summaries[index] = nextSummary;
  } else {
    summaries.push(nextSummary);
  }
  writeSummaries(summaries.sort((left, right) => right.updatedAt.localeCompare(left.updatedAt)));
  return nextProject;
}

export function deleteProject(projectId: string): void {
  localStorage.removeItem(documentKey(projectId));
  writeSummaries(readSummaries().filter((summary) => summary.id !== projectId));
}

export function setActiveProjectId(projectId: string): void {
  localStorage.setItem(ACTIVE_PROJECT_KEY, projectId);
}

export function createProjectDocument(name: string, preset?: PresetRecord): ProjectDocument {
  const base = createBaseProject(name);
  if (!preset) return saveProjectDocument(base);

  const now = new Date().toISOString();
  return saveProjectDocument({
    ...base,
    themeId: preset.themeId,
    accentColor: preset.accentColor,
    variables: preset.defaultVariables,
    blocks: preset.starterBlocks,
    updatedAt: now,
    lastOpenedAt: now,
  });
}

export function createProjectWithContent(
  name: string,
  blocks: ContentBlock[],
  options?: Partial<Pick<ProjectDocument, 'themeId' | 'accentColor' | 'isDarkMode' | 'variables'>>,
): ProjectDocument {
  const now = new Date().toISOString();
  return saveProjectDocument({
    ...createBaseProject(name),
    blocks,
    themeId: options?.themeId ?? 'nordic',
    accentColor: options?.accentColor ?? '#211a52',
    isDarkMode: options?.isDarkMode ?? false,
    variables: options?.variables ?? [],
    updatedAt: now,
    lastOpenedAt: now,
  });
}

export function duplicateProjectDocument(source: ProjectDocument): ProjectDocument {
  const now = new Date().toISOString();
  return saveProjectDocument({
    ...source,
    id: createProjectId(),
    name: `${source.name} Copy`,
    history: [],
    future: [],
    createdAt: now,
    updatedAt: now,
    lastOpenedAt: now,
  });
}

export function renameProjectDocument(project: ProjectDocument, name: string): ProjectDocument {
  return saveProjectDocument({ ...project, name });
}

export function touchProject(project: ProjectDocument): ProjectDocument {
  const now = new Date().toISOString();
  return saveProjectDocument({ ...project, lastOpenedAt: now });
}

export function getProjectSummaries(): ProjectSummary[] {
  return readSummaries().sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
}

export function bootstrapProjects(): ProjectBootstrapResult {
  const summaries = getProjectSummaries();
  const activeProjectId = localStorage.getItem(ACTIVE_PROJECT_KEY);

  if (summaries.length > 0) {
    const resolvedActiveId = activeProjectId && summaries.some((summary) => summary.id === activeProjectId)
      ? activeProjectId
      : summaries[0].id;
    const loaded = loadProjectDocument(resolvedActiveId);
    if (loaded) {
      setActiveProjectId(resolvedActiveId);
      return {
        summaries,
        activeProjectId: resolvedActiveId,
        activeProject: loaded,
      };
    }
  }

  const migratedDraft = loadDraft();
  if (migratedDraft) {
    const recovered = saveProjectDocument({
      ...createBaseProject('Recovered draft'),
      blocks: migratedDraft.blocks,
      themeId: migratedDraft.themeId,
      accentColor: migratedDraft.accentColor,
      isDarkMode: migratedDraft.isDarkMode,
      updatedAt: migratedDraft.updatedAt,
      lastOpenedAt: migratedDraft.updatedAt,
    });
    setActiveProjectId(recovered.id);
    return {
      summaries: getProjectSummaries(),
      activeProjectId: recovered.id,
      activeProject: recovered,
    };
  }

  const starter = createProjectDocument('Untitled page');
  setActiveProjectId(starter.id);
  return {
    summaries: getProjectSummaries(),
    activeProjectId: starter.id,
    activeProject: starter,
  };
}
