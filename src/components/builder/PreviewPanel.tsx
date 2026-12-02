import { useMemo } from 'react';
import { Code2, Eye, PanelsTopLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { getThemeTokens } from '@/lib/themes';

export type PreviewMode = 'preview' | 'html' | 'split';

interface PreviewPanelProps {
  fragmentHtml: string;
  sourceHtml: string;
  themeId: string;
  isDarkMode: boolean;
  mode: PreviewMode;
  onModeChange: (mode: PreviewMode) => void;
  exportModeLabel: string;
}

function buildPreviewDocument(fragmentHtml: string, isDarkMode: boolean): string {
  const pageBackground = isDarkMode ? '#16181d' : '#ffffff';
  const pageColor = isDarkMode ? '#edf1f5' : '#1f2937';

  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;padding:32px 20px;background:${pageBackground};color:${pageColor};font-family:Inter,sans-serif;">${fragmentHtml}</body></html>`;
}

function HtmlPanel({ html }: { html: string }) {
  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-[20px] border-[1.5px] border-outline bg-[#263B52]">
      <div className="flex items-center justify-between border-b border-[#3B4D61] px-4 py-3">
        <span className="label-mono text-[#FDEDC4]">Generated HTML</span>
        <span className="label-mono text-[#C9C1A6]">Read only</span>
      </div>
      <ScrollArea className="flex-1">
        <pre className="min-h-full whitespace-pre-wrap break-words px-4 py-4 font-mono text-[12px] leading-6 text-[#FBF3D9]">
          <code>{html}</code>
        </pre>
      </ScrollArea>
    </div>
  );
}

const MODES: { id: PreviewMode; label: string; icon: typeof Eye }[] = [
  { id: 'preview', label: 'Preview', icon: Eye },
  { id: 'split', label: 'Split', icon: PanelsTopLeft },
  { id: 'html', label: 'HTML', icon: Code2 },
];

export function PreviewPanel({
  fragmentHtml,
  sourceHtml,
  themeId,
  isDarkMode,
  mode,
  onModeChange,
  exportModeLabel,
}: PreviewPanelProps) {
  const theme = getThemeTokens(themeId);
  const previewDocument = useMemo(
    () => buildPreviewDocument(fragmentHtml, isDarkMode),
    [fragmentHtml, isDarkMode],
  );

  const showPreview = mode === 'preview' || mode === 'split';
  const showHtml = mode === 'html' || mode === 'split';

  return (
    <div className="flex h-full flex-col bg-surface-2">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-2.5">
        <p className="text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{theme.name}</span>
          <span aria-hidden="true"> · </span>
          {isDarkMode ? 'dark' : 'light'} Moodle page · {exportModeLabel}
        </p>
        <div role="group" aria-label="View" className="inline-flex gap-0.5 rounded-full border-[1.5px] border-outline bg-card p-1">
          {MODES.map(({ id, label, icon: Icon }) => (
            <Button
              key={id}
              variant="ghost"
              size="sm"
              aria-pressed={mode === id}
              className="h-8 gap-1.5 px-3 aria-pressed:bg-gold aria-pressed:text-[#263B52] aria-pressed:hover:bg-gold"
              onClick={() => onModeChange(id)}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </Button>
          ))}
        </div>
      </div>

      <div className={`grid min-h-0 flex-1 gap-4 p-4 ${showPreview && showHtml ? 'md:grid-cols-[minmax(0,1.2fr)_minmax(0,0.9fr)]' : 'grid-cols-1'}`}>
        {showPreview && (
          <div className="min-h-0 overflow-hidden rounded-[20px] border-[1.5px] border-outline bg-card">
            <iframe
              title="Page preview"
              srcDoc={previewDocument}
              className="h-full w-full border-0"
              sandbox="allow-same-origin"
            />
          </div>
        )}

        {showHtml && <HtmlPanel html={sourceHtml} />}
      </div>
    </div>
  );
}
