import type { HStorageAsset, PhotoFilter } from './types';

export interface FilterPreset {
  id: PhotoFilter;
  label: string;
  cssFilter: string;
}

export const FILTER_PRESETS: FilterPreset[] = [
  { id: 'none', label: 'Original', cssFilter: 'none' },
  {
    id: 'tokyo-mono',
    label: 'Tokyo Mono',
    cssFilter: 'grayscale(100%) contrast(1.18) brightness(0.98)',
  },
  {
    id: 'portra-warm',
    label: 'Portra Warm',
    cssFilter: 'sepia(14%) saturate(1.18) contrast(1.04) brightness(1.02)',
  },
  {
    id: 'cobalt-cool',
    label: 'Cobalt Cool',
    cssFilter: 'saturate(0.92) contrast(1.08) hue-rotate(-6deg) brightness(0.99)',
  },
  {
    id: 'fade-35mm',
    label: 'Fade 35mm',
    cssFilter: 'contrast(0.9) saturate(0.88) brightness(1.06)',
  },
];

export function getFilterCss(filter: PhotoFilter): string {
  return FILTER_PRESETS.find((f) => f.id === filter)?.cssFilter || 'none';
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, i);
  return `${value.toFixed(i >= 2 ? 1 : 0)} ${units[i]}`;
}

export interface UploadProgressCallbacks {
  onStep?: (step: 'presigning' | 'uploading' | 'finalizing') => void;
}

/**
 * Atomic HStorage upload via server-side FormData endpoint:
 * Server executes POST https://api.hstorage.io/upload/v1/presigned + PUT presigned_url
 * and registers the resulting HStorage direct_url / share_url.
 */
export async function uploadFileToHStorage(
  file: File,
  options: { isEncrypted: boolean; expiresLabel: string },
  callbacks?: UploadProgressCallbacks,
): Promise<HStorageAsset> {
  callbacks?.onStep?.('presigning');

  const formData = new FormData();
  formData.append('file', file);
  formData.append('is_encrypt', String(options.isEncrypted));
  formData.append('expires_label', options.expiresLabel);

  callbacks?.onStep?.('uploading');

  const res = await fetch('/api/hstorage/upload', {
    method: 'POST',
    body: formData,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.asset) {
    throw new Error(data.error || 'HStorage へのアップロードに失敗しました。');
  }

  callbacks?.onStep?.('finalizing');
  return data.asset as HStorageAsset;
}
