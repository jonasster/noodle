import { useRef } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { AssetRecord } from '@/lib/assets';

interface AssetPickerProps {
  label: string;
  urlValue: string;
  assetId?: string;
  assets: AssetRecord[];
  placeholder?: string;
  onUrlChange: (value: string) => void;
  onAssetSelect: (assetId: string | undefined) => void;
  onUploadAsset: (file: File) => Promise<AssetRecord | null>;
  onDeleteAsset?: (assetId: string) => Promise<void> | void;
}

export function AssetPicker({
  label,
  urlValue,
  assetId,
  assets,
  placeholder = 'https://...',
  onUrlChange,
  onAssetSelect,
  onUploadAsset,
  onDeleteAsset,
}: AssetPickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const selectedAsset = assets.find((asset) => asset.id === assetId);

  return (
    <div className="space-y-3 rounded-lg border border-border/70 p-3">
      <div className="flex items-center justify-between gap-3">
        <Label className="text-xs font-semibold">{label}</Label>
        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={async (event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              const asset = await onUploadAsset(file);
              if (asset) {
                onAssetSelect(asset.id);
                onUrlChange(asset.dataUrl);
              }
              event.target.value = '';
            }}
          />
          <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={() => inputRef.current?.click()}>
            <ImagePlus className="h-3.5 w-3.5" />
            Upload
          </Button>
          {selectedAsset && onDeleteAsset && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-destructive"
              onClick={() => onDeleteAsset(selectedAsset.id)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <Label className="text-[13px] font-medium text-foreground">Uploaded asset</Label>
        <Select
          value={assetId ?? 'external'}
          onValueChange={(value) => {
            if (value === 'external') {
              onAssetSelect(undefined);
              return;
            }
            const asset = assets.find((item) => item.id === value);
            onAssetSelect(asset?.id);
            if (asset) onUrlChange(asset.dataUrl);
          }}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select an uploaded image" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="external">Use external URL</SelectItem>
            {assets.map((asset) => (
              <SelectItem key={asset.id} value={asset.id}>{asset.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label className="text-[13px] font-medium text-foreground">External URL or resolved asset</Label>
        <Input
          value={urlValue}
          onChange={(event) => {
            onAssetSelect(undefined);
            onUrlChange(event.target.value);
          }}
          placeholder={placeholder}
        />
      </div>
    </div>
  );
}
