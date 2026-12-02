import type { ContentBlock } from './block-types';
import type { VariableRecord } from './variables';
import { PAGE_TEMPLATES } from './templates';

export interface PresetRecord {
  id: string;
  name: string;
  description: string;
  themeId: string;
  accentColor: string;
  defaultVariables: VariableRecord[];
  starterBlocks: ContentBlock[];
  isCustom?: boolean;
}

const STORAGE_KEY = 'noodle-custom-presets';

type StoredPreset = Omit<PresetRecord, 'isCustom'>;

const BUILTIN_PRESETS: PresetRecord[] = [
  {
    id: 'preset-course',
    name: 'Course Shell',
    description: 'A polished course landing page with reusable course variables.',
    themeId: 'nordic',
    accentColor: '#211a52',
    defaultVariables: [
      { id: 'var-course-name', key: 'course_name', label: 'Course name', value: 'Course Name' },
      { id: 'var-course-code', key: 'course_code', label: 'Course code', value: 'COURSE101' },
      { id: 'var-coordinator-email', key: 'coordinator_email', label: 'Coordinator email', value: 'coordinator@example.com' },
    ],
    starterBlocks: PAGE_TEMPLATES.find((template) => template.id === 'module-intro')?.blocks() ?? [],
  },
  {
    id: 'preset-assignment',
    name: 'Assignment Brief',
    description: 'Assignment-ready styling with deadline and submission variables.',
    themeId: 'blueprint',
    accentColor: '#007fa3',
    defaultVariables: [
      { id: 'var-assignment-name', key: 'assignment_name', label: 'Assignment name', value: 'Assignment 1' },
      { id: 'var-due-date', key: 'due_date', label: 'Due date', value: 'Friday 23:59' },
      { id: 'var-submission-link', key: 'submission_link', label: 'Submission link', value: 'https://example.com/submit' },
    ],
    starterBlocks: PAGE_TEMPLATES.find((template) => template.id === 'assignment-page')?.blocks() ?? [],
  },
  {
    id: 'preset-weekly',
    name: 'Weekly Update',
    description: 'Fast weekly plan setup with week and topic variables.',
    themeId: 'soft',
    accentColor: '#594fbf',
    defaultVariables: [
      { id: 'var-week-number', key: 'week_number', label: 'Week number', value: '3' },
      { id: 'var-week-topic', key: 'week_topic', label: 'Week topic', value: 'Topic title' },
    ],
    starterBlocks: PAGE_TEMPLATES.find((template) => template.id === 'weekly-plan')?.blocks() ?? [],
  },
];

export function loadCustomPresets(): PresetRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const stored: StoredPreset[] = JSON.parse(raw);
    return stored.map((preset) => ({ ...preset, isCustom: true }));
  } catch {
    return [];
  }
}

export function getPresets(): PresetRecord[] {
  return [...BUILTIN_PRESETS, ...loadCustomPresets()];
}

export function saveCustomPreset(preset: Omit<PresetRecord, 'id' | 'isCustom'>): PresetRecord {
  const nextPreset: StoredPreset = {
    ...preset,
    id: `preset-${Date.now()}`,
  };
  const existing = loadCustomStoredPresets();
  existing.push(nextPreset);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(existing));
  return { ...nextPreset, isCustom: true };
}

export function deleteCustomPreset(id: string): void {
  const next = loadCustomStoredPresets().filter((preset) => preset.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
}

function loadCustomStoredPresets(): StoredPreset[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}
