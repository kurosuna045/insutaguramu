'use client';

import { useState } from 'react';
import {
  Grid3X3,
  Bookmark,
  HardDrive,
  Edit3,
  Check,
  X,
  Link2,
  Heart,
} from 'lucide-react';
import type { FeedPost, HStorageAsset, UserProfile } from '@/lib/types';
import { formatBytes, getFilterCss } from '@/lib/hstorage-client';
import { SmartImage } from './SmartImage';

interface ProfileViewProps {
  user: UserProfile;
  posts: FeedPost[];
  assets: HStorageAsset[];
  usedBytes: number;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onOpenDetail: (post: FeedPost) => void;
  onCopyUrl: (url: string, label: string) => void;
  onOpenVault: () => void;
}

export function ProfileView({
  user,
  posts,
  assets,
  usedBytes,
  onUpdateProfile,
  onOpenDetail,
  onCopyUrl,
  onOpenVault,
}: ProfileViewProps) {
  const [activeTab, setActiveTab] = useState<'posts' | 'saved' | 'storage'>('posts');
  const [isEditing, setIsEditing] = useState(false);
  const [draftName, setDraftName] = useState(user.displayName);
  const [draftBio, setDraftBio] = useState(user.bio);
  const [draftLocation, setDraftLocation] = useState(user.location);

  const myPosts = posts.filter((p) => p.authorHandle === user.handle);
  const savedPosts = posts.filter((p) => p.isBookmarked);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      displayName: draftName.trim() || user.displayName,
      bio: draftBio.trim(),
      location: draftLocation.trim() || user.location,
    });
    setIsEditing(false);
  };

  const displayedGridPosts = activeTab === 'posts' ? myPosts : savedPosts;

  return (
    <section className="space-y-6">
      {/* Editorial Profile Header */}
      <div className="bg-white dark:bg-[#111111] border border-[#E5E5E3] dark:border-[#242426] rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
          <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden border border-black/10 dark:border-white/15 shrink-0">
            <SmartImage
              src={user.avatarUrl}
              alt={user.displayName}
              sizes="112px"
              className="object-cover"
            />
          </div>

          <div className="flex-1 min-w-0 space-y-3 w-full">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-editorial text-2xl sm:text-3xl font-semibold tracking-tight text-[#141413] dark:text-white">
                  {user.displayName}
                </h1>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  @{user.handle} · {user.location}
                </p>
              </div>

              {!isEditing && (
                <button
                  type="button"
                  onClick={() => {
                    setDraftName(user.displayName);
                    setDraftBio(user.bio);
                    setDraftLocation(user.location);
                    setIsEditing(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F8F8F7] dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-xs font-medium text-[#141413] dark:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>プロフィール編集</span>
                </button>
              )}
            </div>

            {isEditing ? (
              <form onSubmit={handleSaveProfile} className="space-y-3 pt-1">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    placeholder="表示名"
                    className="px-3 py-2 rounded-lg bg-[#F8F8F7] dark:bg-[#19191B] border border-neutral-200 dark:border-neutral-800 text-sm text-[#141413] dark:text-white"
                  />
                  <input
                    type="text"
                    value={draftLocation}
                    onChange={(e) => setDraftLocation(e.target.value)}
                    placeholder="活動拠点"
                    className="px-3 py-2 rounded-lg bg-[#F8F8F7] dark:bg-[#19191B] border border-neutral-200 dark:border-neutral-800 text-sm text-[#141413] dark:text-white"
                  />
                </div>
                <textarea
                  rows={2}
                  value={draftBio}
                  onChange={(e) => setDraftBio(e.target.value)}
                  placeholder="自己紹介"
                  className="w-full px-3 py-2 rounded-lg bg-[#F8F8F7] dark:bg-[#19191B] border border-neutral-200 dark:border-neutral-800 text-sm text-[#141413] dark:text-white resize-none"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#141413] dark:bg-white text-white dark:text-[#141413] text-xs font-semibold"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>保存</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-neutral-500 hover:text-[#141413] dark:hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>キャンセル</span>
                  </button>
                </div>
              </form>
            ) : (
              <p className="text-sm leading-relaxed text-neutral-700 dark:text-neutral-300 max-w-2xl">
                {user.bio}
              </p>
            )}

            {/* Quantitative Stats Strip (Tabular Numerals) */}
            <div className="flex flex-wrap items-center gap-6 pt-2 text-sm">
              <div>
                <span className="font-mono-tech font-semibold text-[#141413] dark:text-white tabular-nums">
                  {myPosts.length}
                </span>{' '}
                <span className="text-xs text-neutral-500">投稿</span>
              </div>
              <div>
                <span className="font-mono-tech font-semibold text-[#141413] dark:text-white tabular-nums">
                  {user.followersCount.toLocaleString('ja-JP')}
                </span>{' '}
                <span className="text-xs text-neutral-500">フォロワー</span>
              </div>
              <div>
                <span className="font-mono-tech font-semibold text-[#141413] dark:text-white tabular-nums">
                  {user.followingCount.toLocaleString('ja-JP')}
                </span>{' '}
                <span className="text-xs text-neutral-500">フォロー中</span>
              </div>
              <div>
                <span className="font-mono-tech font-semibold text-[#2563EB] dark:text-blue-400 tabular-nums">
                  {formatBytes(usedBytes)}
                </span>{' '}
                <span className="text-xs text-neutral-500">HStorage 利用</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Segmented Tabs */}
      <div className="flex items-center gap-1 border-b border-[#E5E5E3] dark:border-[#242426]">
        <button
          type="button"
          onClick={() => setActiveTab('posts')}
          className={`inline-flex items-center gap-2 px-4 py-3 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'posts'
              ? 'border-[#141413] dark:border-white text-[#141413] dark:text-white'
              : 'border-transparent text-neutral-500 hover:text-[#141413] dark:hover:text-white'
          }`}
        >
          <Grid3X3 className="w-4 h-4" />
          <span>投稿（{myPosts.length}）</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('saved')}
          className={`inline-flex items-center gap-2 px-4 py-3 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'saved'
              ? 'border-[#141413] dark:border-white text-[#141413] dark:text-white'
              : 'border-transparent text-neutral-500 hover:text-[#141413] dark:hover:text-white'
          }`}
        >
          <Bookmark className="w-4 h-4" />
          <span>保存済み（{savedPosts.length}）</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('storage')}
          className={`inline-flex items-center gap-2 px-4 py-3 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'storage'
              ? 'border-[#2563EB] text-[#2563EB] dark:text-blue-400'
              : 'border-transparent text-neutral-500 hover:text-[#141413] dark:hover:text-white'
          }`}
        >
          <HardDrive className="w-4 h-4" />
          <span>HStorage 直リンク（{assets.length}）</span>
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === 'storage' ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              あなたの HStorage アセットから直リンクをすぐにコピーできます
            </p>
            <button
              type="button"
              onClick={onOpenVault}
              className="text-xs font-semibold text-[#2563EB] hover:underline"
            >
              保管庫のすべてを管理 →
            </button>
          </div>
          {assets.length === 0 ? (
            <div className="bg-white dark:bg-[#111111] border border-[#E5E5E3] dark:border-[#242426] rounded-2xl p-10 text-center text-sm text-neutral-500">
              まだ HStorage にアップロードされた画像はありません。
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {assets.map((asset) => (
                <div
                  key={asset.id}
                  className="bg-white dark:bg-[#111111] border border-[#E5E5E3] dark:border-[#242426] rounded-xl p-3 flex items-center gap-3"
                >
                  <div className="relative w-14 h-14 rounded-lg overflow-hidden shrink-0">
                    <SmartImage
                      src={asset.previewUrl || asset.directUrl}
                      alt={asset.fileName}
                      sizes="56px"
                      className="object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-[#141413] dark:text-white truncate">
                      {asset.fileName}
                    </p>
                    <p className="text-[11px] font-mono-tech text-neutral-500 tabular-nums mt-0.5">
                      {formatBytes(asset.sizeBytes)} · {asset.expiresLabel}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onCopyUrl(asset.directUrl, '直リンクをコピーしました')
                    }
                    className="p-2 rounded-lg text-[#2563EB] hover:bg-blue-50 dark:hover:bg-blue-950/30 transition-colors shrink-0"
                    aria-label="直リンクをコピー"
                  >
                    <Link2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : displayedGridPosts.length === 0 ? (
        <div className="bg-white dark:bg-[#111111] border border-[#E5E5E3] dark:border-[#242426] rounded-2xl p-12 text-center text-sm text-neutral-500">
          {activeTab === 'posts'
            ? 'まだ投稿がありません。左メニューの「新規投稿」から最初の写真を共有しましょう。'
            : 'ブックマークした投稿がここに表示されます。'}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
          {displayedGridPosts.map((post) => (
            <button
              key={post.id}
              type="button"
              onClick={() => onOpenDetail(post)}
              className="group relative aspect-square rounded-xl overflow-hidden bg-neutral-100 dark:bg-neutral-900 border border-[#E5E5E3] dark:border-[#242426]"
            >
              <SmartImage
                src={post.imageUrl}
                alt={post.caption.slice(0, 40)}
                sizes="(max-width: 768px) 50vw, 300px"
                className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                style={{ filter: getFilterCss(post.filter) }}
              />
              <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 text-white text-xs font-mono-tech tabular-nums">
                <Heart className="w-4 h-4 fill-white" />
                <span>{post.likesCount}</span>
              </div>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
