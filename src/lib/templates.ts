import { ContentBlock, createDefaultBlock, generateBlockId } from './block-types';
import { readRenamedKey } from './local-storage';

export interface PageTemplate {
  id: string;
  name: string;
  description: string;
  icon: string;
  tags: string[];
  favorite: boolean;
  createdAt?: string;
  updatedAt?: string;
  isCustom?: boolean;
  blocks: () => ContentBlock[];
}

const STORAGE_KEY = 'noodle-custom-templates';
const LEGACY_STORAGE_KEY = 'aau-custom-templates';

interface StoredTemplate {
  id: string;
  name: string;
  description: string;
  icon?: string;
  tags?: string[];
  favorite?: boolean;
  createdAt?: string;
  updatedAt?: string;
  blocks: ContentBlock[];
}

function hydrateStoredTemplate(template: StoredTemplate): PageTemplate {
  const now = new Date().toISOString();
  return {
    id: template.id,
    name: template.name,
    description: template.description,
    icon: template.icon ?? '⭐',
    tags: template.tags ?? [],
    favorite: template.favorite ?? false,
    createdAt: template.createdAt ?? now,
    updatedAt: template.updatedAt ?? now,
    isCustom: true,
    blocks: () => template.blocks.map((block) => ({ ...block, id: generateBlockId() })),
  };
}

export function loadCustomTemplates(): PageTemplate[] {
  try {
    const raw = readRenamedKey(STORAGE_KEY, LEGACY_STORAGE_KEY);
    if (!raw) return [];
    const stored: StoredTemplate[] = JSON.parse(raw);
    return stored.map(hydrateStoredTemplate);
  } catch {
    return [];
  }
}

