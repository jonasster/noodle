// The default colour swatches offered in colour pickers.
export const DEFAULT_COLORS = {
  primary: '#211a52',
  secondary: ['#594fbf', '#54616e'],
  accent: [
    '#bb5b17', '#df8e2e', '#97701f', '#b19335',
    '#007fa3', '#31a9c1', '#a16547', '#cc8b66',
    '#0e8563', '#5caf8d', '#cc445b', '#e78293',
  ],
} as const;

export const ALL_COLORS = [
  DEFAULT_COLORS.primary,
  ...DEFAULT_COLORS.secondary,
  ...DEFAULT_COLORS.accent,
];

export const COLOR_LABELS: Record<string, string> = {
  '#211a52': 'Primary (Dark Indigo)',
  '#594fbf': 'Secondary (Purple)',
  '#54616e': 'Secondary (Slate)',
  '#bb5b17': 'Burnt Orange',
  '#df8e2e': 'Amber',
  '#97701f': 'Dark Gold',
  '#b19335': 'Gold',
  '#007fa3': 'Teal',
  '#31a9c1': 'Cyan',
  '#a16547': 'Brown',
  '#cc8b66': 'Tan',
  '#0e8563': 'Green',
  '#5caf8d': 'Mint',
  '#cc445b': 'Rose',
  '#e78293': 'Pink',
};
