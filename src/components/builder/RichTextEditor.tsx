import { useRef, useEffect, useCallback, useState } from 'react';
import { Bold, Italic, Underline, List, ListOrdered, Link, Code, Palette } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { ALL_COLORS, COLOR_LABELS } from '@/lib/default-colors';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  className?: string;
}

const FONT_SIZES = [
  { label: 'Small', value: '2' },
  { label: 'Normal', value: '3' },
  { label: 'Large', value: '5' },
  { label: 'X-Large', value: '6' },
];

const BLOCK_FORMATS = [
  { label: 'Paragraph', value: 'p' },
  { label: 'Heading 1', value: 'h1' },
  { label: 'Heading 2', value: 'h2' },
  { label: 'Heading 3', value: 'h3' },
  { label: 'Heading 4', value: 'h4' },
];

export function RichTextEditor({ value, onChange, className }: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const isInitialMount = useRef(true);
  const [sourceMode, setSourceMode] = useState(false);

  useEffect(() => {
    if (editorRef.current && isInitialMount.current) {
      editorRef.current.innerHTML = value;
      isInitialMount.current = false;
    }
  }, [value]);

  useEffect(() => {
    if (editorRef.current && !isInitialMount.current && !sourceMode) {
      if (editorRef.current.innerHTML !== value) {
        editorRef.current.innerHTML = value;
      }
    }
  }, [value, sourceMode]);

  const handleInput = useCallback(() => {
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
  }, [onChange]);

  const exec = useCallback((command: string, val?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, val);
    handleInput();
  }, [handleInput]);

  const handleLink = useCallback(() => {
    const url = prompt('Enter URL:');
    if (url) exec('createLink', url);
  }, [exec]);

  const handleBlockFormat = useCallback((tag: string) => {
    exec('formatBlock', tag);
  }, [exec]);

  const handleTextColor = useCallback((color: string) => {
    exec('foreColor', color);
  }, [exec]);

  const handleFontSize = useCallback((size: string) => {
    exec('fontSize', size);
  }, [exec]);

  const toggleSource = useCallback(() => {
    if (sourceMode && editorRef.current) {
      // Switching back to visual — sync content into contentEditable
      editorRef.current.innerHTML = value;
    }
    setSourceMode(prev => !prev);
  }, [sourceMode, value]);

  const tools = [
    { icon: Bold, command: 'bold', label: 'Bold' },
    { icon: Italic, command: 'italic', label: 'Italic' },
    { icon: Underline, command: 'underline', label: 'Underline' },
    { icon: List, command: 'insertUnorderedList', label: 'Bullet list' },
    { icon: ListOrdered, command: 'insertOrderedList', label: 'Numbered list' },
  ];

  return (
    <div className={cn('rounded-md border border-input bg-background', className)}>
      <div className="flex flex-wrap items-center gap-0.5 border-b border-input p-1">
        {!sourceMode && (
          <>
            <Select onValueChange={handleBlockFormat}>
              <SelectTrigger className="h-7 w-[110px] text-xs border-none shadow-none focus:ring-0">
                <SelectValue placeholder="Format" />
              </SelectTrigger>
              <SelectContent>
                {BLOCK_FORMATS.map(f => (
                  <SelectItem key={f.value} value={f.value} className="text-xs">{f.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select onValueChange={handleFontSize}>
              <SelectTrigger className="h-7 w-[90px] text-xs border-none shadow-none focus:ring-0">
                <SelectValue placeholder="Size" />
              </SelectTrigger>
              <SelectContent>
                {FONT_SIZES.map(s => (
                  <SelectItem key={s.value} value={s.value} className="text-xs">{s.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Separator orientation="vertical" className="mx-0.5 h-5" />
            {tools.map(({ icon: Icon, command, label }) => (
              <Button
                key={command}
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                title={label}
                onMouseDown={e => { e.preventDefault(); exec(command); }}
              >
                <Icon className="h-3.5 w-3.5" />
              </Button>
            ))}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              title="Link"
              onMouseDown={e => { e.preventDefault(); handleLink(); }}
            >
              <Link className="h-3.5 w-3.5" />
            </Button>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  title="Text color"
                >
                  <Palette className="h-3.5 w-3.5" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-56 p-3" align="start">
                <p className="text-xs font-medium text-muted-foreground mb-2">Default colors</p>
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {ALL_COLORS.map(color => (
                    <button
                      key={color}
                      type="button"
                      title={COLOR_LABELS[color] || color}
                      onMouseDown={e => { e.preventDefault(); handleTextColor(color); }}
                      className="h-6 w-6 rounded border border-input transition-transform hover:scale-110"
                      style={{ backgroundColor: color }}
                    />
                  ))}
                  <button
                    type="button"
                    title="Black"
                    onMouseDown={e => { e.preventDefault(); handleTextColor('#000000'); }}
                    className="h-6 w-6 rounded border border-input transition-transform hover:scale-110 bg-black"
                  />
                  <button
                    type="button"
                    title="White"
                    onMouseDown={e => { e.preventDefault(); handleTextColor('#ffffff'); }}
                    className="h-6 w-6 rounded border border-input transition-transform hover:scale-110 bg-white"
                  />
                </div>
                <p className="text-xs font-medium text-muted-foreground mb-1.5">Custom</p>
                <Input
                  type="color"
                  className="h-8 w-full cursor-pointer p-0.5"
                  onChange={e => handleTextColor(e.target.value)}
                />
              </PopoverContent>
            </Popover>
            <Separator orientation="vertical" className="mx-0.5 h-5" />
          </>
        )}
        <Button
          type="button"
          variant={sourceMode ? 'secondary' : 'ghost'}
          size="icon"
          className="h-7 w-7 ml-auto"
          title="Toggle HTML source"
          onClick={toggleSource}
        >
          <Code className="h-3.5 w-3.5" />
        </Button>
      </div>
      {sourceMode ? (
        <Textarea
          value={value}
          onChange={e => onChange(e.target.value)}
          className="min-h-[80px] border-none shadow-none focus-visible:ring-0 rounded-none font-mono text-xs resize-y"
        />
      ) : (
        <div
          ref={editorRef}
          contentEditable
          className="min-h-[80px] px-3 py-2 text-sm focus:outline-none [&_a]:text-foreground [&_a]:underline [&_a]:decoration-gold-deep"
          onInput={handleInput}
        />
      )}
    </div>
  );
}
