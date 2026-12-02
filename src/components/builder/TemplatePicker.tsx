import { useState, useEffect } from 'react';
import { PAGE_TEMPLATES, PageTemplate, loadCustomTemplates, saveCustomTemplate, deleteCustomTemplate, filterTemplates } from '@/lib/templates';
import { ContentBlock } from '@/lib/block-types';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { LayoutTemplate, Save, Search, Trash2 } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

interface TemplatePickerProps {
  onApply: (blocks: ContentBlock[]) => void;
  currentBlocks: ContentBlock[];
  searchQuery: string;
  onSearchQueryChange: (query: string) => void;
}

export function TemplatePicker({ onApply, currentBlocks, searchQuery, onSearchQueryChange }: TemplatePickerProps) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<PageTemplate | null>(null);
  const [customTemplates, setCustomTemplates] = useState<PageTemplate[]>([]);
  const [showSave, setShowSave] = useState(false);
  const [saveName, setSaveName] = useState('');
  const [saveDesc, setSaveDesc] = useState('');

  useEffect(() => {
    if (open) setCustomTemplates(loadCustomTemplates());
  }, [open]);

  const handleApply = () => {
    if (selected) {
      onApply(selected.blocks());
      setOpen(false);
      setSelected(null);
    }
  };

  const handleSave = () => {
    if (!saveName.trim()) return;
    if (currentBlocks.length === 0) {
      toast({ title: 'Nothing to save', description: 'Add some blocks before saving a template.' });
      return;
    }
    saveCustomTemplate(saveName.trim(), saveDesc.trim() || 'Custom template', currentBlocks);
    setCustomTemplates(loadCustomTemplates());
    setSaveName('');
    setSaveDesc('');
    setShowSave(false);
    toast({ title: 'Template saved!', description: `"${saveName.trim()}" is now available in your templates.` });
  };

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    deleteCustomTemplate(id);
    setCustomTemplates(loadCustomTemplates());
    if (selected?.id === id) setSelected(null);
    toast({ title: 'Template deleted' });
  };

  const allTemplates = [...PAGE_TEMPLATES, ...customTemplates];
  const filteredTemplates = filterTemplates(allTemplates, searchQuery);

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) { setSelected(null); setShowSave(false); onSearchQueryChange(''); } }}>
      <DialogTrigger asChild>
        <Button size="sm" variant="ghost" className="gap-1.5">
          <LayoutTemplate className="h-4 w-4" />Templates
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Templates</DialogTitle>
          <DialogDescription>Choose a template to start from, or save your current layout as a reusable template.</DialogDescription>
        </DialogHeader>

        {showSave ? (
          <div className="space-y-3 py-2">
            <Input
              placeholder="Template name"
              value={saveName}
              onChange={(e) => setSaveName(e.target.value)}
              autoFocus
            />
            <Textarea
              placeholder="Short description (optional)"
              value={saveDesc}
              onChange={(e) => setSaveDesc(e.target.value)}
              rows={2}
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setShowSave(false)}>Cancel</Button>
              <Button size="sm" disabled={!saveName.trim() || currentBlocks.length === 0} onClick={handleSave}>
                Save Template
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="relative py-2">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => onSearchQueryChange(e.target.value)}
                placeholder="Search templates"
                className="pl-9"
              />
            </div>
            <div className="grid grid-cols-2 gap-3 py-2 max-h-[400px] overflow-y-auto">
              {filteredTemplates.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setSelected(t)}
                  className={`group relative flex flex-col items-start gap-1 rounded-lg border p-4 text-left transition-colors hover:bg-surface-3 ${
                    selected?.id === t.id ? 'border-outline bg-gold-tint' : 'border-border'
                  }`}
                >
                  <span className="text-2xl">{t.icon}</span>
                  <span className="text-sm font-semibold">{t.name}</span>
                  <span className="text-xs text-muted-foreground leading-snug">{t.description}</span>
                  {t.isCustom && (
                    <button
                      onClick={(e) => handleDelete(t.id, e)}
                      className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-destructive/10 text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </button>
              ))}
              {filteredTemplates.length === 0 && (
                <div className="col-span-2 rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                  No templates match "{searchQuery}".
                </div>
              )}
            </div>
            <div className="flex justify-between gap-2 pt-2">
              <Button variant="outline" size="sm" className="gap-1.5" onClick={() => setShowSave(true)}>
                <Save className="h-3.5 w-3.5" />Save Current as Template
              </Button>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => setOpen(false)}>Cancel</Button>
                <Button size="sm" disabled={!selected} onClick={handleApply}>
                  Use Template
                </Button>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
