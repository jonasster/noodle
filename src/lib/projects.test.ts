import { beforeEach, describe, expect, it } from 'vitest';
import { saveDraft } from './drafts';
import { bootstrapProjects, getProjectSummaries, loadProjectDocument } from './projects';

describe('projects', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('creates a starter project when none exist', () => {
    const result = bootstrapProjects();

    expect(result.activeProject.name).toBe('Untitled page');
    expect(getProjectSummaries()).toHaveLength(1);
  });

  it('migrates the legacy active draft into a recovered project', () => {
    saveDraft({
      blocks: [],
      themeId: 'soft',
      accentColor: '#594fbf',
      isDarkMode: true,
    });

    const result = bootstrapProjects();
    const loaded = loadProjectDocument(result.activeProjectId);

    expect(result.activeProject.name).toBe('Recovered draft');
    expect(loaded?.themeId).toBe('soft');
    expect(loaded?.isDarkMode).toBe(true);
  });
});