function loadStoredTemplates(): StoredTemplate[] {
  try {
    const raw = readRenamedKey(STORAGE_KEY, LEGACY_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveStoredTemplates(templates: StoredTemplate[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(templates));
}

export function saveCustomTemplate(
  name: string,
  description: string,
  blocks: ContentBlock[],
  partial?: Partial<Pick<StoredTemplate, 'icon' | 'tags' | 'favorite'>>,
): void {
  const now = new Date().toISOString();
  const existing = loadStoredTemplates();
  existing.push({
    id: `custom-${Date.now()}`,
    name,
    description,
    icon: partial?.icon ?? '⭐',
    tags: partial?.tags ?? [],
    favorite: partial?.favorite ?? false,
    createdAt: now,
    updatedAt: now,
    blocks,
  });
  saveStoredTemplates(existing);
}

export function updateCustomTemplate(id: string, updates: Partial<Omit<StoredTemplate, 'id' | 'blocks' | 'createdAt'>>): void {
  const nextTemplates = loadStoredTemplates().map((template) =>
    template.id === id
      ? { ...template, ...updates, updatedAt: new Date().toISOString() }
      : template,
  );
  saveStoredTemplates(nextTemplates);
}

export function deleteCustomTemplate(id: string): void {
  const existing = loadStoredTemplates().filter((template) => template.id !== id);
  saveStoredTemplates(existing);
}

export function filterTemplates(templates: PageTemplate[], query: string, activeTags: string[] = []): PageTemplate[] {
  const normalizedQuery = query.trim().toLowerCase();
  return templates.filter((template) => {
    const matchesQuery = !normalizedQuery || [template.name, template.description, ...template.tags].some((value) =>
      value.toLowerCase().includes(normalizedQuery),
    );
    const matchesTags = activeTags.length === 0 || activeTags.every((tag) => template.tags.includes(tag));
    return matchesQuery && matchesTags;
  });
}

export const PAGE_TEMPLATES: PageTemplate[] = [
  {
    id: 'blank',
    name: 'Blank Page',
    description: 'Start from scratch with an empty canvas.',
    icon: '📄',
    tags: ['starter'],
    favorite: false,
    blocks: () => [],
  },
  {
    id: 'lecture-overview',
    name: 'Lecture Overview',
    description: 'A structured layout for presenting lecture content with learning objectives and key topics.',
    icon: '🎓',
    tags: ['lecture', 'overview'],
    favorite: false,
    blocks: () => [
      { ...createDefaultBlock('hero'), id: generateBlockId(), heading: 'Lecture 1: Introduction to the Course', subtext: 'Week 1 — Getting Started', backgroundColor: '#211a52', textColor: '#ffffff', backgroundType: 'color', backgroundImage: '' } as ContentBlock,
      { ...createDefaultBlock('callout'), id: generateBlockId(), variant: 'tip', title: 'Learning Objectives', text: 'By the end of this lecture, you will be able to:\n• Understand the course structure\n• Identify key concepts\n• Apply foundational methods' } as ContentBlock,
      { ...createDefaultBlock('heading'), id: generateBlockId(), level: 'h2', text: 'Key Topics', alignment: 'left', color: '#211a52' } as ContentBlock,
      { ...createDefaultBlock('grid'), id: generateBlockId(), columns: 2, cells: ['<strong>Topic 1</strong><br/>Introduction to core principles and terminology.', '<strong>Topic 2</strong><br/>Overview of methods and frameworks used in the field.'] } as ContentBlock,
      { ...createDefaultBlock('heading'), id: generateBlockId(), level: 'h3', text: 'Required Reading', alignment: 'left', color: '#211a52' } as ContentBlock,
      { ...createDefaultBlock('text'), id: generateBlockId(), html: '<ul><li>Chapter 1–3 of the course textbook</li><li>Supplementary article (see Moodle resources)</li></ul>', alignment: 'left' } as ContentBlock,
      { ...createDefaultBlock('divider'), id: generateBlockId(), variant: 'line', spacerHeight: 32 } as ContentBlock,
      { ...createDefaultBlock('callout'), id: generateBlockId(), variant: 'info', title: 'Next Steps', text: 'Prepare for the seminar by completing the reading and submitting your reflections before Friday.' } as ContentBlock,
    ],
  },
  {
    id: 'assignment-page',
    name: 'Assignment Page',
    description: 'A clear assignment brief with deadlines, requirements, and submission instructions.',
    icon: '📝',
    tags: ['assignment', 'assessment'],
    favorite: false,
    blocks: () => [
      { ...createDefaultBlock('hero'), id: generateBlockId(), heading: 'Assignment 1: Research Report', subtext: 'Due: Week 5 — Friday 23:59', backgroundColor: '#007fa3', textColor: '#ffffff', backgroundType: 'color', backgroundImage: '' } as ContentBlock,
      { ...createDefaultBlock('heading'), id: generateBlockId(), level: 'h2', text: 'Assignment Brief', alignment: 'left', color: '#211a52' } as ContentBlock,
      { ...createDefaultBlock('text'), id: generateBlockId(), html: '<p>Write a 2000-word research report on a topic of your choice from the provided list. The report should demonstrate critical analysis and use at least 5 academic sources.</p>', alignment: 'left' } as ContentBlock,
      { ...createDefaultBlock('callout'), id: generateBlockId(), variant: 'warning', title: 'Deadline', text: 'Submit via Moodle by Friday Week 5, 23:59. Late submissions will incur a penalty.' } as ContentBlock,
      { ...createDefaultBlock('heading'), id: generateBlockId(), level: 'h3', text: 'Requirements', alignment: 'left', color: '#211a52' } as ContentBlock,
      { ...createDefaultBlock('text'), id: generateBlockId(), html: '<ul><li><strong>Format & Structure:</strong> Use APA 7th edition formatting. Include: title page, introduction, body, conclusion, and reference list.</li><li><strong>Grading Criteria:</strong> Critical analysis (40%), Use of sources (25%), Structure & clarity (20%), Formatting (15%).</li><li><strong>Submission Instructions:</strong> Upload a single PDF file to the Moodle assignment dropbox. Name your file: StudentID_Assignment1.pdf</li></ul>', alignment: 'left' } as ContentBlock,
      { ...createDefaultBlock('divider'), id: generateBlockId(), variant: 'spacer', spacerHeight: 16 } as ContentBlock,
      { ...createDefaultBlock('button'), id: generateBlockId(), text: 'Submit Assignment', url: '#', color: '#007fa3', alignment: 'center' } as ContentBlock,
    ],
  },
  {
    id: 'module-intro',
    name: 'Module Introduction',
    description: 'Welcome page for a course module with overview, schedule, and contact information.',
    icon: '📚',
    tags: ['module', 'intro'],
    favorite: false,
    blocks: () => [
      { ...createDefaultBlock('hero'), id: generateBlockId(), heading: 'Module: Digital Transformation', subtext: 'Semester 3 — 10 ECTS', backgroundColor: '#211a52', textColor: '#ffffff', backgroundType: 'color', backgroundImage: '' } as ContentBlock,
      { ...createDefaultBlock('text'), id: generateBlockId(), html: '<p>Welcome to the Digital Transformation module. This module explores how organisations leverage technology to innovate and create value.</p>', alignment: 'left' } as ContentBlock,
      { ...createDefaultBlock('heading'), id: generateBlockId(), level: 'h2', text: 'Module Overview', alignment: 'left', color: '#211a52' } as ContentBlock,
      { ...createDefaultBlock('grid'), id: generateBlockId(), columns: 3, cells: [
        '<strong>📅 Schedule</strong><br/>Lectures: Mon 10–12<br/>Seminars: Wed 14–16',
        '<strong>📍 Location</strong><br/>CREATE Building<br/>Room 1.125',
        '<strong>👤 Coordinator</strong><br/>Prof. Jensen<br/>office@example.edu',
      ] } as ContentBlock,
      { ...createDefaultBlock('heading'), id: generateBlockId(), level: 'h2', text: 'What You Will Learn', alignment: 'left', color: '#211a52' } as ContentBlock,
      { ...createDefaultBlock('card'), id: generateBlockId(), title: 'Core Competencies', text: 'Digital strategy, platform thinking, data-driven decision making, and change management.', accentColor: '#594fbf' } as ContentBlock,
      { ...createDefaultBlock('callout'), id: generateBlockId(), variant: 'success', title: 'Assessment', text: 'Portfolio exam (60%) + Group project (40%). Details will be shared in Week 2.' } as ContentBlock,
    ],
  },
  {
    id: 'weekly-plan',
    name: 'Weekly Plan',
    description: 'A week-by-week schedule with activities, readings, and deadlines.',
    icon: '📅',
    tags: ['weekly', 'schedule'],
    favorite: false,
    blocks: () => [
      { ...createDefaultBlock('heading'), id: generateBlockId(), level: 'h1', text: 'Week 3: Data Analysis Methods', alignment: 'left', color: '#211a52' } as ContentBlock,
      { ...createDefaultBlock('callout'), id: generateBlockId(), variant: 'info', title: 'This Week at a Glance', text: 'Focus: Quantitative research methods and basic statistical analysis.' } as ContentBlock,
      { ...createDefaultBlock('grid'), id: generateBlockId(), columns: 2, cells: [
        '<strong>Monday — Lecture</strong><br/>Introduction to statistical methods<br/><em>Room: CREATE 2.110</em>',
        '<strong>Wednesday — Workshop</strong><br/>Hands-on data analysis with SPSS<br/><em>Room: Computer Lab B</em>',
      ] } as ContentBlock,
      { ...createDefaultBlock('heading'), id: generateBlockId(), level: 'h3', text: 'Preparation', alignment: 'left', color: '#211a52' } as ContentBlock,
      { ...createDefaultBlock('text'), id: generateBlockId(), html: '<ul><li>Read Chapter 5: Quantitative Methods</li><li>Complete the pre-lecture quiz on Moodle</li><li>Download the dataset from Resources</li></ul>', alignment: 'left' } as ContentBlock,
      { ...createDefaultBlock('callout'), id: generateBlockId(), variant: 'warning', title: 'Reminder', text: 'Assignment 1 draft is due this Friday at 23:59.' } as ContentBlock,
    ],
  },
  {
    id: 'theme-showcase',
    name: 'Theme Showcase',
    description: 'All block types in one page — perfect for comparing themes.',
    icon: '🎨',
    tags: ['showcase', 'theme'],
    favorite: false,
    blocks: () => [
      { ...createDefaultBlock('hero'), id: generateBlockId(), heading: 'Theme Showcase', subtext: 'Every block type in one place', backgroundColor: '#211a52', textColor: '#ffffff', backgroundType: 'color', backgroundImage: '' } as ContentBlock,
      { ...createDefaultBlock('heading'), id: generateBlockId(), level: 'h2', text: 'Section Heading (H2)', alignment: 'left', color: '#211a52' } as ContentBlock,
      { ...createDefaultBlock('text'), id: generateBlockId(), html: '<p>This is a standard text block with <strong>bold</strong>, <em>italic</em>, and <a href="#">linked text</a>. It demonstrates how body copy renders across different themes.</p>', alignment: 'left' } as ContentBlock,
      { ...createDefaultBlock('card'), id: generateBlockId(), title: 'Feature Card', text: 'Cards showcase structural differences — left accents, bottom rules, gradient tops, or dashed borders depending on the active theme.', accentColor: '#594fbf' } as ContentBlock,
      { ...createDefaultBlock('card'), id: generateBlockId(), title: 'Second Card', text: 'A second card to see how multiple cards look together in sequence.', accentColor: '#007fa3' } as ContentBlock,
      { ...createDefaultBlock('callout'), id: generateBlockId(), variant: 'info', title: 'Information Callout', text: 'Each theme renders callouts differently: classic boxes, terminal output, minimal rules, rounded pills, or annotated frames.' } as ContentBlock,
      { ...createDefaultBlock('callout'), id: generateBlockId(), variant: 'warning', title: 'Warning Callout', text: 'This is a warning variant to compare how different callout types render.' } as ContentBlock,
      { ...createDefaultBlock('quote'), id: generateBlockId(), text: 'The best way to predict the future is to invent it.', attribution: '— Alan Kay', borderColor: '#594fbf' } as ContentBlock,
      { ...createDefaultBlock('divider'), id: generateBlockId(), variant: 'line', spacerHeight: 32 } as ContentBlock,
      { ...createDefaultBlock('heading'), id: generateBlockId(), level: 'h3', text: 'Data Table', alignment: 'left', color: '#211a52' } as ContentBlock,
      { ...createDefaultBlock('table'), id: generateBlockId(), rows: [['Feature', 'Signal', 'Dark', 'Paper', 'Soft', 'Blueprint'], ['Cards', 'Subtle border', 'Glow border', 'Bottom rule', 'Gradient top', 'Dashed'], ['Callouts', 'Minimal', 'Terminal', 'Minimal', 'Pill', 'Annotation'], ['Quotes', 'Thin line', 'Double bar', 'Indent only', 'Watermark', 'Bracket']], hasHeader: true, stripeColor: '#f9f9f9' } as ContentBlock,
      { ...createDefaultBlock('heading'), id: generateBlockId(), level: 'h3', text: 'Project Timeline', alignment: 'left', color: '#211a52' } as ContentBlock,
      { ...createDefaultBlock('timeline'), id: generateBlockId(), items: [{ title: 'Research Phase', description: 'Literature review and data collection.', date: 'Week 1–3' }, { title: 'Analysis', description: 'Process data and identify patterns.', date: 'Week 4–5' }, { title: 'Final Report', description: 'Write up findings and submit.', date: 'Week 6' }], color: '#594fbf' } as ContentBlock,
      { ...createDefaultBlock('objectives'), id: generateBlockId(), heading: 'Learning Objectives', items: ['Compare visual differences across all five themes', 'Understand how structural tokens affect HTML output', 'Verify Moodle light/dark mode compatibility'], iconColor: '#0e8563' } as ContentBlock,
      { ...createDefaultBlock('profileCard'), id: generateBlockId(), name: 'Dr. Jane Smith', role: 'Associate Professor', bio: 'Expert in human-computer interaction and digital learning environments.', email: 'jsmith@university.dk', imageUrl: '' } as ContentBlock,
      { ...createDefaultBlock('button'), id: generateBlockId(), text: 'Call to Action', url: '#', color: '#594fbf', alignment: 'center' } as ContentBlock,
      { ...createDefaultBlock('references'), id: generateBlockId(), heading: 'References', items: [{ authors: 'Smith, J. & Doe, A.', year: '2024', title: 'Design Systems for Educational Platforms', source: 'Journal of Digital Learning, 12(3), 45–67', doi: 'https://doi.org/10.1234/example' }] } as ContentBlock,
    ],
  },
];
