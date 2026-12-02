import type { AssetRecord } from './assets';
import {
  deleteAsset as browserDeleteAsset,
  loadAssets as browserLoadAssets,
  saveAsset as browserSaveAsset,
  saveAssetBytes as browserSaveAssetBytes,
  saveAssetData as browserSaveAssetData,
} from './assets';
import type { ContentBlock } from './block-types';
import type { PresetRecord } from './presets';
import type { ProjectBootstrapResult, ProjectDocument, ProjectSummary } from './projects';
import {
  bootstrapProjects,
  createProjectDocument,
  createProjectWithContent,
  deleteProject as browserDeleteProject,
  duplicateProjectDocument,
  getProjectSummaries,
  loadProjectDocument,
  renameProjectDocument,
  saveProjectDocument,
  setActiveProjectId as browserSetActiveProjectId,
} from './projects';
import type { VariableRecord } from './variables';

export interface CreateProjectContentOptions {
  themeId?: string;
  accentColor?: string;
  isDarkMode?: boolean;
  variables?: VariableRecord[];
}

export interface ProjectStorageAdapter {
  bootstrap(): Promise<ProjectBootstrapResult>;
  listProjects(): Promise<ProjectSummary[]>;
  loadProject(projectId: string): Promise<ProjectDocument | null>;
  saveProject(project: ProjectDocument): Promise<ProjectDocument>;
  createProject(name: string, preset?: PresetRecord): Promise<ProjectDocument>;
  createProjectWithContent(name: string, blocks: ContentBlock[], options?: CreateProjectContentOptions): Promise<ProjectDocument>;
  duplicateProject(project: ProjectDocument): Promise<ProjectDocument>;
  renameProject(project: ProjectDocument, name: string): Promise<ProjectDocument>;
  setActiveProjectId(projectId: string): Promise<void>;
  deleteProject(projectId: string): Promise<void>;
}

export interface AssetStorageAdapter {
  listAssets(): Promise<AssetRecord[]>;
  saveAsset(file: File): Promise<AssetRecord>;
  saveAssetBytes(name: string, mimeType: string, bytes: Uint8Array): Promise<AssetRecord>;
  saveAssetData(name: string, mimeType: string, dataUrl: string, size?: number): Promise<AssetRecord>;
  deleteAsset(assetId: string): Promise<void>;
}

export interface NoodleStorageAdapter extends ProjectStorageAdapter, AssetStorageAdapter {
  readonly kind: 'browser';
}

export class BrowserNoodleStorageAdapter implements NoodleStorageAdapter {
  readonly kind = 'browser' as const;

  async bootstrap(): Promise<ProjectBootstrapResult> {
    return bootstrapProjects();
  }

  async listProjects(): Promise<ProjectSummary[]> {
    return getProjectSummaries();
  }

  async loadProject(projectId: string): Promise<ProjectDocument | null> {
    return loadProjectDocument(projectId);
  }

  async saveProject(project: ProjectDocument): Promise<ProjectDocument> {
    return saveProjectDocument(project);
  }

  async createProject(name: string, preset?: PresetRecord): Promise<ProjectDocument> {
    return createProjectDocument(name, preset);
  }

  async createProjectWithContent(name: string, blocks: ContentBlock[], options?: CreateProjectContentOptions): Promise<ProjectDocument> {
    return createProjectWithContent(name, blocks, options);
  }

  async duplicateProject(project: ProjectDocument): Promise<ProjectDocument> {
    return duplicateProjectDocument(project);
  }

  async renameProject(project: ProjectDocument, name: string): Promise<ProjectDocument> {
    return renameProjectDocument(project, name);
  }

  async setActiveProjectId(projectId: string): Promise<void> {
    browserSetActiveProjectId(projectId);
  }

  async deleteProject(projectId: string): Promise<void> {
    browserDeleteProject(projectId);
  }

  async listAssets(): Promise<AssetRecord[]> {
    return browserLoadAssets();
  }

  async saveAsset(file: File): Promise<AssetRecord> {
    return browserSaveAsset(file);
  }

  async saveAssetBytes(name: string, mimeType: string, bytes: Uint8Array): Promise<AssetRecord> {
    return browserSaveAssetBytes(name, mimeType, bytes);
  }

  async saveAssetData(name: string, mimeType: string, dataUrl: string, size?: number): Promise<AssetRecord> {
    return browserSaveAssetData(name, mimeType, dataUrl, size);
  }

  async deleteAsset(assetId: string): Promise<void> {
    return browserDeleteAsset(assetId);
  }
}
