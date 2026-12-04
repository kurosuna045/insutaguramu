'use client';

import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  X,
  Upload,
  HardDrive,
  Lock,
  Loader2,
  CheckCircle2,
  Image as ImageIcon,
} from 'lucide-react';
import type {
  FeedPost,
  HStorageAsset,
  PhotoFilter,
  PostCategory,
  UserProfile,
} from '@/lib/types';
import {
  FILTER_PRESETS,
  getFilterCss,
  uploadFileToHStorage,
} from '@/lib/hstorage-client';
import { SmartImage } from './SmartImage';

interface CreatePostModalProps {
  currentUser: UserProfile;
  vaultAssets: HStorageAsset[];
  preselectedAsset: HStorageAsset | null;
  onClose: () => void;
  onPostCreated: (post: FeedPost, uploadedAsset?: HStorageAsset) => void;
}

const POST_CATEGORIES: Exclude<PostCategory, 'すべて'>[] = [
  'ストリート',
  '建築',
  'ライフスタイル',
  '風景',
  'スタジオ',
];

export function CreatePostModal({
  currentUser,
  vaultAssets,
  preselectedAsset,
  onClose,
  onPostCreated,
}: CreatePostModalProps) {
  const [sourceMode, setSourceMode] = useState<'upload' | 'vault'>(
    preselectedAsset ? 'vault' : 'upload',
  );
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string>('');
  const [selectedVaultAsset, setSelectedVaultAsset] = useState<HStorageAsset | null>(
    preselectedAsset,
  );

  const [filter, setFilter] = useState<PhotoFilter>('none');
  const [aspectRatio, setAspectRatio] = useState<'3:4' | '1:1' | '4:3'>('3:4');
  const [caption, setCaption] = useState('');
  const [location, setLocation] = useState('東京 · 日本');
  const [cameraExif, setCameraExif] = useState('35mm f/2.0 · ISO 400');
  const [category, setCategory] =
    useState<Exclude<PostCategory, 'すべて'>>('ストリート');
  const [isEncrypted, setIsEncrypted] = useState(false);
  const [expiresLabel, setExpiresLabel] = useState('無期限');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [stepMessage, setStepMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, isSubmitting]);

  useEffect(() => {
    return () => {
      if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    };
  }, [localPreviewUrl]);

  const handleFileChange = (file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMessage('画像ファイルを選択してください。');
      return;
    }
    setErrorMessage('');
    if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    setSelectedFile(file);
    setLocalPreviewUrl(URL.createObjectURL(file));
    setSourceMode('upload');
  };

  const activePreviewUrl =
    sourceMode === 'upload'
      ? localPreviewUrl
      : selectedVaultAsset?.previewUrl || selectedVaultAsset?.directUrl || '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (sourceMode === 'upload' && !selectedFile) {
      setErrorMessage('投稿する画像を選択してください。');
      return;
    }
    if (sourceMode === 'vault' && !selectedVaultAsset) {
      setErrorMessage('HStorage から使用する画像を選択してください。');
      return;
    }

    setIsSubmitting(true);
    try {
      let asset = selectedVaultAsset;
      let newlyUploaded: HStorageAsset | undefined;

      if (sourceMode === 'upload' && selectedFile) {
        asset = await uploadFileToHStorage(
          selectedFile,
          { isEncrypted, expiresLabel },
          {
            onStep: (step) => {
              if (step === 'presigning')
                setStepMessage('1/3 HStorage Presigned URL を取得中...');
              if (step === 'uploading')
                setStepMessage('2/3 原本データを HStorage へ転送中...');
              if (step === 'finalizing')
                setStepMessage('3/3 タイムラインへ公開中...');
            },
          },
        );
        newlyUploaded = asset;
      }

      if (!asset) {
        throw new Error('画像アセットの解決に失敗しました。');
      }

      const newPost: FeedPost = {
        id: `post_${Date.now()}`,
        authorId: currentUser.id,
        authorHandle: currentUser.handle,
        authorName: currentUser.displayName,
        authorAvatarUrl: currentUser.avatarUrl,
        imageUrl: asset.previewUrl || asset.directUrl,
        aspectRatio,
        filter,
        caption: caption.trim() || '新しい一枚を HStorage 経由で共有しました。',
        location: location.trim() || '東京 · 日本',
        cameraExif: cameraExif.trim(),
        category,
        createdAtLabel: 'たった今',
        likesCount: 0,
        isLiked: false,
        isBookmarked: false,
        comments: [],
        hstorage: {
          assetId: asset.id,
          externalId: asset.externalId,
          directUrl: asset.directUrl,
          shareUrl: asset.shareUrl,
          isEncrypted: asset.isEncrypted,
          sizeBytes: asset.sizeBytes,
        },
      };

      onPostCreated(newPost, newlyUploaded);
      onClose();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : '投稿の作成に失敗しました。',
      );
    } finally {
      setIsSubmitting(false);
      setStepMessage('');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-6"
      onClick={() => !isSubmitting && onClose()}
      role="dialog"
      aria-modal="true"
      aria-label="新規投稿を作成"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.97 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[92vh] bg-white dark:bg-[#111111] border border-neutral-200 dark:border-neutral-800 rounded-2xl overflow-hidden flex flex-col"
      >
        {/* Top Modal Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-200 dark:border-neutral-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <h2 className="text-base font-semibold text-[#141413] dark:text-white">
              新規投稿を作成
            </h2>
            <span className="text-xs text-neutral-500 dark:text-neutral-400">
              · HStorage 自動連携
            </span>
          </div>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-500 hover:text-[#141413] dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
            aria-label="閉じる"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-[1.1fr_1fr]"
        >
          {/* Left: Media Source, Preview & Filters */}
          <div className="p-5 bg-[#F8F8F7] dark:bg-[#171719] border-b md:border-b-0 md:border-r border-neutral-200 dark:border-neutral-800 space-y-4">
            {/* Source Switch Tabs */}
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-neutral-200/70 dark:bg-neutral-800/80">
              <button
                type="button"
                onClick={() => setSourceMode('upload')}
                className={`py-2 px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  sourceMode === 'upload'
                    ? 'bg-white dark:bg-neutral-900 text-[#141413] dark:text-white shadow-sm'
                    : 'text-neutral-600 dark:text-neutral-400'
                }`}
              >
                新規アップロード
              </button>
              <button
                type="button"
                onClick={() => setSourceMode('vault')}
                className={`py-2 px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  sourceMode === 'vault'
                    ? 'bg-white dark:bg-neutral-900 text-[#141413] dark:text-white shadow-sm'
                    : 'text-neutral-600 dark:text-neutral-400'
                }`}
              >
                HStorageから選択
              </button>
            </div>

            {/* Preview Canvas */}
            {activePreviewUrl ? (
              <div className="space-y-3">
                <div className="relative w-full aspect-[4/3] rounded-xl overflow-hidden bg-black border border-neutral-200 dark:border-neutral-800">
                  <SmartImage
                    src={activePreviewUrl}
                    alt="投稿プレビュー"
                    sizes="460px"
                    className="object-contain"
                    style={{ filter: getFilterCss(filter) }}
                  />
                </div>

                {/* Filter Presets */}
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                  {FILTER_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setFilter(preset.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                        filter === preset.id
                          ? 'bg-[#141413] dark:bg-white text-white dark:text-[#141413]'
                          : 'bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-300 border border-neutral-200 dark:border-neutral-700'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                {sourceMode === 'upload' && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="text-xs font-medium text-[#2563EB] hover:underline"
                  >
                    別の画像に変更する
                  </button>
                )}
              </div>
            ) : sourceMode === 'upload' ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="aspect-[4/3] rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#111111] flex flex-col items-center justify-center p-6 text-center cursor-pointer hover:border-[#2563EB] transition-colors"
              >
                <Upload className="w-8 h-8 text-[#2563EB] mb-3" strokeWidth={1.6} />
                <p className="text-sm font-semibold text-[#141413] dark:text-white">
                  写真を選択して HStorage へアップロード
                </p>
                <p className="text-xs text-neutral-500 mt-1">
                  JPEG / PNG / WebP 対応（最大 20MB）
                </p>
              </div>
            ) : null}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => handleFileChange(e.target.files?.[0] || null)}
              className="hidden"
            />

            {/* Vault Picker Grid */}
            {sourceMode === 'vault' && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                  HStorage 保管済みアセット（クリックで選択）
                </p>
                {vaultAssets.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#111111] p-6 text-center space-y-2">
                    <p className="text-xs text-neutral-600 dark:text-neutral-300">
                      まだ HStorage にアップロードされた画像がありません。
                    </p>
                    <button
                      type="button"
                      onClick={() => setSourceMode('upload')}
                      className="text-xs font-semibold text-[#2563EB] hover:underline"
                    >
                      新規アップロードへ切り替える →
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-2 max-h-44 overflow-y-auto pr-1">
                    {vaultAssets.map((asset) => {
                      const selected = selectedVaultAsset?.id === asset.id;
                      return (
                        <button
                          key={asset.id}
                          type="button"
                          onClick={() => setSelectedVaultAsset(asset)}
                          className={`relative aspect-square rounded-lg overflow-hidden border-2 transition-all ${
                            selected
                              ? 'border-[#2563EB]'
                              : 'border-transparent hover:border-neutral-400'
                          }`}
                        >
                          <SmartImage
                            src={asset.previewUrl || asset.directUrl}
                            alt={asset.fileName}
                            sizes="120px"
                            className="object-cover"
                          />
                          {selected && (
                            <div className="absolute top-1 right-1 bg-[#2563EB] text-white rounded-full p-0.5">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right: Metadata & HStorage Options */}
          <div className="p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1.5">
                  キャプション
                </label>
                <textarea
                  rows={4}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="撮影時のエピソードや光の色合いについて..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F8F7] dark:bg-[#19191B] border border-neutral-200 dark:border-neutral-800 text-sm text-[#141413] dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB] resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1.5">
                    撮影場所
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#F8F8F7] dark:bg-[#19191B] border border-neutral-200 dark:border-neutral-800 text-xs text-[#141413] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1.5">
                    カテゴリー
                  </label>
                  <select
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as Exclude<PostCategory, 'すべて'>)
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#F8F8F7] dark:bg-[#19191B] border border-neutral-200 dark:border-neutral-800 text-xs text-[#141413] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  >
                    {POST_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1.5">
                    カメラ / EXIF
                  </label>
                  <input
                    type="text"
                    value={cameraExif}
                    onChange={(e) => setCameraExif(e.target.value)}
                    placeholder="Leica M6 · 35mm"
                    className="w-full px-3 py-2 rounded-lg bg-[#F8F8F7] dark:bg-[#19191B] border border-neutral-200 dark:border-neutral-800 text-xs font-mono-tech text-[#141413] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1.5">
                    フレーム比率
                  </label>
                  <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#F8F8F7] dark:bg-[#19191B] border border-neutral-200 dark:border-neutral-800">
                    {(['3:4', '1:1', '4:3'] as const).map((ratio) => (
                      <button
                        key={ratio}
                        type="button"
                        onClick={() => setAspectRatio(ratio)}
                        className={`py-1 rounded text-[11px] font-mono-tech transition-colors ${
                          aspectRatio === ratio
                            ? 'bg-white dark:bg-neutral-800 text-[#141413] dark:text-white shadow-sm font-semibold'
                            : 'text-neutral-500'
                        }`}
                      >
                        {ratio === '3:4' ? '4:5' : ratio}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* HStorage Storage Policy */}
              {sourceMode === 'upload' && (
                <div className="p-3.5 rounded-xl bg-[#F8F8F7] dark:bg-[#19191B] border border-neutral-200 dark:border-neutral-800 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#141413] dark:text-white">
                    <HardDrive className="w-4 h-4 text-[#2563EB]" />
                    <span>HStorage 保存設定</span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <label className="inline-flex items-center gap-2 text-xs text-neutral-700 dark:text-neutral-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isEncrypted}
                        onChange={(e) => setIsEncrypted(e.target.checked)}
                        className="rounded border-neutral-300 text-[#2563EB] focus:ring-[#2563EB]"
                      />
                      <Lock className="w-3.5 h-3.5 text-neutral-500" />
                      <span>AES 暗号化して保存</span>
                    </label>

                    <select
                      value={expiresLabel}
                      onChange={(e) => setExpiresLabel(e.target.value)}
                      className="px-2.5 py-1 rounded-md bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 text-xs text-[#141413] dark:text-white"
                    >
                      <option value="無期限">無期限</option>
                      <option value="24時間">24時間</option>
                      <option value="7日間">7日間</option>
                    </select>
                  </div>
                </div>
              )}

              {errorMessage && (
                <p className="text-xs font-medium text-[#E11D48]">{errorMessage}</p>
              )}

              {stepMessage && (
                <div className="flex items-center gap-2 text-xs font-medium text-[#2563EB]">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{stepMessage}</span>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-neutral-200 dark:border-neutral-800">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={onClose}
                className="px-4 py-2 rounded-lg text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
              >
                キャンセル
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !activePreviewUrl}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#E11D48] hover:bg-rose-700 text-white text-xs font-semibold transition-colors disabled:opacity-45 whitespace-nowrap"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>HStorage に保存中...</span>
                  </>
                ) : (
                  <>
                    <ImageIcon className="w-4 h-4" />
                    <span>
                      {sourceMode === 'upload'
                        ? 'HStorage に保存して公開'
                        : 'タイムラインに公開'}
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
