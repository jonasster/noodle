import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createDefaultBlock, type ContentBlock } from './block-types';
import { createProjectWithContent, getProjectSummaries } from './projects';
import {
  buildProjectFileName,
  collectReferencedAssetIds,
  importProjectFile,
  parseProjectFile,
  remapImportedAssetReferences,
  serializeProjectFile,
  type NoodleProjectFileV1,
} from './project-file';

describe('project file helpers', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('round-trips a simple project with no assets', () => {
    const project = {
      name: 'Week 1 Overview',
      themeId: 'nordic',
      accentColor: '#211a52',
      isDarkMode: false,
      blocks: [createDefaultBlock('heading')],
      variables: [{ id: 'var-1', key: 'course_name', label: 'Course name', value: 'Design Systems' }],
    };

    const serialized = serializeProjectFile(project, {});
    const parsed = parseProjectFile(serialized);

    expect(parsed.kind).toBe('noodle-project');
    expect(parsed.version).toBe(1);
    expect(parsed.project).toMatchObject(project);
    expect(parsed.assets).toEqual([]);
  });

  it('collects only referenced assets, including nested columns blocks', () => {
    const blocks: ContentBlock[] = [
      {
        ...createDefaultBlock('image'),
        assetId: 'asset-image',
        src: '',
      },
      {
        ...createDefaultBlock('columnsLayout'),
        columns: [
          {
            ...createDefaultBlock('hero'),
            backgroundAssetId: 'asset-hero',
            backgroundImage: '',
          },
          {
            ...createDefaultBlock('profileCard'),
            imageAssetId: 'asset-profile',
            imageUrl: '',
          },
        ],
      },
    ];

    const project = {
      name: 'Asset Heavy Page',
      themeId: 'soft',
      accentColor: '#594fbf',
      isDarkMode: true,
      blocks,
      variables: [],
    };

    const serialized = serializeProjectFile(project, {
      'asset-image': {
        id: 'asset-image',
        name: 'image.png',
        mimeType: 'image/png',
        size: 100,
        dataUrl: 'data:image/png;base64,AAA=',
        createdAt: '2026-01-01T00:00:00.000Z',
      },
      'asset-hero': {
        id: 'asset-hero',
        name: 'hero.png',
        mimeType: 'image/png',
        size: 120,
        dataUrl: 'data:image/png;base64,BBB=',
        createdAt: '2026-01-01T00:00:00.000Z',
      },
      'asset-profile': {
        id: 'asset-profile',
        name: 'profile.png',
        mimeType: 'image/png',
        size: 140,
        dataUrl: 'data:image/png;base64,CCC=',
        createdAt: '2026-01-01T00:00:00.000Z',
      },
      'asset-unused': {
        id: 'asset-unused',
        name: 'unused.png',
        mimeType: 'image/png',
        size: 90,
        dataUrl: 'data:image/png;base64,DDD=',
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    });
    const parsed = parseProjectFile(serialized);

    expect(collectReferencedAssetIds(blocks)).toEqual(['asset-image', 'asset-hero', 'asset-profile']);
    expect(parsed.assets.map((asset) => asset.id)).toEqual(['asset-image', 'asset-hero', 'asset-profile']);
  });

  it('rejects invalid project files', () => {
    expect(() => parseProjectFile('{not json}')).toThrow('The selected project file is not valid JSON.');
    expect(() => parseProjectFile(JSON.stringify({ kind: 'other', version: 1, exportedAt: '', project: {}, assets: [] }))).toThrow(
      'This file is not a Noodle project export.',
    );
    expect(() => parseProjectFile(JSON.stringify({
      kind: 'noodle-project',
      version: 2,
      exportedAt: '2026-01-01T00:00:00.000Z',
      project: {},
      assets: [],
    }))).toThrow('This Noodle project version is not supported yet.');
    expect(() => parseProjectFile(JSON.stringify({
      kind: 'noodle-project',
      version: 1,
      exportedAt: '2026-01-01T00:00:00.000Z',
      project: {
        name: 'Broken',
        themeId: 'nordic',
        accentColor: '#211a52',
        isDarkMode: false,
        blocks: [{ id: 'block-1', type: 'heading' }],
        variables: [],
      },
      assets: [],
    }))).toThrow('The Noodle project file has an invalid project payload.');
    expect(() => parseProjectFile(JSON.stringify({
      kind: 'noodle-project',
      version: 1,
      exportedAt: '2026-01-01T00:00:00.000Z',
      project: {
        name: 'Broken',
        themeId: 'nordic',
        accentColor: '#211a52',
        isDarkMode: false,
        blocks: [createDefaultBlock('text')],
        variables: [],
      },
      assets: [{ id: 'asset-1', name: 'image.png', mimeType: 'image/png', size: 50, dataUrl: 'not-data-url' }],
    }))).toThrow('The Noodle project file has an invalid asset payload.');
  });

  it('remaps imported asset references without changing external URLs', () => {
    const blocks: ContentBlock[] = [
      { ...createDefaultBlock('image'), assetId: 'old-image', src: '' },
      { ...createDefaultBlock('hero'), backgroundAssetId: 'old-hero', backgroundImage: '' },
      { ...createDefaultBlock('profileCard'), imageAssetId: 'old-profile', imageUrl: '' },
      { ...createDefaultBlock('image'), src: 'https://example.com/banner.png', assetId: undefined },
    ];

    const [image, hero, profile, external] = remapImportedAssetReferences(blocks, {
      'old-image': 'new-image',
      'old-hero': 'new-hero',
      'old-profile': 'new-profile',
    });

    expect(image.type === 'image' && image.assetId).toBe('new-image');
    expect(hero.type === 'hero' && hero.backgroundAssetId).toBe('new-hero');
    expect(profile.type === 'profileCard' && profile.imageAssetId).toBe('new-profile');
    expect(external.type === 'image' && external.src).toBe('https://example.com/banner.png');
  });

  it('imports as a new project, resets history, and auto-suffixes duplicate names', async () => {
    createProjectWithContent('Course Overview', [createDefaultBlock('text')], {
      themeId: 'nordic',
      accentColor: '#211a52',
      isDarkMode: false,
      variables: [],
    });

    const payload: NoodleProjectFileV1 = {
      kind: 'noodle-project',
      version: 1,
      exportedAt: '2026-01-01T00:00:00.000Z',
      project: {
        name: 'Course Overview',
        themeId: 'soft',
        accentColor: '#594fbf',
        isDarkMode: true,
        blocks: [{ ...createDefaultBlock('image'), assetId: 'asset-old', src: '' }],
        variables: [{ id: 'var-1', key: 'module_name', label: 'Module name', value: 'HCI' }],
      },
      assets: [{
        id: 'asset-old',
        name: 'banner.png',
        mimeType: 'image/png',
        size: 123,
        dataUrl: 'data:image/png;base64,AAAA',
      }],
    };

    const imported = await importProjectFile(payload, {
      saveAssetData: vi.fn().mockResolvedValue({
        id: 'asset-new',
        name: 'banner.png',
        mimeType: 'image/png',
        size: 123,
        dataUrl: 'data:image/png;base64,AAAA',
        createdAt: '2026-01-01T00:00:00.000Z',
      }),
      createProjectWithContent,
      getProjectSummaries,
    });

    expect(imported.name).toBe('Course Overview (Imported)');
    expect(imported.history).toEqual([]);
    expect(imported.future).toEqual([]);
    expect(imported.themeId).toBe('soft');
    expect(imported.isDarkMode).toBe(true);
    expect(imported.blocks[0].type === 'image' && imported.blocks[0].assetId).toBe('asset-new');
  });

  it('builds a branded project file name', () => {
    expect(buildProjectFileName('Course Overview 2026')).toBe('course-overview-2026.noodle');
    expect(buildProjectFileName('   ')).toBe('noodle-project.noodle');
  });
});
