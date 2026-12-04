'use client';

import { useState, useRef } from 'react';
import {
  HardDrive,
  Upload,
  Lock,
  Link2,
  Check,
  Trash2,
  Download,
  PlusSquare,
  Search,
  ShieldCheck,
  Loader2,
} from 'lucide-react';
import type { HStorageAsset } from '@/lib/types';
import { formatBytes, uploadFileToHStorage } from '@/lib/hstorage-client';
import { SmartImage } from './SmartImage';

interface HStorageVaultViewProps {
  assets: HStorageAsset[];
  usedBytes: number;
  quotaBytes: number;
  mode: 'live' | 'vault';
  isLoading: boolean;
  onAssetUploaded: (asset: HStorageAsset) => void;
  onAssetDeleted: (assetId: string) => void;
  onCreatePostFromAsset: (asset: HStorageAsset) => void;
  onCopyUrl: (url: string, label: string) => void;
}

export function HStorageVaultView({
  assets,
  usedBytes,
  quotaBytes,
  mode,
  isLoading,
  onAssetUploaded,
  onAssetDeleted,
  onCreatePostFromAsset,
  onCopyUrl,
}: HStorageVaultViewProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStep, setUploadStep] = useState<string>('');
  const [uploadError, setUploadError] = useState<string>('');
  const [isEncrypted, setIsEncrypted] = useState(false);
  const [expiresLabel, setExpiresLabel] = useState('無期限');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const usedPercent = Math.max(0.02, Math.min(100, (usedBytes / quotaBytes) * 100));

  const filteredAssets = assets.filter((asset) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      asset.fileName.toLowerCase().includes(q) ||
      asset.sha256.toLowerCase().includes(q)
    );
  });

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadError('');
    setIsUploading(true);
    try {
      for (const file of Array.from(files)) {
        if (!file.type.startsWith('image/')) {
          setUploadError('画像ファイル（JPEG / PNG / WebP）を選択してください。');
          continue;
        }
        const uploaded = await uploadFileToHStorage(
          file,
          { isEncrypted, expiresLabel },
          {
            onStep: (step) => {
              if (step === 'presigning') setUploadStep('Presigned URL を発行中...');
              if (step === 'uploading') setUploadStep(`${file.name} をアップロード中...`);
              if (step === 'finalizing') setUploadStep('保管庫に登録中...');
            },
          },
        );
        onAssetUploaded(uploaded);
      }
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'アップロード中にエラーが発生しました。',
      );
    } finally {
      setIsUploading(false);
      setUploadStep('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDelete = async (asset: HStorageAsset) => {
    if (asset.isSeeded) return;
    try {
      const res = await fetch(`/api/hstorage/files?id=${encodeURIComponent(asset.id)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        onAssetDeleted(asset.id);
      }
    } catch {
      // Ignore network errors cleanly
    }
  };

  const handleCopy = (asset: HStorageAsset, url: string, label: string) => {
    const absoluteUrl = url.startsWith('http')
      ? url
      : `${window.location.origin}${url}`;
    onCopyUrl(absoluteUrl, label);
    setCopiedId(asset.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <section className="space-y-6">
      {/* Header & Quota Summary */}
      <div className="bg-white dark:bg-[#111111] border border-[#E5E5E3] dark:border-[#242426] rounded-2xl p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <HardDrive className="w-5 h-5 text-[#2563EB] dark:text-blue-400" strokeWidth={1.9} />
              <h1 className="font-editorial text-2xl sm:text-3xl font-semibold tracking-tight text-[#141413] dark:text-white">
                HStorage クラウド保管庫
              </h1>
            </div>
            <p className="text-sm text-neutral-500 dark:text-neutral-400">
              {mode === 'live'
                ? 'HStorage（api.hstorage.io）と AES-GCM 認証で接続中 · アップロード画像は実際の HStorage アカウントへ直接保存されます'
                : '現在ローカル保管庫モードで動作中です。実際の HStorage（api.hstorage.io）へアップロードするには、サーバーの Secrets に HSTORAGE_API_KEY / HSTORAGE_SECRET_KEY / HSTORAGE_EMAIL を設定してください。'}
            </p>
          </div>

          <div className="text-left md:text-right shrink-0">
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              使用容量（フリープラン 100 GB 上限）
            </p>
            <p className="font-mono-tech text-lg font-semibold text-[#141413] dark:text-white tabular-nums mt-0.5">
              {formatBytes(usedBytes)}{' '}
              <span className="text-xs font-normal text-neutral-400">
                / 100 GB
              </span>
            </p>
          </div>
        </div>

        {/* Clean Progress Bar */}
        <div className="w-full h-2 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
          <div
            className="h-full bg-[#2563EB] rounded-full transition-all duration-300"
            style={{ width: `${Math.max(1.5, usedPercent)}%` }}
          />
        </div>

        {/* Upload Dropzone & Options */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            handleFiles(e.dataTransfer.files);
          }}
          className={`rounded-xl border border-dashed p-6 transition-colors ${
            isDragging
              ? 'border-[#2563EB] bg-blue-50/60 dark:bg-blue-950/20'
              : 'border-neutral-300 dark:border-neutral-700 bg-[#F8F8F7] dark:bg-[#171719]'
          }`}
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 flex items-center justify-center shrink-0">
                {isUploading ? (
                  <Loader2 className="w-5 h-5 text-[#2563EB] animate-spin" />
                ) : (
                  <Upload className="w-5 h-5 text-[#2563EB]" strokeWidth={1.8} />
                )}
              </div>
              <div>
                <p className="text-sm font-semibold text-[#141413] dark:text-white">
                  {isUploading
                    ? uploadStep
                    : '画像をドラッグ＆ドロップして HStorage へアップロード'}
                </p>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                  Presigned URL 取得後にバイナリ転送し、直リンクと共有URLを即時生成します（最大 20MB）
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-neutral-700 dark:text-neutral-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isEncrypted}
                  onChange={(e) => setIsEncrypted(e.target.checked)}
                  className="rounded border-neutral-300 text-[#2563EB] focus:ring-[#2563EB]"
                />
                <Lock className="w-3.5 h-3.5 text-neutral-500" />
                <span>暗号化保存</span>
              </label>

              <select
                value={expiresLabel}
                onChange={(e) => setExpiresLabel(e.target.value)}
                aria-label="共有有効期限"
                className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 text-xs text-[#141413] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              >
                <option value="無期限">無期限</option>
                <option value="24時間">24時間</option>
                <option value="7日間">7日間</option>
                <option value="30日間">30日間</option>
              </select>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => handleFiles(e.target.files)}
                className="hidden"
              />
              <button
                type="button"
                disabled={isUploading}
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                ファイルを選択
              </button>
            </div>
          </div>

          {uploadError && (
            <p className="mt-3 text-xs font-medium text-[#E11D48]">{uploadError}</p>
          )}
        </div>
      </div>

      {/* Vault Search & Asset List */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-[#141413] dark:text-white">
            保管ファイル一覧（{filteredAssets.length}件）
          </h2>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ファイル名・ハッシュ検索..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-white dark:bg-[#111111] border border-[#E5E5E3] dark:border-[#242426] text-xs text-[#141413] dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-28 rounded-2xl bg-white dark:bg-[#111111] border border-[#E5E5E3] dark:border-[#242426] animate-pulse"
              />
            ))}
          </div>
        ) : filteredAssets.length === 0 ? (
          <div className="bg-white dark:bg-[#111111] border border-[#E5E5E3] dark:border-[#242426] rounded-2xl p-10 text-center space-y-2">
            <p className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
              {assets.length === 0
                ? 'まだ HStorage にアップロードされた画像はありません'
                : '一致する HStorage ファイルはありません'}
            </p>
            {assets.length === 0 && (
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                上のアップロードエリアから画像を選択すると、ここにあなたのアップロード画像のみが保存・表示されます。
              </p>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredAssets.map((asset) => (
              <div
                key={asset.id}
                className="bg-white dark:bg-[#111111] border border-[#E5E5E3] dark:border-[#242426] rounded-2xl p-4 flex gap-4 items-start"
              >
                <div className="relative w-20 h-20 rounded-xl overflow-hidden bg-neutral-100 dark:bg-neutral-900 shrink-0 border border-black/5 dark:border-white/10">
                  <SmartImage
                    src={asset.previewUrl || asset.directUrl}
                    alt={asset.fileName}
                    sizes="80px"
                    className="object-cover"
                  />
                </div>

                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-[#141413] dark:text-white truncate">
                      {asset.fileName}
                    </p>
                    {!asset.isSeeded && (
                      <button
                        type="button"
                        onClick={() => handleDelete(asset)}
                        className="p-1 text-neutral-400 hover:text-[#E11D48] transition-colors shrink-0"
                        aria-label={`${asset.fileName} を削除`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {/* Unboxed Metadata */}
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                    <span className="font-mono-tech tabular-nums">
                      {formatBytes(asset.sizeBytes)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{asset.expiresLabel}</span>
                    {asset.externalId && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tech">ID: {asset.externalId}</span>
                      </>
                    )}
                    {asset.isEncrypted && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          AES暗号化
                        </span>
                      </>
                    )}
                  </div>

                  <p className="font-mono-tech text-[11px] text-neutral-400 truncate">
                    {asset.directUrl}
                  </p>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2 pt-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(asset, asset.directUrl, '直リンク URL をコピーしました')
                      }
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#F8F8F7] dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-xs font-medium text-[#141413] dark:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap"
                    >
                      {copiedId === asset.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Link2 className="w-3.5 h-3.5 text-[#2563EB]" />
                      )}
                      <span>{copiedId === asset.id ? 'コピー済み' : '直リンク'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onCreatePostFromAsset(asset)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#141413] dark:bg-white text-white dark:text-[#141413] text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap"
                    >
                      <PlusSquare className="w-3.5 h-3.5" />
                      <span>投稿に使う</span>
                    </button>

                    <a
                      href={
                        asset.externalId
                          ? `/api/hstorage/download?external_id=${encodeURIComponent(asset.externalId)}&download=1`
                          : asset.shareUrl
                      }
                      download={asset.fileName}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>署名付き保存</span>
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
