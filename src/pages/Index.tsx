import { useState, useCallback, useEffect, useMemo } from 'react';
import { useTheme } from 'next-themes';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { ContentBlock, createDefaultBlock } from '@/lib/block-types';
import { parseHtmlToBlocks } from '@/lib/html-parser';
import {
  Snippet,
  deleteSnippet,
  filterSnippets,
  instantiateSnippet,
  loadSnippets,
  saveSnippet,
  updateSnippet,
} from '@/lib/snippets';
import {
  PAGE_TEMPLATES,
  PageTemplate,
  deleteCustomTemplate,
  filterTemplates,
  loadCustomTemplates,
  saveCustomTemplate,
  updateCustomTemplate,
} from '@/lib/templates';
import { AssetRecord } from '@/lib/assets';
import { buildExportHtml, buildHtmlFragment, ExportMode, HtmlExportProfile } from '@/lib/export';
import { buildPublishChecklist } from '@/lib/publish-checklist';
import {
  buildProjectFileName,
  importProjectFile,
  parseProjectFile,
  serializeProjectFile,
} from '@/lib/project-file';
import { CourseImportReport, parseCoursePackage, prepareImportedProjects } from '@/lib/course-import';
import {
  ProjectSummary,
  ProjectDocument,
} from '@/lib/projects';
import {
  BrowserNoodleStorageAdapter,
  NoodleStorageAdapter,
} from '@/lib/storage-adapter';
import { deleteCustomPreset, getPresets, PresetRecord, saveCustomPreset } from '@/lib/presets';
import {
  VariableRecord,
  createVariableRecord,
  createVariableToken,
} from '@/lib/variables';
import { AddBlockMenu } from '@/components/builder/AddBlockMenu';
import { SortableBlockItem } from '@/components/builder/SortableBlockItem';
import { BlockSettings } from '@/components/builder/BlockSettings';
import { PreviewMode, PreviewPanel } from '@/components/builder/PreviewPanel';
import { ThemeSwitcher } from '@/components/builder/ThemeSwitcher';
import {
  BuilderModalContent,
  BuilderModalEyebrow,
  BuilderModalPanel,
} from '@/components/builder/ModalFrame';
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from '@/components/ui/resizable';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Dialog,
  DialogFooter,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from '@/hooks/use-toast';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  FileOutput,
  FolderKanban,
  Github,
  LibraryBig,
  Moon,
  PencilLine,
  Plus,
  Redo2,
  Save,
  Search,
  Sparkles,
  Star,
  Sun,
  Trash2,
  Undo2,
  Upload,
  Variable,
} from 'lucide-react';
import { AccentColorPicker } from '@/components/builder/AccentColorPicker';
import logo from '@/assets/noodle-mark.svg';
import { getSiteConfig } from '@/lib/site-config';

const siteConfig = getSiteConfig();

const MAX_HISTORY = 25;
const DEFAULT_STORAGE_ADAPTER = new BrowserNoodleStorageAdapter();

type LibrarySort = 'recent' | 'name';
type ExportTarget = 'html' | 'project';

interface IndexProps {
  storageAdapter?: NoodleStorageAdapter;
}

function parseTags(input: string): string[] {
  return input
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);
}

function clearAssetReferences(blocks: ContentBlock[], assetId: string): ContentBlock[] {
  return blocks.map((block) => {
    switch (block.type) {
      case 'image':
        return block.assetId === assetId ? { ...block, assetId: undefined, src: '' } : block;
      case 'hero':
        return block.backgroundAssetId === assetId ? { ...block, backgroundAssetId: undefined, backgroundImage: '' } : block;
      case 'profileCard':
        return block.imageAssetId === assetId ? { ...block, imageAssetId: undefined, imageUrl: '' } : block;
      case 'columnsLayout':
        return { ...block, columns: clearAssetReferences(block.columns, assetId) };
      default:
        return block;
    }
  });
}

function sortByPreference<T extends { name: string; updatedAt?: string; favorite?: boolean }>(items: T[], sort: LibrarySort): T[] {
  return [...items].sort((left, right) => {
    const favoriteDelta = Number(Boolean(right.favorite)) - Number(Boolean(left.favorite));
    if (favoriteDelta !== 0) return favoriteDelta;
    if (sort === 'name') return left.name.localeCompare(right.name);
    return (right.updatedAt ?? '').localeCompare(left.updatedAt ?? '');
  });
}

function createLoadingProject(): ProjectDocument {
  const now = new Date().toISOString();
  return {
    id: 'loading',
    name: 'Loading Noodle',
    themeId: 'nordic',
    accentColor: '#211a52',
    isDarkMode: false,
    blocks: [],
    variables: [],
    history: [],
    future: [],
    createdAt: now,
    updatedAt: now,
    lastOpenedAt: now,
  };
}

