'use client';

import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Home,
  Compass,
  ImagePlus,
  HardDrive,
  User,
  Sun,
  Moon,
  Link2,
  Check,
  ArrowUpRight,
} from 'lucide-react';
import type {
  FeedPost,
  HStorageAsset,
  NavTab,
  StoryItem,
  UserProfile,
} from '@/lib/types';
import {
  CURRENT_USER,
  INITIAL_POSTS,
  INITIAL_STORIES,
  SUGGESTED_CREATORS,
} from '@/lib/initial-data';
import { formatBytes } from '@/lib/hstorage-client';
import { SmartImage } from './SmartImage';
import { PostCard } from './PostCard';
import { PostDetailModal } from './PostDetailModal';
import { StoryViewer } from './StoryViewer';
import { ExploreView } from './ExploreView';
import { HStorageVaultView } from './HStorageVaultView';
import { CreatePostModal } from './CreatePostModal';
import { ProfileView } from './ProfileView';

const STORAGE_POSTS_KEY = 'koma_posts_v1';
const STORAGE_USER_KEY = 'koma_user_v1';
const STORAGE_THEME_KEY = 'koma_theme_v1';
const STORAGE_VAULT_KEY = 'koma_vault_assets_v1';

export function KomaApp() {
  const [activeTab, setActiveTab] = useState<NavTab>('feed');
  const [isDark, setIsDark] = useState(false);
  const [posts, setPosts] = useState<FeedPost[]>(INITIAL_POSTS);
  const [stories, setStories] = useState<StoryItem[]>(INITIAL_STORIES);
  const [currentUser, setCurrentUser] = useState<UserProfile>(CURRENT_USER);
  const [creators, setCreators] = useState<UserProfile[]>(SUGGESTED_CREATORS);

  // HStorage State
  const [vaultAssets, setVaultAssets] = useState<HStorageAsset[]>([]);
  const [vaultUsedBytes, setVaultUsedBytes] = useState(0);
  const [vaultQuotaBytes, setVaultQuotaBytes] = useState(100 * 1024 * 1024 * 1024);
  const [hstorageMode, setHstorageMode] = useState<'live' | 'vault'>('vault');
  const [isLoadingVault, setIsLoadingVault] = useState(true);

  // Modals & Toast
  const [detailPostId, setDetailPostId] = useState<string | null>(null);
  const [storyViewerIndex, setStoryViewerIndex] = useState<number | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [preselectedAsset, setPreselectedAsset] = useState<HStorageAsset | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 2400);
  }, []);

  // Load persisted client state & theme
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const savedTheme = localStorage.getItem(STORAGE_THEME_KEY);
        if (savedTheme === 'dark') {
          document.documentElement.classList.add('dark');
          setIsDark(true);
        }

        const savedPosts = localStorage.getItem(STORAGE_POSTS_KEY);
        if (savedPosts) {
          const parsed = JSON.parse(savedPosts);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setPosts(parsed);
          }
        }

        const savedUser = localStorage.getItem(STORAGE_USER_KEY);
        if (savedUser) {
          const parsedUser = JSON.parse(savedUser);
          if (parsedUser?.handle) setCurrentUser(parsedUser);
        }
      } catch {
        // Ignore storage errors
      }
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  // Persist posts & user updates
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_POSTS_KEY, JSON.stringify(posts));
    } catch {
      // Ignore quota errors
    }
  }, [posts, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(currentUser));
    } catch {
      // Ignore quota errors
    }
  }, [currentUser, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_VAULT_KEY, JSON.stringify(vaultAssets));
    } catch {
      // Ignore quota errors
    }
  }, [vaultAssets, hydrated]);

  useEffect(() => {
    let active = true;
    fetch('/api/hstorage/files')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        const serverAssets: HStorageAsset[] = Array.isArray(data.assets)
          ? data.assets
          : [];
        let localAssets: HStorageAsset[] = [];
        try {
          const raw = localStorage.getItem(STORAGE_VAULT_KEY);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
              localAssets = parsed
                .filter(
                  (a: HStorageAsset) =>
                    Boolean(a?.externalId) ||
                    Boolean(a?.directUrl && a.directUrl.startsWith('https://')),
                )
                .map((a: HStorageAsset) => ({
                  ...a,
                  previewUrl:
                    a.previewUrl ||
                    (a.externalId
                      ? `/api/hstorage/download?external_id=${encodeURIComponent(a.externalId)}`
                      : a.directUrl),
                }));
            }
          }
        } catch {
          // Ignore
        }

        const mergedMap = new Map<string, HStorageAsset>();
        for (const item of serverAssets) mergedMap.set(item.id, item);
        for (const item of localAssets) {
          if (!mergedMap.has(item.id)) mergedMap.set(item.id, item);
        }
        const merged = Array.from(mergedMap.values());
        const totalBytes = merged.reduce((sum, item) => sum + (item.sizeBytes || 0), 0);

        setVaultAssets(merged);
        setVaultUsedBytes(totalBytes);
        setVaultQuotaBytes(data.quotaBytes || 100 * 1024 * 1024 * 1024);
        setHstorageMode(data.mode || 'vault');
      })
      .catch(() => {})
      .finally(() => {
        if (active) setIsLoadingVault(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    if (next) {
      document.documentElement.classList.add('dark');
      localStorage.setItem(STORAGE_THEME_KEY, 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem(STORAGE_THEME_KEY, 'light');
    }
  };

  const handleToggleLike = (postId: string) => {
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              isLiked: !p.isLiked,
              likesCount: p.isLiked ? Math.max(0, p.likesCount - 1) : p.likesCount + 1,
            }
          : p,
      ),
    );
  };

  const handleToggleBookmark = (postId: string) => {
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId ? { ...p, isBookmarked: !p.isBookmarked } : p,
      ),
    );
  };

  const handleAddComment = (postId: string, text: string) => {
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              comments: [
                ...p.comments,
                {
                  id: `c_${Date.now()}`,
                  authorHandle: currentUser.handle,
                  authorAvatarUrl: currentUser.avatarUrl,
                  text,
                  createdAtLabel: 'たった今',
                },
              ],
            }
          : p,
      ),
    );
  };

  const handleCopyUrl = (url: string, label: string) => {
    const absoluteUrl = url.startsWith('http')
      ? url
      : `${window.location.origin}${url}`;
    navigator.clipboard?.writeText(absoluteUrl).catch(() => {});
    showToast(label);
  };

  const handleCopyPostDirectLink = (post: FeedPost) => {
    if (!post.hstorage?.directUrl) return;
    handleCopyUrl(post.hstorage.directUrl, 'HStorage 直リンクをコピーしました');
  };

  const handleMarkStoryViewed = useCallback((storyId: string) => {
    setStories((prev) =>
      prev.map((s) => (s.id === storyId && !s.viewed ? { ...s, viewed: true } : s)),
    );
  }, []);

  const handleToggleFollowCreator = (creatorId: string) => {
    setCreators((prev) =>
      prev.map((c) => {
        if (c.id !== creatorId) return c;
        const nextFollow = !c.isFollowing;
        setCurrentUser((u) => ({
          ...u,
          followingCount: nextFollow ? u.followingCount + 1 : Math.max(0, u.followingCount - 1),
        }));
        return {
          ...c,
          isFollowing: nextFollow,
          followersCount: nextFollow ? c.followersCount + 1 : c.followersCount - 1,
        };
      }),
    );
  };

  const handlePostCreated = (post: FeedPost, uploadedAsset?: HStorageAsset) => {
    setPosts((prev) => [post, ...prev]);
    if (uploadedAsset) {
      setVaultAssets((prev) => [uploadedAsset, ...prev]);
      setVaultUsedBytes((prev) => prev + uploadedAsset.sizeBytes);
    }
    setActiveTab('feed');
    showToast('HStorage へ保存し、タイムラインに公開しました');
  };

  const handleAssetUploaded = (asset: HStorageAsset) => {
    setVaultAssets((prev) => [asset, ...prev]);
    setVaultUsedBytes((prev) => prev + asset.sizeBytes);
    showToast(`${asset.fileName} を HStorage に保存しました`);
  };

  const handleAssetDeleted = (assetId: string) => {
    const target = vaultAssets.find((a) => a.id === assetId);
    setVaultAssets((prev) => prev.filter((a) => a.id !== assetId));
    if (target) {
      setVaultUsedBytes((prev) => Math.max(0, prev - target.sizeBytes));
    }
    showToast('ファイルを HStorage から削除しました');
  };

  const activeDetailPost = posts.find((p) => p.id === detailPostId) || null;

  const navItems: { id: NavTab; label: string; icon: typeof Home }[] = [
    { id: 'feed', label: 'ホーム', icon: Home },
    { id: 'explore', label: '探索', icon: Compass },
    { id: 'hstorage', label: 'HStorage', icon: HardDrive },
    { id: 'profile', label: 'プロフィール', icon: User },
  ];

  const openComposer = () => {
    setPreselectedAsset(null);
    setIsCreateOpen(true);
  };

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white dark:border-neutral-800 dark:bg-[#17191e]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-x-4 px-4 sm:px-7">
          <button type="button" onClick={() => setActiveTab('feed')} className="flex h-16 items-center gap-2.5 text-2xl font-extrabold tracking-tight text-blue-700 dark:text-blue-300">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-blue-700 text-lg text-white" aria-hidden="true">O</span>
            Our Photo
          </button>

          <nav className="order-last flex w-full items-stretch gap-1 sm:order-none sm:h-16 sm:w-auto sm:gap-3" aria-label="メインナビゲーション">
            {navItems.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                aria-current={activeTab === id ? 'page' : undefined}
                className={`flex flex-1 flex-col items-center justify-center gap-1 border-b-2 px-1 py-2 text-[10px] font-semibold whitespace-nowrap transition-colors sm:min-w-[72px] sm:px-3 sm:text-xs ${
                  activeTab === id
                    ? 'border-blue-600 text-blue-700 dark:border-blue-400 dark:text-blue-300'
                    : 'border-transparent text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-neutral-800'
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                {label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button type="button" onClick={toggleTheme} aria-label="テーマ切り替え" className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-neutral-800 dark:text-slate-200">
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button type="button" onClick={openComposer} className="rounded-lg bg-blue-700 px-3 py-2 text-xs font-bold text-white hover:bg-blue-800 sm:px-4 sm:text-sm">
              新規投稿
            </button>
          </div>
        </div>
      </header>

      <main className="min-w-0 px-3 py-5 sm:px-7 sm:py-8">
        {activeTab === 'feed' && (
          <div className="mx-auto grid max-w-[660px] grid-cols-1 items-start gap-6 lg:max-w-[1000px] lg:grid-cols-[minmax(0,660px)_minmax(240px,300px)]">
            {/* Center Feed Column */}
            <div className="space-y-6">
              <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-[#17191e]" aria-label="投稿を作成">
                <div className="flex items-center gap-3">
                  <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full">
                    <SmartImage src={currentUser.avatarUrl} alt="" sizes="40px" className="object-cover" />
                  </div>
                  <button type="button" onClick={openComposer} className="flex flex-1 items-center gap-3 rounded-full bg-slate-100 px-4 py-3 text-left text-sm font-medium text-slate-700 hover:bg-slate-200 dark:bg-neutral-800 dark:text-slate-200">
                    <ImagePlus className="h-5 w-5 shrink-0 text-blue-700 dark:text-blue-300" aria-hidden="true" />
                    写真を投稿しよう
                  </button>
                </div>
              </section>

              <section aria-labelledby="stories-title">
                <h2 id="stories-title" className="mb-2 text-sm font-bold">ストーリーズ</h2>
                <div className="flex snap-x gap-2 overflow-x-auto px-0.5 py-1 no-scrollbar sm:gap-3">
                  {stories.map((story, idx) => (
                    <button
                      key={story.id}
                      type="button"
                      onClick={() => setStoryViewerIndex(idx)}
                      className="group relative isolate h-32 w-[92px] shrink-0 snap-start overflow-hidden rounded-xl bg-slate-800 text-left text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:h-40 sm:w-[108px]"
                    >
                      <SmartImage src={story.imageUrl} alt="" sizes="108px" className="object-cover transition-transform group-hover:scale-105" />
                      <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/25" />
                      <span className={`absolute left-2 top-2 h-8 w-8 overflow-hidden rounded-full border-2 ${story.viewed ? 'border-white/65' : 'border-blue-400'}`}>
                        <SmartImage src={story.authorAvatarUrl} alt="" sizes="32px" className="object-cover" />
                      </span>
                      <span className="absolute inset-x-2 bottom-2 truncate text-xs font-bold">{story.authorName}</span>
                    </button>
                  ))}
                </div>
              </section>

              {/* Photo Feed Posts */}
              <div className="space-y-6">
                {posts.map((post, idx) => (
                  <motion.div
                    key={post.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.22, delay: Math.min(idx * 0.04, 0.2) }}
                  >
                    <PostCard
                      post={post}
                      priority={idx === 0}
                      onToggleLike={handleToggleLike}
                      onToggleBookmark={handleToggleBookmark}
                      onAddComment={handleAddComment}
                      onOpenDetail={(p) => setDetailPostId(p.id)}
                      onCopyDirectLink={handleCopyPostDirectLink}
                    />
                  </motion.div>
                ))}
              </div>
            </div>

            {/* Right Sidebar (Desktop XL) */}
            <aside className="hidden lg:block sticky top-24 space-y-6">
              {/* Current User Switch / Profile Summary */}
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setActiveTab('profile')}
                  className="flex items-center gap-3 min-w-0 text-left group"
                >
                  <div className="relative w-11 h-11 rounded-full overflow-hidden border border-black/10 dark:border-white/15 shrink-0">
                    <SmartImage
                      src={currentUser.avatarUrl}
                      alt={currentUser.displayName}
                      sizes="44px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#141413] dark:text-white truncate group-hover:underline">
                      {currentUser.handle}
                    </p>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                      {currentUser.displayName}
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('profile')}
                  className="text-xs font-semibold text-[#2563EB] hover:underline shrink-0"
                >
                  表示
                </button>
              </div>

              {/* HStorage Integration Card */}
              <div className="bg-white dark:bg-[#111111] border border-[#E5E5E3] dark:border-[#242426] rounded-2xl p-4 space-y-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <HardDrive className="w-4 h-4 text-[#2563EB]" />
                    <h2 className="text-xs font-semibold text-[#141413] dark:text-white">
                      HStorage 連携ストレージ
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('hstorage')}
                    className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[#2563EB] hover:underline"
                  >
                    <span>開く</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </button>
                </div>

                <div>
                  <div className="flex items-baseline justify-between text-xs mb-1.5">
                    <span className="text-neutral-500 dark:text-neutral-400">
                      保管アセット {vaultAssets.length}件
                    </span>
                    <span className="font-mono-tech tabular-nums text-[#141413] dark:text-white font-medium">
                      {formatBytes(vaultUsedBytes)} / 100 GB
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
                    <div
                      className="h-full bg-[#2563EB] rounded-full"
                      style={{
                        width: `${Math.max(
                          2,
                          Math.min(100, (vaultUsedBytes / vaultQuotaBytes) * 100),
                        )}%`,
                      }}
                    />
                  </div>
                </div>

                {/* Recent HStorage Quick Links */}
                <div className="space-y-2 pt-1">
                  {vaultAssets.length === 0 ? (
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">
                      アップロードした画像のみここに表示されます
                    </p>
                  ) : (
                    vaultAssets.slice(0, 3).map((asset) => (
                      <div
                        key={asset.id}
                        className="flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="truncate text-neutral-600 dark:text-neutral-300">
                          {asset.fileName}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyUrl(asset.directUrl, '直リンクをコピーしました')
                          }
                          className="p-1.5 rounded-md text-[#2563EB] hover:bg-blue-50 dark:hover:bg-blue-950/30 transition-colors shrink-0"
                          title="直リンクをコピー"
                          aria-label={`${asset.fileName} の直リンクをコピー`}
                        >
                          <Link2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Suggested Creators */}
              <div className="space-y-3">
                <h2 className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                  おすすめのフォトグラファー
                </h2>
                <div className="space-y-3">
                  {creators.map((creator) => (
                    <div
                      key={creator.id}
                      className="flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="relative w-9 h-9 rounded-full overflow-hidden shrink-0 border border-black/10 dark:border-white/10">
                          <SmartImage
                            src={creator.avatarUrl}
                            alt={creator.displayName}
                            sizes="36px"
                            className="object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#141413] dark:text-white truncate">
                            {creator.handle}
                          </p>
                          <p className="text-[11px] text-neutral-500 truncate">
                            {creator.location}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleFollowCreator(creator.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                          creator.isFollowing
                            ? 'bg-neutral-200/80 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200'
                            : 'text-[#2563EB] hover:bg-blue-50 dark:hover:bg-blue-950/30'
                        }`}
                      >
                        {creator.isFollowing ? 'フォロー中' : 'フォロー'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </aside>
          </div>
        )}

        {activeTab === 'explore' && (
          <div className="max-w-5xl mx-auto">
            <ExploreView
              posts={posts}
              onOpenDetail={(p) => setDetailPostId(p.id)}
            />
          </div>
        )}

        {activeTab === 'hstorage' && (
          <div className="max-w-5xl mx-auto">
            <HStorageVaultView
              assets={vaultAssets}
              usedBytes={vaultUsedBytes}
              quotaBytes={vaultQuotaBytes}
              mode={hstorageMode}
              isLoading={isLoadingVault}
              onAssetUploaded={handleAssetUploaded}
              onAssetDeleted={handleAssetDeleted}
              onCreatePostFromAsset={(asset) => {
                setPreselectedAsset(asset);
                setIsCreateOpen(true);
              }}
              onCopyUrl={handleCopyUrl}
            />
          </div>
        )}

        {activeTab === 'profile' && (
          <div className="max-w-4xl mx-auto">
            <ProfileView
              user={currentUser}
              posts={posts}
              assets={vaultAssets}
              usedBytes={vaultUsedBytes}
              onUpdateProfile={(patch) =>
                setCurrentUser((prev) => ({ ...prev, ...patch }))
              }
              onOpenDetail={(p) => setDetailPostId(p.id)}
              onCopyUrl={handleCopyUrl}
              onOpenVault={() => setActiveTab('hstorage')}
            />
          </div>
        )}
      </main>

      {/* Modals */}
      <AnimatePresence>
        {activeDetailPost && (
          <PostDetailModal
            post={activeDetailPost}
            onClose={() => setDetailPostId(null)}
            onToggleLike={handleToggleLike}
            onToggleBookmark={handleToggleBookmark}
            onAddComment={handleAddComment}
            onCopyDirectLink={handleCopyPostDirectLink}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {storyViewerIndex !== null && (
          <StoryViewer
            stories={stories}
            initialIndex={storyViewerIndex}
            onClose={() => setStoryViewerIndex(null)}
            onMarkViewed={handleMarkStoryViewed}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isCreateOpen && (
          <CreatePostModal
            currentUser={currentUser}
            vaultAssets={vaultAssets}
            preselectedAsset={preselectedAsset}
            onClose={() => {
              setIsCreateOpen(false);
              setPreselectedAsset(null);
            }}
            onPostCreated={handlePostCreated}
          />
        )}
      </AnimatePresence>

      {/* Action Toast */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#141413] dark:bg-white text-white dark:text-[#141413] text-xs font-medium shadow-lg"
            role="status"
            aria-live="polite"
          >
            <Check className="w-4 h-4 text-emerald-400 dark:text-emerald-600 shrink-0" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
