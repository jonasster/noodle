import { Palette, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { THEMES } from '@/lib/themes';
import { useState } from 'react';

interface ThemeSwitcherProps {
  themeId: string;
  onChangeTheme: (id: string) => void;
}

export function ThemeSwitcher({ themeId, onChangeTheme }: ThemeSwitcherProps) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8" title="Theme">
          <Palette className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-2" align="end">
        <p className="text-xs font-semibold mb-2 px-2">Output Theme</p>
        {THEMES.map(t => (
          <button
            key={t.id}
            className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-sm hover:bg-muted transition-colors"
            onClick={() => { onChangeTheme(t.id); setOpen(false); }}
          >
            <div className="flex gap-1 shrink-0">
              {t.previewColors.map((c, i) => (
                <div key={i} className="w-3.5 h-3.5 rounded-full border border-border" style={{ background: c }} />
              ))}
            </div>
            <div className="flex-1 text-left min-w-0">
              <p className="font-medium text-xs">{t.name}</p>
              <p className="text-[10px] text-muted-foreground truncate">{t.description}</p>
            </div>
            {t.id === themeId && <Check className="h-4 w-4 shrink-0 text-gold-deep" />}
          </button>
        ))}
      </PopoverContent>
    </Popover>
  );
}