const Index = ({ storageAdapter = DEFAULT_STORAGE_ADAPTER }: IndexProps) => {
  const { theme: mode, setTheme: setMode } = useTheme();
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [bootstrapError, setBootstrapError] = useState('');
  const [projectSummaries, setProjectSummaries] = useState<ProjectSummary[]>([]);
  const [activeProjectIdState, setActiveProjectIdState] = useState('');
  const [activeProject, setActiveProject] = useState<ProjectDocument>(() => createLoadingProject());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [importHtml, setImportHtml] = useState('');
  const [packageFile, setPackageFile] = useState<File | null>(null);
  const [packageImportMode, setPackageImportMode] = useState<'combined' | 'per-section'>('per-section');
  const [unsupportedImportMode, setUnsupportedImportMode] = useState<'skip' | 'placeholder'>('placeholder');
  const [courseImportReport, setCourseImportReport] = useState<CourseImportReport | null>(null);
  const [packageImportError, setPackageImportError] = useState('');
  const [isPackageImporting, setIsPackageImporting] = useState(false);
  const [previewMode, setPreviewMode] = useState<PreviewMode>('preview');
  const [exportMode, setExportMode] = useState<ExportMode>('fragment');
  const [htmlExportProfile, setHtmlExportProfile] = useState<HtmlExportProfile>('moodle');
  const [exportTarget, setExportTarget] = useState<ExportTarget>('html');
  const [snippets, setSnippets] = useState<Snippet[]>(() => loadSnippets());
  const [customTemplates, setCustomTemplates] = useState<PageTemplate[]>(() => loadCustomTemplates());
  const [presets, setPresets] = useState<PresetRecord[]>(() => getPresets());
  const [assets, setAssets] = useState<AssetRecord[]>([]);
  const [isExportDialogOpen, setIsExportDialogOpen] = useState(false);
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);
  const [projectFile, setProjectFile] = useState<File | null>(null);
  const [projectFileImportError, setProjectFileImportError] = useState('');
  const [isProjectFileImporting, setIsProjectFileImporting] = useState(false);
  const [isLibraryDialogOpen, setIsLibraryDialogOpen] = useState(false);
  const [isProjectDialogOpen, setIsProjectDialogOpen] = useState(false);
  const [isVariablesDialogOpen, setIsVariablesDialogOpen] = useState(false);
  const [isPresetsDialogOpen, setIsPresetsDialogOpen] = useState(false);
  const [librarySearchQuery, setLibrarySearchQuery] = useState('');
  const [librarySort, setLibrarySort] = useState<LibrarySort>('recent');
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectPresetId, setNewProjectPresetId] = useState<string>('none');
  const [newVariableKey, setNewVariableKey] = useState('');
  const [newVariableLabel, setNewVariableLabel] = useState('');
  const [newVariableValue, setNewVariableValue] = useState('');
  const [templateName, setTemplateName] = useState('');
  const [templateDescription, setTemplateDescription] = useState('');
  const [templateTags, setTemplateTags] = useState('');
  const [presetName, setPresetName] = useState('');
  const [presetDescription, setPresetDescription] = useState('');

  useEffect(() => {
    let isMounted = true;

    const bootstrap = async () => {
      setIsBootstrapping(true);
      setBootstrapError('');
      try {
        const result = await storageAdapter.bootstrap();
        if (!isMounted) return;
        setProjectSummaries(result.summaries);
        setActiveProjectIdState(result.activeProjectId);
        setActiveProject(result.activeProject);
        setAssets(await storageAdapter.listAssets());
      } catch (error) {
        if (!isMounted) return;
        const message = error instanceof Error ? error.message : 'Noodle projects could not be loaded.';
        setBootstrapError(message);
      } finally {
        if (isMounted) {
          setIsBootstrapping(false);
        }
      }
    };

    void bootstrap();
    return () => {
      isMounted = false;
    };
  }, [storageAdapter]);

  useEffect(() => {
    setMode(activeProject.isDarkMode ? 'dark' : 'light');
  }, [activeProject.id, activeProject.isDarkMode, setMode]);

  useEffect(() => {
    if (isBootstrapping || bootstrapError || !activeProjectIdState) return;
    const timeoutId = window.setTimeout(() => {
      void storageAdapter.saveProject(activeProject)
        .then(() => storageAdapter.listProjects())
        .then(setProjectSummaries)
        .catch((error) => {
          const message = error instanceof Error ? error.message : 'Project changes could not be saved.';
          toast({ title: 'Save failed', description: message, variant: 'destructive' });
        });
    }, 350);

    return () => window.clearTimeout(timeoutId);
  }, [activeProject, activeProjectIdState, bootstrapError, isBootstrapping, storageAdapter]);

  const pushHistoryBlocks = useCallback((previousBlocks: ContentBlock[]) => {
    const snapshot = previousBlocks.map((block) => structuredClone(block));
    return (history: ContentBlock[][]) => [...history.slice(-(MAX_HISTORY - 1)), snapshot];
  }, []);

  const setProjectBlocks = useCallback((updater: ContentBlock[] | ((prev: ContentBlock[]) => ContentBlock[]), trackHistory: boolean = true) => {
    setActiveProject((prev) => {
      const nextBlocks = typeof updater === 'function' ? updater(prev.blocks) : updater;
      return {
        ...prev,
        blocks: nextBlocks,
        history: trackHistory ? pushHistoryBlocks(prev.blocks)(prev.history) : prev.history,
        future: trackHistory ? [] : prev.future,
      };
    });
  }, [pushHistoryBlocks]);

  const switchProject = useCallback(async (projectId: string) => {
    const loaded = await storageAdapter.loadProject(projectId);
    if (!loaded) return;
    await storageAdapter.setActiveProjectId(projectId);
    setActiveProjectIdState(projectId);
    setActiveProject(loaded);
    setProjectSummaries(await storageAdapter.listProjects());
    setAssets(await storageAdapter.listAssets());
    setSelectedId(null);
    setIsProjectDialogOpen(false);
  }, [storageAdapter]);

  const applyAccentColor = useCallback((color: string) => {
    setActiveProject((prev) => ({
      ...prev,
      accentColor: color,
      blocks: prev.blocks.map((block) => {
        switch (block.type) {
          case 'heading':
            return { ...block, color };
          case 'card':
            return { ...block, accentColor: color };
          case 'hero':
            return { ...block, backgroundColor: color };
          case 'button':
            return { ...block, color };
          case 'timeline':
            return { ...block, color };
          case 'objectives':
            return { ...block, iconColor: color };
          case 'quote':
            return { ...block, borderColor: color };
          case 'linkCard':
            return { ...block, accentColor: color };
          default:
            return block;
        }
      }),
      history: pushHistoryBlocks(prev.blocks)(prev.history),
      future: [],
    }));
  }, [pushHistoryBlocks]);

  const undo = () => {
    setActiveProject((prev) => {
      if (prev.history.length === 0) return prev;
      const previous = prev.history[prev.history.length - 1];
      return {
        ...prev,
        blocks: previous,
        history: prev.history.slice(0, -1),
        future: [...prev.future, prev.blocks].slice(-MAX_HISTORY),
      };
    });
  };

  const redo = () => {
    setActiveProject((prev) => {
      if (prev.future.length === 0) return prev;
      const next = prev.future[prev.future.length - 1];
      return {
        ...prev,
        blocks: next,
        history: [...prev.history, prev.blocks].slice(-MAX_HISTORY),
        future: prev.future.slice(0, -1),
      };
    });
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setProjectBlocks((prev) => {
        const oldIndex = prev.findIndex((block) => block.id === active.id);
        const newIndex = prev.findIndex((block) => block.id === over.id);
        return arrayMove(prev, oldIndex, newIndex);
      });
    }
  };

  const addBlock = (block: ContentBlock) => {
    setProjectBlocks((prev) => [...prev, block]);
    setSelectedId(block.id);
  };

  const insertBlockAt = (block: ContentBlock, index: number) => {
    setProjectBlocks((prev) => [...prev.slice(0, index), block, ...prev.slice(index)]);
    setSelectedId(block.id);
  };

  const updateBlock = (updated: ContentBlock) => {
    setProjectBlocks((prev) => prev.map((block) => (block.id === updated.id ? updated : block)));
  };

  const duplicateBlock = (id: string) => {
    const index = activeProject.blocks.findIndex((block) => block.id === id);
    if (index < 0) return;
    const duplicate = createDefaultBlock(activeProject.blocks[index].type);
    const copy = { ...activeProject.blocks[index], id: duplicate.id } as ContentBlock;
    setProjectBlocks((prev) => [...prev.slice(0, index + 1), copy, ...prev.slice(index + 1)]);
    setSelectedId(copy.id);
  };

  const deleteBlock = (id: string) => {
    setProjectBlocks((prev) => prev.filter((block) => block.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  const handleImportHtml = () => {
    if (!importHtml.trim()) return;
    const parsed = parseHtmlToBlocks(importHtml);
    setProjectBlocks(parsed);
    setSelectedId(null);
    setImportHtml('');
    setIsImportDialogOpen(false);
    toast({ title: 'Imported!', description: `${parsed.length} block(s) loaded into "${activeProject.name}".` });
  };

  const handleImportProjectFile = async () => {
    if (!projectFile) {
      setProjectFileImportError('Choose a Noodle .noodle project file first.');
      return;
    }

    setIsProjectFileImporting(true);
    setProjectFileImportError('');

    try {
      const content = await projectFile.text();
      const payload = parseProjectFile(content);
      const importedProject = await importProjectFile(payload, {
        saveAssetData: storageAdapter.saveAssetData.bind(storageAdapter),
        createProjectWithContent: storageAdapter.createProjectWithContent.bind(storageAdapter),
        getProjectSummaries: () => projectSummaries,
      });

      setProjectSummaries(await storageAdapter.listProjects());
      setProjectFile(null);
      await switchProject(importedProject.id);

      toast({
        title: 'Project imported',
        description: `"${importedProject.name}" is ready as a new local project.`,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'The project file could not be imported.';
      setProjectFileImportError(message);
      toast({ title: 'Import failed', description: message, variant: 'destructive' });
    } finally {
      setIsProjectFileImporting(false);
    }
  };

  const handleImportPackage = async () => {
    if (!packageFile) {
      setPackageImportError('Choose a Moodle .imscc or .mbz package first.');
      return;
    }

    setIsPackageImporting(true);
    setPackageImportError('');
    setCourseImportReport(null);

    try {
      const course = await parseCoursePackage(packageFile);
      const assetsByPath = new Map<string, { assetId: string; dataUrl: string; mimeType: string }>();

      const importOptions = {
        projectMode: packageImportMode,
        unsupportedMode: unsupportedImportMode,
      } as const;
      const { projects, report } = prepareImportedProjects(course, importOptions, assetsByPath);

      if (projects.length === 0) {
        throw new Error('No importable Moodle content was found in this package.');
      }

      const createOptions = {
        themeId: activeProject.themeId,
        accentColor: activeProject.accentColor,
        isDarkMode: activeProject.isDarkMode,
        variables: [],
      };
      const createdProjects: ProjectDocument[] = [];

      for (const asset of course.assets) {
        const savedAsset = await storageAdapter.saveAssetBytes(asset.name, asset.mimeType, asset.data);
        assetsByPath.set(asset.path, {
          assetId: savedAsset.id,
          dataUrl: savedAsset.dataUrl,
          mimeType: savedAsset.mimeType,
        });
      }

      const prepared = prepareImportedProjects(course, importOptions, assetsByPath);
      for (const project of prepared.projects) {
        createdProjects.push(await storageAdapter.createProjectWithContent(project.name, project.blocks, {
          ...createOptions,
        }));
      }

      if (createdProjects.length === 0) {
        throw new Error('No importable Moodle content was found in this package.');
      }

      setProjectSummaries(await storageAdapter.listProjects());
      setCourseImportReport(report);
      setPackageFile(null);
      await switchProject(createdProjects[0].id);

      toast({
        title: 'Course package imported',
        description: `Created ${report.createdProjects} project${report.createdProjects === 1 ? '' : 's'} from ${course.source.toUpperCase()}.`,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'The Moodle package could not be imported.';
      setPackageImportError(message);
      toast({ title: 'Import failed', description: message, variant: 'destructive' });
    } finally {
      setIsPackageImporting(false);
    }
  };

  const handleSaveSnippet = (block: ContentBlock) => {
    const name = prompt('Snippet name:');
    if (!name) return;
    const tags = prompt('Snippet tags (comma-separated, optional):') ?? '';
    saveSnippet(name, block, { tags: parseTags(tags) });
    setSnippets(loadSnippets());
    toast({ title: 'Saved!', description: `Snippet "${name}" saved.` });
  };

  const handleInsertSnippet = (snippet: Snippet) => {
    addBlock(instantiateSnippet(snippet));
    setIsLibraryDialogOpen(false);
  };

  const handleDeleteSnippet = (id: string) => {
    deleteSnippet(id);
    setSnippets(loadSnippets());
  };

  const handleUploadAsset = async (file: File): Promise<AssetRecord | null> => {
    try {
      const asset = await storageAdapter.saveAsset(file);
      setAssets(await storageAdapter.listAssets());
      toast({ title: 'Image uploaded', description: `${file.name} is now available in your asset library.` });
      return asset;
    } catch {
      toast({ title: 'Upload failed', description: 'The image could not be stored in this browser.', variant: 'destructive' });
      return null;
    }
  };

  const handleDeleteAsset = async (assetId: string) => {
    await storageAdapter.deleteAsset(assetId);
    setAssets(await storageAdapter.listAssets());
    setProjectBlocks((prev) => clearAssetReferences(prev, assetId));
  };

  const handleToggleSnippetFavorite = (snippet: Snippet) => {
    updateSnippet(snippet.id, { favorite: !snippet.favorite });
    setSnippets(loadSnippets());
  };

  const handleToggleTemplateFavorite = (template: PageTemplate) => {
    if (!template.isCustom) return;
    updateCustomTemplate(template.id, { favorite: !template.favorite });
    setCustomTemplates(loadCustomTemplates());
  };

  const handleCreateProject = async () => {
    const resolvedName = newProjectName.trim() || `Untitled page ${projectSummaries.length + 1}`;
    const preset = presets.find((item) => item.id === newProjectPresetId);
    const nextProject = await storageAdapter.createProject(resolvedName, preset);
    setProjectSummaries(await storageAdapter.listProjects());
    setNewProjectName('');
    setNewProjectPresetId('none');
    await switchProject(nextProject.id);
  };

  const handleDuplicateProject = async () => {
    const duplicate = await storageAdapter.duplicateProject(activeProject);
    setProjectSummaries(await storageAdapter.listProjects());
    await switchProject(duplicate.id);
  };

  const handleRenameProject = async () => {
    const name = prompt('Project name:', activeProject.name);
    if (!name?.trim()) return;
    const renamed = await storageAdapter.renameProject(activeProject, name.trim());
    setActiveProject(renamed);
    setProjectSummaries(await storageAdapter.listProjects());
  };

  const handleDeleteProject = async (projectId: string) => {
    if (projectSummaries.length === 1) {
      toast({ title: 'One project required', description: 'Create another project before deleting this one.', variant: 'destructive' });
      return;
    }
    await storageAdapter.deleteProject(projectId);
    const nextSummaries = await storageAdapter.listProjects();
    setProjectSummaries(nextSummaries);
    if (projectId === activeProjectIdState && nextSummaries[0]) {
      await switchProject(nextSummaries[0].id);
    }
  };

  const handleAddVariable = () => {
    if (!newVariableKey.trim()) return;
    const variable = createVariableRecord({
      key: newVariableKey,
      label: newVariableLabel || newVariableKey,
      value: newVariableValue,
    });
    setActiveProject((prev) => ({ ...prev, variables: [...prev.variables, variable] }));
    setNewVariableKey('');
    setNewVariableLabel('');
    setNewVariableValue('');
  };

  const handleDeleteVariable = (id: string) => {
    setActiveProject((prev) => ({ ...prev, variables: prev.variables.filter((variable) => variable.id !== id) }));
  };

  const handleUpdateVariable = (id: string, updates: Partial<VariableRecord>) => {
    setActiveProject((prev) => ({
      ...prev,
      variables: prev.variables.map((variable) => (
        variable.id === id ? { ...variable, ...updates } : variable
      )),
    }));
  };

  const handleSaveCurrentAsTemplate = () => {
    if (!templateName.trim()) return;
    saveCustomTemplate(
      templateName.trim(),
      templateDescription.trim() || 'Custom template',
      activeProject.blocks,
      { tags: parseTags(templateTags) },
    );
    setCustomTemplates(loadCustomTemplates());
    setTemplateName('');
    setTemplateDescription('');
    setTemplateTags('');
    toast({ title: 'Template saved', description: `"${templateName.trim()}" is ready in your library.` });
  };

  const handleSaveCurrentAsPreset = () => {
    if (!presetName.trim()) return;
    saveCustomPreset({
      name: presetName.trim(),
      description: presetDescription.trim() || 'Custom institutional preset',
      themeId: activeProject.themeId,
      accentColor: activeProject.accentColor,
      defaultVariables: activeProject.variables,
      starterBlocks: activeProject.blocks,
    });
    setPresets(getPresets());
    setPresetName('');
    setPresetDescription('');
    toast({ title: 'Preset saved', description: `"${presetName.trim()}" is available for future projects.` });
  };

  const handleApplyPreset = (preset: PresetRecord) => {
    setActiveProject((prev) => ({
      ...prev,
      themeId: preset.themeId,
      accentColor: preset.accentColor,
      variables: preset.defaultVariables,
      blocks: preset.starterBlocks,
      history: [],
      future: [],
    }));
    setSelectedId(null);
    toast({ title: 'Preset applied', description: `"${preset.name}" updated the active project.` });
  };

  const toggleMode = () => {
    const nextIsDark = mode !== 'dark';
    setMode(nextIsDark ? 'dark' : 'light');
    setActiveProject((prev) => ({ ...prev, isDarkMode: nextIsDark }));
  };

  const activeProjectSummary = useMemo(
    () => projectSummaries.find((summary) => summary.id === activeProjectIdState),
    [activeProjectIdState, projectSummaries],
  );
  const assetsById = useMemo(
    () => Object.fromEntries(assets.map((asset) => [asset.id, asset])),
    [assets],
  );
  const allTemplates = useMemo(() => [...PAGE_TEMPLATES, ...customTemplates], [customTemplates]);
  const filteredTemplates = useMemo(
    () => sortByPreference(filterTemplates(allTemplates, librarySearchQuery), librarySort),
    [allTemplates, librarySearchQuery, librarySort],
  );
  const filteredSnippets = useMemo(
    () => sortByPreference(filterSnippets(snippets, librarySearchQuery), librarySort),
    [librarySearchQuery, librarySort, snippets],
  );
  const selectedBlock = activeProject.blocks.find((block) => block.id === selectedId);
  const fragmentHtml = useMemo(
    () => buildHtmlFragment(activeProject.blocks, activeProject.themeId, activeProject.accentColor, {
      variables: activeProject.variables,
      assetsById,
      profile: htmlExportProfile,
    }),
    [activeProject.accentColor, activeProject.blocks, activeProject.themeId, activeProject.variables, assetsById, htmlExportProfile],
  );
  const exportHtml = useMemo(
    () => buildExportHtml(activeProject.blocks, activeProject.themeId, activeProject.accentColor, exportMode, {
      variables: activeProject.variables,
      assetsById,
      profile: htmlExportProfile,
    }),
    [activeProject.accentColor, activeProject.blocks, activeProject.themeId, activeProject.variables, assetsById, exportMode, htmlExportProfile],
  );
  const projectFileContent = useMemo(
    () => serializeProjectFile(activeProject, assetsById),
    [activeProject, assetsById],
  );
  const checklistItems = useMemo(
    () => buildPublishChecklist(activeProject.blocks, activeProject.variables),
    [activeProject.blocks, activeProject.variables],
  );

  const profileLabel = htmlExportProfile === 'moodle' ? 'Moodle paste HTML' : 'Noodle editable HTML';
  const exportModeLabel = exportMode === 'fragment' ? `${profileLabel} fragment` : `Full ${profileLabel} document`;

  const copyHtml = async () => {
    try {
      await navigator.clipboard.writeText(exportHtml);
      toast({ title: 'Copied!', description: `${exportModeLabel} copied to clipboard.` });
      setIsExportDialogOpen(false);
    } catch {
      toast({ title: 'Copy failed', description: 'Your browser blocked clipboard access.', variant: 'destructive' });
    }
  };

  const downloadTextFile = (content: string, fileName: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
  };

  const downloadHtml = () => {
    const fileName = exportMode === 'document' ? 'noodle-content.html' : 'noodle-content-fragment.html';
    downloadTextFile(exportHtml, fileName, 'text/html');
    toast({ title: 'Downloaded!', description: `${exportModeLabel} saved.` });
    setIsExportDialogOpen(false);
  };

  const downloadProjectFile = () => {
    downloadTextFile(projectFileContent, buildProjectFileName(activeProject.name), 'application/json');
    toast({ title: 'Downloaded!', description: 'Portable Noodle project file saved.' });
    setIsExportDialogOpen(false);
  };

  if (isBootstrapping) {
    return (
      <div className="flex h-screen items-center justify-center bg-background font-sans">
        <div className="text-center">
          <p className="font-heading text-lg font-semibold">Loading Noodle</p>
          <p className="mt-2 text-sm text-muted-foreground">
            Opening local projects...
          </p>
        </div>
      </div>
    );
  }

  if (bootstrapError) {
    return (
      <div className="flex h-screen items-center justify-center bg-background p-6 font-sans">
        <div className="max-w-md rounded-[20px] border-[1.5px] border-outline bg-card p-6 text-center">
          <AlertTriangle className="mx-auto h-8 w-8 text-destructive" />
          <p className="mt-4 font-heading text-lg font-semibold">Noodle could not load storage</p>
          <p className="mt-2 text-sm text-muted-foreground">{bootstrapError}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col font-sans">
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 overflow-x-auto border-b-[1.5px] border-outline bg-background px-4 [scrollbar-width:none]">
        <div className="flex shrink-0 items-center gap-1.5">
          <div className="mr-2 flex shrink-0 items-center gap-2.5">
            <img src={logo} alt="" className="h-6 w-auto" />
            <h1 className="font-heading text-[1.35rem] font-bold leading-none tracking-[-0.03em]">Noodle</h1>
            <span aria-hidden="true" className="hidden h-5 w-px bg-outline/35 sm:block" />
            {siteConfig.hubUrl ? (
              <a
                href={siteConfig.hubUrl}
                className="hidden text-[15px] font-medium leading-none text-muted-foreground no-underline transition-colors hover:text-foreground sm:block"
                title="Part of Toodls"
              >
                Toodls
              </a>
            ) : (
              <span className="hidden text-[15px] font-medium leading-none text-muted-foreground sm:block">Toodls</span>
            )}
          </div>
          <p
            className="label-mono mr-2 hidden max-w-[22ch] truncate rounded-full border-[1.5px] border-border px-2.5 py-1.5 text-muted-foreground xl:block"
            title="Current page"
          >
            {activeProjectSummary?.name ?? activeProject.name}
          </p>

          <AddBlockMenu onAdd={addBlock} />

          <Dialog open={isProjectDialogOpen} onOpenChange={setIsProjectDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm" variant="ghost" className="gap-1.5">
                <FolderKanban className="h-4 w-4" />
                Projects
              </Button>
            </DialogTrigger>
            <BuilderModalContent
              icon={<FolderKanban className="h-5 w-5" />}
              title="Projects"
              description="Open existing page documents, spin up a fresh draft, or duplicate the current page into a new working branch."
              className="sm:max-w-[920px]"
            >
              <div className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_320px]">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <BuilderModalEyebrow>Local pages</BuilderModalEyebrow>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {projectSummaries.length} project{projectSummaries.length === 1 ? '' : 's'} stored in this browser.
                      </p>
                    </div>
                    <div className="rounded-full bg-muted px-3 py-1.5 text-xs text-muted-foreground">
                      Active: <span className="font-medium text-foreground">{activeProject.name}</span>
                    </div>
                  </div>

                  <div className="max-h-[460px] space-y-3 overflow-auto pr-1">
                    {projectSummaries.map((summary) => (
                      <div
                        key={summary.id}
                        className={`rounded-[14px] px-5 py-4 transition-colors ${
                          summary.id === activeProjectIdState
                            ? 'border-[1.5px] border-outline bg-gold-tint'
                            : 'border-[1.5px] border-border bg-card'
                        }`}
                      >
                        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                          <div className="space-y-1.5">
                            <div className="flex items-center gap-2">
                              <p className="font-heading text-base font-semibold">{summary.name}</p>
                              {summary.id === activeProjectIdState && (
                                <span className="label-mono rounded-full border-[1.5px] border-outline bg-gold px-2.5 py-1 text-[#263B52]">
                                  Active
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground">
                              Updated {new Date(summary.updatedAt).toLocaleString()}
                            </p>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            <Button size="sm" variant="outline" onClick={() => void switchProject(summary.id)}>Open</Button>
                            <Button size="icon" variant="ghost" className="h-9 w-9 rounded-full" onClick={async () => {
                              const loaded = await storageAdapter.loadProject(summary.id);
                              if (!loaded) return;
                              const renamed = prompt('Project name:', loaded.name);
                              if (!renamed?.trim()) return;
                              const renamedProject = await storageAdapter.renameProject(loaded, renamed.trim());
                              setProjectSummaries(await storageAdapter.listProjects());
                              if (summary.id === activeProjectIdState) {
                                setActiveProject(renamedProject);
                              }
                            }}>
                              <PencilLine className="h-4 w-4" />
                            </Button>
                            <Button size="icon" variant="ghost" className="h-9 w-9 rounded-full" onClick={async () => {
                              const loaded = await storageAdapter.loadProject(summary.id);
                              if (!loaded) return;
                              await storageAdapter.duplicateProject(loaded);
                              setProjectSummaries(await storageAdapter.listProjects());
                            }}>
                              <Copy className="h-4 w-4" />
                            </Button>
                            <Button size="icon" variant="ghost" className="h-9 w-9 rounded-full text-destructive" onClick={() => void handleDeleteProject(summary.id)}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  <BuilderModalPanel
                    title="Start a new project"
                    description="Use a blank canvas or a preset to seed theme, variables, and starter content."
                    tone="muted"
                  >
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label className="text-[13px] font-medium text-foreground">Name</Label>
                        <Input value={newProjectName} onChange={(event) => setNewProjectName(event.target.value)} placeholder="Course overview" />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-[13px] font-medium text-foreground">Start from preset</Label>
                        <Select value={newProjectPresetId} onValueChange={setNewProjectPresetId}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">Blank project</SelectItem>
                            {presets.map((preset) => (
                              <SelectItem key={preset.id} value={preset.id}>{preset.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <Button onClick={() => void handleCreateProject()} className="w-full gap-1.5">
                        <Plus className="h-4 w-4" />
                        Create project
                      </Button>
                    </div>
                  </BuilderModalPanel>

                  <BuilderModalPanel
                    title="Current project"
                    description="Quick actions for the page you already have open."
                  >
                    <div className="space-y-4">
                      <div>
                        <p className="font-heading text-base font-semibold">{activeProject.name}</p>
                        <p className="mt-1 text-sm text-muted-foreground">
                          Duplicate it for experiments or rename it before exporting and sharing.
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button size="sm" variant="outline" onClick={() => void handleDuplicateProject()}>Duplicate</Button>
                        <Button size="sm" variant="outline" onClick={() => void handleRenameProject()}>Rename</Button>
                      </div>
                    </div>
                  </BuilderModalPanel>
                </div>
              </div>
            </BuilderModalContent>
          </Dialog>

          <Dialog open={isLibraryDialogOpen} onOpenChange={setIsLibraryDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm" variant="ghost" className="gap-1.5">
                <LibraryBig className="h-4 w-4" />
                Library
              </Button>
            </DialogTrigger>
            <BuilderModalContent
              icon={<LibraryBig className="h-5 w-5" />}
              title="Template & snippet library"
              description="Browse saved building blocks, filter them quickly, and turn the page you are shaping right now into reusable starting points."
              className="sm:max-w-[980px]"
            >
              <BuilderModalPanel className="mb-5" tone="muted">
                <div className="flex flex-col gap-3 md:flex-row md:items-center">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input value={librarySearchQuery} onChange={(event) => setLibrarySearchQuery(event.target.value)} placeholder="Search names, descriptions, or tags" className="h-11 rounded-full bg-card pl-10 " />
                  </div>
                  <Select value={librarySort} onValueChange={(value: LibrarySort) => setLibrarySort(value)}>
                    <SelectTrigger className="h-11 w-full rounded-full bg-card md:w-[180px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="recent">Sort by recent</SelectItem>
                      <SelectItem value="name">Sort by name</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </BuilderModalPanel>

              <Tabs defaultValue="templates" className="min-h-0">
                <TabsList className="grid h-auto w-full grid-cols-2 rounded-full bg-surface-3 p-1">
                  <TabsTrigger value="templates" className="rounded-full py-2.5">Templates</TabsTrigger>
                  <TabsTrigger value="snippets" className="rounded-full py-2.5">Snippets</TabsTrigger>
                </TabsList>

                <TabsContent value="templates" className="space-y-4">
                  <div className="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_320px]">
                    <div className="space-y-4">
                      <div>
                        <BuilderModalEyebrow>Templates</BuilderModalEyebrow>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {filteredTemplates.length} result{filteredTemplates.length === 1 ? '' : 's'} ready to drop into the page builder.
                        </p>
                      </div>
                      <div className="max-h-[450px] space-y-3 overflow-auto pr-1">
                        {filteredTemplates.map((template) => (
                          <div key={template.id} className="rounded-[14px] border-[1.5px] border-border bg-card px-5 py-4">
                            <div className="flex items-start justify-between gap-4">
                              <div className="space-y-2">
                                <div className="flex items-center gap-3">
                                  <span className="text-xl">{template.icon}</span>
                                  <p className="font-heading text-base font-semibold">{template.name}</p>
                                </div>
                                <p className="max-w-2xl text-sm leading-6 text-muted-foreground">{template.description}</p>
                                <div className="flex flex-wrap gap-2">
                                  {template.tags.map((tag) => (
                                    <span key={tag} className="label-mono rounded-full bg-surface-3 px-2.5 py-1.5 text-muted-foreground">
                                      {tag}
                                    </span>
                                  ))}
                                </div>
                              </div>
                              <div className="flex gap-1">
                                <Button size="icon" variant="ghost" className="h-9 w-9 rounded-full" disabled={!template.isCustom} onClick={() => handleToggleTemplateFavorite(template)}>
                                  <Star className={`h-4 w-4 ${template.favorite ? 'fill-gold text-gold-deep' : ''}`} />
                                </Button>
                                {template.isCustom && (
                                  <Button size="icon" variant="ghost" className="h-9 w-9 rounded-full text-destructive" onClick={() => {
                                    deleteCustomTemplate(template.id);
                                    setCustomTemplates(loadCustomTemplates());
                                  }}>
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                )}
                              </div>
                            </div>
                            <div className="mt-4 flex justify-end">
                              <Button size="sm" variant="outline" onClick={() => {
                                setProjectBlocks(template.blocks());
                                setSelectedId(null);
                                setIsLibraryDialogOpen(false);
                              }}>
                                Use template
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <BuilderModalPanel
                      title="Save current page as template"
                      description="Capture this layout as a reusable starting point for future modules or assignments."
                      tone="muted"
                    >
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label className="text-[13px] font-medium text-foreground">Template name</Label>
                          <Input value={templateName} onChange={(event) => setTemplateName(event.target.value)} placeholder="Template name" />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-[13px] font-medium text-foreground">Description</Label>
                          <Textarea value={templateDescription} onChange={(event) => setTemplateDescription(event.target.value)} rows={4} placeholder="Short description" />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-[13px] font-medium text-foreground">Tags</Label>
                          <Input value={templateTags} onChange={(event) => setTemplateTags(event.target.value)} placeholder="assignment, overview, weekly" />
                        </div>
                        <p className="text-sm leading-6 text-muted-foreground">
                          Keep the title practical. Tags work best when they describe use case, not mood.
                        </p>
                        <Button onClick={handleSaveCurrentAsTemplate} className="w-full gap-1.5">
                          <Save className="h-4 w-4" />
                          Save template
                        </Button>
                      </div>
                    </BuilderModalPanel>
                  </div>
                </TabsContent>

                <TabsContent value="snippets" className="space-y-4">
                  <div>
                    <BuilderModalEyebrow>Snippets</BuilderModalEyebrow>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {filteredSnippets.length} reusable single-block pattern{filteredSnippets.length === 1 ? '' : 's'} available.
                    </p>
                  </div>
                  <div className="max-h-[500px] space-y-3 overflow-auto pr-1">
                    {filteredSnippets.map((snippet) => (
                      <div key={snippet.id} className="rounded-[14px] border-[1.5px] border-border bg-card px-5 py-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="space-y-2">
                            <div className="flex items-center gap-2">
                              <p className="font-heading text-base font-semibold">{snippet.name}</p>
                              {snippet.favorite && <Star className="h-4 w-4 fill-gold text-gold-deep" />}
                            </div>
                            <p className="max-w-2xl text-sm leading-6 text-muted-foreground">{snippet.description || 'Reusable single-block snippet.'}</p>
                            <div className="flex flex-wrap gap-2">
                              {snippet.tags.map((tag) => (
                                <span key={tag} className="label-mono rounded-full bg-surface-3 px-2.5 py-1.5 text-muted-foreground">
                                  {tag}
                                </span>
                              ))}
                            </div>
                          </div>
                          <div className="flex gap-1">
                            <Button size="icon" variant="ghost" className="h-9 w-9 rounded-full" onClick={() => handleToggleSnippetFavorite(snippet)}>
                              <Star className={`h-4 w-4 ${snippet.favorite ? 'fill-gold text-gold-deep' : ''}`} />
                            </Button>
                            <Button size="icon" variant="ghost" className="h-9 w-9 rounded-full text-destructive" onClick={() => handleDeleteSnippet(snippet.id)}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                        <div className="mt-4 flex justify-end">
                          <Button size="sm" variant="outline" onClick={() => handleInsertSnippet(snippet)}>Insert snippet</Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </TabsContent>
              </Tabs>
            </BuilderModalContent>
          </Dialog>

          <Dialog open={isVariablesDialogOpen} onOpenChange={setIsVariablesDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm" variant="ghost" className="gap-1.5">
                <Variable className="h-4 w-4" />
                Variables
              </Button>
            </DialogTrigger>
            <BuilderModalContent
              icon={<Variable className="h-5 w-5" />}
              title="Project variables"
              description={<>Define reusable tokens like <code className="font-mono text-[13px]">{'{{course_name}}'}</code> once, then let them resolve across headings, text, buttons, and imported HTML.</>}
              className="sm:max-w-[980px]"
            >
              <div className="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_320px]">
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <BuilderModalEyebrow>Current variables</BuilderModalEyebrow>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {activeProject.variables.length} variable{activeProject.variables.length === 1 ? '' : 's'} available to this project.
                      </p>
                    </div>
                    <div className="rounded-full bg-muted px-3 py-1.5 font-mono text-[11px] text-muted-foreground">
                      Example: {createVariableToken('course_name')}
                    </div>
                  </div>

                  <div className="max-h-[430px] space-y-3 overflow-auto pr-1">
                    {activeProject.variables.map((variable) => (
                      <div key={variable.id} className="rounded-[14px] border-[1.5px] border-border bg-card px-5 py-4">
                        <div className="grid gap-4 md:grid-cols-[1fr_1fr_1.2fr_auto]">
                          <div className="space-y-2">
                            <Label className="text-[13px] font-medium text-foreground">Label</Label>
                            <Input value={variable.label} onChange={(event) => handleUpdateVariable(variable.id, { label: event.target.value })} />
                          </div>
                          <div className="space-y-2">
                            <Label className="text-[13px] font-medium text-foreground">Key</Label>
                            <Input value={variable.key} onChange={(event) => handleUpdateVariable(variable.id, { key: event.target.value.toLowerCase().replace(/[^a-z0-9_]+/g, '_') })} />
                          </div>
                          <div className="space-y-2">
                            <Label className="text-[13px] font-medium text-foreground">Value</Label>
                            <Input value={variable.value} onChange={(event) => handleUpdateVariable(variable.id, { value: event.target.value })} />
                          </div>
                          <div className="flex items-end gap-2">
                            <Button size="sm" variant="outline" onClick={async () => {
                              await navigator.clipboard.writeText(createVariableToken(variable.key));
                              toast({ title: 'Token copied', description: createVariableToken(variable.key) });
                            }}>
                              Copy token
                            </Button>
                            <Button size="icon" variant="ghost" className="h-9 w-9 rounded-full text-destructive" onClick={() => handleDeleteVariable(variable.id)}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  <BuilderModalPanel
                    title="Add a new variable"
                    description="Use clear, durable keys so you can reuse them across projects and imported templates."
                    tone="muted"
                  >
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label className="text-[13px] font-medium text-foreground">Label</Label>
                        <Input value={newVariableLabel} onChange={(event) => setNewVariableLabel(event.target.value)} placeholder="Course name" />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-[13px] font-medium text-foreground">Key</Label>
                        <Input value={newVariableKey} onChange={(event) => setNewVariableKey(event.target.value)} placeholder="course_name" />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-[13px] font-medium text-foreground">Value</Label>
                        <Input value={newVariableValue} onChange={(event) => setNewVariableValue(event.target.value)} placeholder="Digital Methods" />
                      </div>
                      <Button onClick={handleAddVariable} className="w-full gap-1.5">
                        <Plus className="h-4 w-4" />
                        Add variable
                      </Button>
                    </div>
                  </BuilderModalPanel>

                  <BuilderModalPanel
                    title="Good variable habits"
                    description="Short keys are easiest to scan in exported HTML and content blocks."
                  >
                    <div className="space-y-3 text-sm leading-6 text-muted-foreground">
                      <p>Use labels for human-readable names and keys for the stable token version.</p>
                      <p>Choose one naming style and keep it consistent, like <code className="font-mono text-[12px]">course_name</code> or <code className="font-mono text-[12px]">module_week</code>.</p>
                    </div>
                  </BuilderModalPanel>
                </div>
              </div>
            </BuilderModalContent>
          </Dialog>

          <Dialog open={isPresetsDialogOpen} onOpenChange={setIsPresetsDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm" variant="ghost" className="gap-1.5">
                <Sparkles className="h-4 w-4" />
                Presets
              </Button>
            </DialogTrigger>
            <BuilderModalContent
              icon={<Sparkles className="h-5 w-5" />}
              title="Institutional presets"
              description="Save branded starting points with default theme settings and variables, then apply them to a page whenever you need a structured starting pass."
              className="sm:max-w-[940px]"
            >
              <div className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_320px]">
                <div className="space-y-4">
                  <div>
                    <BuilderModalEyebrow>Available presets</BuilderModalEyebrow>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {presets.length} preset{presets.length === 1 ? '' : 's'} available for quick project setup.
                    </p>
                  </div>
                  <div className="max-h-[470px] space-y-3 overflow-auto pr-1">
                    {presets.map((preset) => (
                      <div key={preset.id} className="rounded-[14px] border-[1.5px] border-border bg-card px-5 py-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="space-y-2">
                            <p className="font-heading text-base font-semibold">{preset.name}</p>
                            <p className="max-w-2xl text-sm leading-6 text-muted-foreground">{preset.description}</p>
                            <div className="flex flex-wrap gap-2">
                              <span className="label-mono rounded-full bg-surface-3 px-2.5 py-1.5 text-muted-foreground">
                                {preset.themeId} theme
                              </span>
                              <span className="label-mono rounded-full bg-surface-3 px-2.5 py-1.5 text-muted-foreground">
                                {preset.defaultVariables.length} variable{preset.defaultVariables.length === 1 ? '' : 's'}
                              </span>
                            </div>
                          </div>
                          {preset.isCustom && (
                            <Button size="icon" variant="ghost" className="h-9 w-9 rounded-full text-destructive" onClick={() => {
                              deleteCustomPreset(preset.id);
                              setPresets(getPresets());
                            }}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                        <div className="mt-4 flex justify-end">
                          <Button size="sm" variant="outline" onClick={() => handleApplyPreset(preset)}>Apply to current project</Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  <BuilderModalPanel
                    title="Save current page as preset"
                    description="Capture the current theme and default variables as a reusable institutional baseline."
                    tone="muted"
                  >
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label className="text-[13px] font-medium text-foreground">Preset name</Label>
                        <Input value={presetName} onChange={(event) => setPresetName(event.target.value)} placeholder="Semester starter" />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-[13px] font-medium text-foreground">Description</Label>
                        <Textarea value={presetDescription} onChange={(event) => setPresetDescription(event.target.value)} rows={4} placeholder="Preset description" />
                      </div>
                      <Button onClick={handleSaveCurrentAsPreset} className="w-full gap-1.5">
                        <Save className="h-4 w-4" />
                        Save preset
                      </Button>
                    </div>
                  </BuilderModalPanel>

                  <BuilderModalPanel
                    title="What gets saved"
                    description="Presets capture structure, not everything in your workspace."
                  >
                    <div className="space-y-3 text-sm leading-6 text-muted-foreground">
                      <p>Included: theme, accent color, starter blocks, and default variables.</p>
                      <p>Not included: project history, snippets, and unrelated assets from the library.</p>
                    </div>
                  </BuilderModalPanel>
                </div>
              </div>
            </BuilderModalContent>
          </Dialog>

          <ThemeSwitcher themeId={activeProject.themeId} onChangeTheme={(themeId) => setActiveProject((prev) => ({ ...prev, themeId }))} />
          <AccentColorPicker value={activeProject.accentColor} onChange={applyAccentColor} />
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {siteConfig.sourceUrl && (
            <Button variant="ghost" size="icon" className="h-9 w-9" asChild>
              <a href={siteConfig.sourceUrl} title="Source code" aria-label="Source code">
                <Github className="h-4 w-4" />
              </a>
            </Button>
          )}
          <Button variant="ghost" size="icon" className="h-9 w-9" onClick={toggleMode} title="Toggle dark mode">
            {mode === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
          <Button variant="ghost" size="icon" className="h-9 w-9" onClick={undo} disabled={activeProject.history.length === 0} title="Undo">
            <Undo2 className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-9 w-9" onClick={redo} disabled={activeProject.future.length === 0} title="Redo">
            <Redo2 className="h-4 w-4" />
          </Button>

          <Dialog open={isImportDialogOpen} onOpenChange={setIsImportDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="ghost" size="icon" className="h-9 w-9" title="Import HTML">
                <Upload className="h-4 w-4" />
              </Button>
            </DialogTrigger>
            <BuilderModalContent
              icon={<Upload className="h-5 w-5" />}
              title="Import content"
              description="Bring in single-page HTML, portable Noodle project files, or Moodle exports. Each path keeps your current page safe until the import succeeds."
              className="sm:max-w-[980px]"
            >
              <Tabs defaultValue="html" className="space-y-4">
                <TabsList className="grid h-auto w-full grid-cols-3 rounded-full bg-surface-3 p-1">
                  <TabsTrigger value="html" className="rounded-full py-2.5">HTML</TabsTrigger>
                  <TabsTrigger value="project" className="rounded-full py-2.5">Project file</TabsTrigger>
                  <TabsTrigger value="package" className="rounded-full py-2.5">Course package</TabsTrigger>
                </TabsList>

                <TabsContent value="html" className="space-y-4">
                  <div className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_300px]">
                    <BuilderModalPanel
                      title="Paste HTML"
                      description="Use this when you already have a page or fragment and want Noodle to rebuild it into editable blocks."
                    >
                      <div className="space-y-4">
                        <Textarea rows={12} placeholder="Paste your HTML here..." value={importHtml} onChange={(event) => setImportHtml(event.target.value)} />
                        <DialogFooter className="gap-2 sm:justify-between">
                          <Button variant="outline" onClick={() => setIsImportDialogOpen(false)}>Cancel</Button>
                          <Button onClick={handleImportHtml}>Import HTML</Button>
                        </DialogFooter>
                      </div>
                    </BuilderModalPanel>

                    <BuilderModalPanel
                      title="When HTML import works best"
                      description="Best for clean, single-page layouts with recognizable headings, text blocks, images, and links."
                      tone="muted"
                    >
                      <div className="space-y-3 text-sm leading-6 text-muted-foreground">
                        <p>Rich but conventional HTML imports most predictably.</p>
                        <p>Heavily nested layouts or highly custom embeds may need cleanup after import.</p>
                      </div>
                    </BuilderModalPanel>
                  </div>
                </TabsContent>

                <TabsContent value="project" className="space-y-4">
                  <div className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_300px]">
                    <BuilderModalPanel
                      title="Import a Noodle project file"
                      description="Portable .noodle files come in as fresh local copies, with used assets embedded alongside the page."
                    >
                      <div className="space-y-4">
                        <Input
                          type="file"
                          accept=".noodle,.json,application/json"
                          onChange={(event) => {
                            setProjectFile(event.target.files?.[0] ?? null);
                            setProjectFileImportError('');
                          }}
                        />

                        {projectFileImportError && (
                          <BuilderModalPanel tone="warning" className="p-4">
                            <p className="text-sm">{projectFileImportError}</p>
                          </BuilderModalPanel>
                        )}

                        <DialogFooter className="gap-2 sm:justify-between">
                          <Button variant="outline" onClick={() => setIsImportDialogOpen(false)}>Close</Button>
                          <Button onClick={handleImportProjectFile} disabled={!projectFile || isProjectFileImporting} className="gap-1.5">
                            <Upload className="h-4 w-4" />
                            {isProjectFileImporting ? 'Importing project...' : 'Import project file'}
                          </Button>
                        </DialogFooter>
                      </div>
                    </BuilderModalPanel>

                    <BuilderModalPanel
                      title="What comes in"
                      description="Project import is designed for safe transfer between browsers or collaborators."
                      tone="muted"
                    >
                      <div className="space-y-3 text-sm leading-6 text-muted-foreground">
                        <p>Projects import as new local copies, so your current page stays untouched.</p>
                        <p>The file can include blocks, variables, theme settings, and any embedded asset-library items that page uses.</p>
                        <p>If the name already exists, Noodle adds an imported suffix automatically.</p>
                      </div>
                    </BuilderModalPanel>
                  </div>
                </TabsContent>

                <TabsContent value="package" className="space-y-4">
                  <div className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_300px]">
                    <div className="space-y-4">
                      <BuilderModalPanel
                        title="Import a Moodle course package"
                        description="Use an IMS Common Cartridge when possible. Switch to a Moodle backup when the IMS export loses too much structure."
                      >
                        <div className="space-y-4">
                          <Input
                            type="file"
                            accept=".imscc,.mbz,application/zip,application/gzip,application/x-gzip"
                            onChange={(event) => {
                              setPackageFile(event.target.files?.[0] ?? null);
                              setPackageImportError('');
                              setCourseImportReport(null);
                            }}
                          />

                          <div className="grid gap-4 md:grid-cols-2">
                            <div className="space-y-2">
                              <Label className="text-[13px] font-medium text-foreground">Project output</Label>
                              <Select value={packageImportMode} onValueChange={(value: 'combined' | 'per-section') => setPackageImportMode(value)}>
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="per-section">Overview + one project per section</SelectItem>
                                  <SelectItem value="combined">Single combined project</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>

                            <div className="space-y-2">
                              <Label className="text-[13px] font-medium text-foreground">Unsupported activities</Label>
                              <Select value={unsupportedImportMode} onValueChange={(value: 'skip' | 'placeholder') => setUnsupportedImportMode(value)}>
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="placeholder">Create manual-rebuild placeholders</SelectItem>
                                  <SelectItem value="skip">Skip unsupported items</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                          </div>

                          {packageImportError && (
                            <BuilderModalPanel tone="warning" className="p-4">
                              <p className="text-sm">{packageImportError}</p>
                            </BuilderModalPanel>
                          )}

                          <DialogFooter className="gap-2 sm:justify-between">
                            <Button variant="outline" onClick={() => setIsImportDialogOpen(false)}>Close</Button>
                            <Button onClick={handleImportPackage} disabled={!packageFile || isPackageImporting} className="gap-1.5">
                              <Upload className="h-4 w-4" />
                              {isPackageImporting ? 'Importing package...' : 'Import package'}
                            </Button>
                          </DialogFooter>
                        </div>
                      </BuilderModalPanel>
                    </div>

                    <BuilderModalPanel
                      title="Import report"
                      description="A quick read on what Noodle could turn into editable content."
                      tone="muted"
                    >
                      {courseImportReport ? (
                        <div className="space-y-3">
                          <div className="rounded-[14px] border-[1.5px] border-border bg-card p-4">
                            <p className="font-heading text-base font-semibold">{courseImportReport.source.toUpperCase()} import complete</p>
                            <p className="mt-1 text-sm text-muted-foreground">
                              {courseImportReport.createdProjects} project{courseImportReport.createdProjects === 1 ? '' : 's'} created across {courseImportReport.sectionCount} section{courseImportReport.sectionCount === 1 ? '' : 's'}.
                            </p>
                          </div>
                          <dl className="space-y-2 text-sm">
                            {[
                              ['Editable items', courseImportReport.editableItems],
                              ['Placeholder items', courseImportReport.placeholderItems],
                              ['Skipped items', courseImportReport.skippedItems],
                              ['Imported assets', courseImportReport.importedAssets],
                            ].map(([label, value]) => (
                              <div key={label} className="flex items-center justify-between rounded-[14px] border-[1.5px] border-border bg-card px-4 py-3">
                                <dt className="text-muted-foreground">{label}</dt>
                                <dd className="font-heading text-base font-semibold text-foreground">{value}</dd>
                              </div>
                            ))}
                          </dl>
                        </div>
                      ) : (
                        <p className="text-sm leading-6 text-muted-foreground">
                          Import a Moodle package to see how many section projects, editable items, placeholders, and assets Noodle created.
                        </p>
                      )}
                    </BuilderModalPanel>
                  </div>
                </TabsContent>
              </Tabs>
            </BuilderModalContent>
          </Dialog>

          <Dialog open={isExportDialogOpen} onOpenChange={setIsExportDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="ml-2 gap-1.5">
                <FileOutput className="h-4 w-4" />
                Export
              </Button>
            </DialogTrigger>
            <BuilderModalContent
              icon={<FileOutput className="h-5 w-5" />}
              title="Publish checklist"
              description="Choose the export format that fits your next step, then run a final quality scan before copying or downloading."
              className="sm:max-w-[960px]"
            >
              <div className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_300px]">
                <div className="space-y-5">
                  <BuilderModalPanel
                    title="Export format"
                    description="Use HTML for Moodle publishing and the project file for portable backup or handoff."
                    tone="muted"
                  >
                    <div className="grid gap-3 md:grid-cols-2">
                      <button
                        type="button"
                        onClick={() => setExportTarget('html')}
                        className={`rounded-[14px] p-5 text-left transition-colors ${
                          exportTarget === 'html'
                            ? 'border-[1.5px] border-outline bg-gold-tint'
                            : 'border-[1.5px] border-border bg-card hover:border-input'
                        }`}
                      >
                        <p className="font-heading text-base font-semibold">HTML export</p>
                        <p className="mt-1 text-sm leading-6 text-muted-foreground">
                          Copy or download Moodle-ready HTML as a fragment or a full document.
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => setExportTarget('project')}
                        className={`rounded-[14px] p-5 text-left transition-colors ${
                          exportTarget === 'project'
                            ? 'border-[1.5px] border-outline bg-gold-tint'
                            : 'border-[1.5px] border-border bg-card hover:border-input'
                        }`}
                      >
                        <p className="font-heading text-base font-semibold">Project file</p>
                        <p className="mt-1 text-sm leading-6 text-muted-foreground">
                          Portable <code className="font-mono text-[12px]">.noodle</code> file with project content and the asset-library items this page uses.
                        </p>
                      </button>
                    </div>
                  </BuilderModalPanel>

                  {exportTarget === 'html' ? (
                    <div className="space-y-5">
                      <BuilderModalPanel
                        title="HTML profile"
                        description="Choose clean Moodle paste HTML or an editable HTML export with Noodle metadata."
                      >
                        <div className="grid gap-3 md:grid-cols-2">
                          <button
                            type="button"
                            onClick={() => setHtmlExportProfile('moodle')}
                            className={`rounded-[14px] p-5 text-left transition-colors ${
                              htmlExportProfile === 'moodle'
                                ? 'border-[1.5px] border-outline bg-gold-tint'
                                : 'border-[1.5px] border-border bg-card hover:border-input'
                            }`}
                          >
                            <p className="font-heading text-base font-semibold">Moodle paste</p>
                            <p className="mt-1 text-sm leading-6 text-muted-foreground">
                              Readable, inline-styled HTML without Noodle metadata or external font links.
                            </p>
                          </button>
                          <button
                            type="button"
                            onClick={() => setHtmlExportProfile('editable')}
                            className={`rounded-[14px] p-5 text-left transition-colors ${
                              htmlExportProfile === 'editable'
                                ? 'border-[1.5px] border-outline bg-gold-tint'
                                : 'border-[1.5px] border-border bg-card hover:border-input'
                            }`}
                          >
                            <p className="font-heading text-base font-semibold">Noodle editable HTML</p>
                            <p className="mt-1 text-sm leading-6 text-muted-foreground">
                              Includes Noodle metadata for round-trip imports back into the builder.
                            </p>
                          </button>
                        </div>
                      </BuilderModalPanel>

                      <BuilderModalPanel
                        title="HTML mode"
                        description="Choose whether you want a paste-ready fragment or a standalone HTML document wrapper."
                      >
                        <div className="grid gap-3 md:grid-cols-2">
                          <button
                            type="button"
                            onClick={() => setExportMode('fragment')}
                            className={`rounded-[14px] p-5 text-left transition-colors ${
                              exportMode === 'fragment'
                                ? 'border-[1.5px] border-outline bg-gold-tint'
                                : 'border-[1.5px] border-border bg-card hover:border-input'
                            }`}
                          >
                            <p className="font-heading text-base font-semibold">HTML fragment</p>
                            <p className="mt-1 text-sm leading-6 text-muted-foreground">
                              Best for pasting directly into Moodle.
                            </p>
                          </button>
                          <button
                            type="button"
                            onClick={() => setExportMode('document')}
                            className={`rounded-[14px] p-5 text-left transition-colors ${
                              exportMode === 'document'
                                ? 'border-[1.5px] border-outline bg-gold-tint'
                                : 'border-[1.5px] border-border bg-card hover:border-input'
                            }`}
                          >
                            <p className="font-heading text-base font-semibold">Full HTML document</p>
                            <p className="mt-1 text-sm leading-6 text-muted-foreground">Standalone file with a complete document wrapper.</p>
                          </button>
                        </div>
                      </BuilderModalPanel>
                    </div>
                  ) : (
                    <BuilderModalPanel
                      title="Project file export"
                      description="This export includes the active page, theme settings, variables, and only the asset-library images this project actually uses."
                      tone="muted"
                    />
                  )}
                </div>

                <div className="space-y-4">
                  <BuilderModalPanel
                    title="Checklist"
                    description={checklistItems.length === 0 ? 'Everything in the quick scan looks ready to go.' : `${checklistItems.length} warning${checklistItems.length === 1 ? '' : 's'} found before export.`}
                    tone={checklistItems.length === 0 ? 'success' : 'warning'}
                  >
                    {checklistItems.length === 0 ? (
                      <div className="flex items-start gap-3">
                        <CheckCircle2 className="mt-0.5 h-5 w-5" />
                        <div className="space-y-1.5">
                          <p className="font-heading text-base font-semibold">Ready to publish</p>
                          <p className="text-sm leading-6 opacity-90">
                            {exportTarget === 'project'
                              ? 'Your project file is ready for portable backup or transfer.'
                              : 'Your HTML export is ready to copy or download.'}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="max-h-[300px] space-y-2 overflow-auto pr-1">
                        {checklistItems.map((item) => (
                          <div key={item.id} className="rounded-[14px] border-[1.5px] border-outline bg-gold-tint p-4">
                            <div className="flex items-start gap-3">
                              <AlertTriangle className="mt-0.5 h-5 w-5 text-gold-deep" />
                              <div className="space-y-1">
                                <p className="font-heading text-sm font-semibold text-foreground">{item.title}</p>
                                <p className="text-sm leading-6 text-muted-foreground">{item.message}</p>
                                {item.blockType && (
                                  <p className="label-mono text-gold-deep">
                                    {item.blockType} block
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </BuilderModalPanel>

                  <BuilderModalPanel
                    title="Export action"
                    description={exportTarget === 'html'
                      ? `You are exporting a ${exportMode === 'fragment' ? 'fragment' : 'full document'} HTML file.`
                      : 'You are exporting a portable project file for backup or transfer.'}
                  >
                    <DialogFooter className="gap-2 sm:flex-col sm:items-stretch sm:space-x-0">
                      {exportTarget === 'html' ? (
                        <>
                          <Button variant="outline" onClick={copyHtml} className="gap-1.5">
                            <Copy className="h-4 w-4" />
                            Copy {exportMode === 'fragment' ? 'fragment' : 'document'}
                          </Button>
                          <Button onClick={downloadHtml} className="gap-1.5">
                            <Download className="h-4 w-4" />
                            Download HTML
                          </Button>
                        </>
                      ) : (
                        <Button onClick={downloadProjectFile} className="gap-1.5">
                          <Download className="h-4 w-4" />
                          Download .noodle file
                        </Button>
                      )}
                    </DialogFooter>
                  </BuilderModalPanel>
                </div>
              </div>
            </BuilderModalContent>
          </Dialog>
        </div>
      </header>

      <ResizablePanelGroup direction="horizontal" className="flex-1">
        <ResizablePanel defaultSize={35} minSize={25}>
          <div className="flex h-full flex-col">
            <div className="flex shrink-0 items-center justify-between border-b border-border px-4 py-2.5">
              <p className="label-mono text-muted-foreground">Blocks</p>
              <p className="label-mono tabular text-muted-foreground">{activeProject.blocks.length}</p>
            </div>
            <ScrollArea className="flex-1 bg-background p-3">
              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                <SortableContext items={activeProject.blocks.map((block) => block.id)} strategy={verticalListSortingStrategy}>
                  <div className="space-y-1.5">
                    {activeProject.blocks.map((block, index) => (
                      <SortableBlockItem
                        key={block.id}
                        block={block}
                        isSelected={block.id === selectedId}
                        onSelect={() => setSelectedId(block.id === selectedId ? null : block.id)}
                        onDuplicate={() => duplicateBlock(block.id)}
                        onDelete={() => deleteBlock(block.id)}
                        onInsertAbove={(newBlock) => insertBlockAt(newBlock, index)}
                        onInsertBelow={(newBlock) => insertBlockAt(newBlock, index + 1)}
                        onSaveSnippet={() => handleSaveSnippet(block)}
                      />
                    ))}
                  </div>
                </SortableContext>
              </DndContext>
              {activeProject.blocks.length === 0 && (
                <div className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground">
                  <p className="font-heading text-base font-semibold text-foreground">This page is empty</p>
                  <p className="mt-1 text-sm">Use Add block, or start from a template in Library.</p>
                </div>
              )}
            </ScrollArea>

            {selectedBlock && (
              <div className="flex min-h-0 flex-col border-t-[1.5px] border-outline bg-background" style={{ maxHeight: '50%' }}>
                <div className="shrink-0 border-b border-border bg-surface-3 px-4 py-2.5">
                  <p className="label-mono text-gold-deep">Block settings</p>
                </div>
                <ScrollArea className="flex-1 bg-background p-3">
                  <BlockSettings
                    block={selectedBlock}
                    onChange={updateBlock}
                    assets={assets}
                    onUploadAsset={handleUploadAsset}
                    onDeleteAsset={handleDeleteAsset}
                  />
                </ScrollArea>
              </div>
            )}
          </div>
        </ResizablePanel>

        <ResizableHandle withHandle />

        <ResizablePanel defaultSize={65} minSize={35}>
          <PreviewPanel
            fragmentHtml={fragmentHtml}
            sourceHtml={exportHtml}
            themeId={activeProject.themeId}
            isDarkMode={mode === 'dark'}
            mode={previewMode}
            onModeChange={setPreviewMode}
            exportModeLabel={exportModeLabel}
          />
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
};

export default Index;
