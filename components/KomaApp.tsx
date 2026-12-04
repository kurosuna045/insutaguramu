'use client';

import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Home,
  Compass,
  PlusSquare,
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

  return (
    <div className="min-h-screen flex flex-col md:flex-row max-w-[1440px] mx-auto">
      {/* Desktop / Tablet Left Navigation Rail */}
      <aside className="hidden md:flex flex-col justify-between w-20 lg:w-64 shrink-0 sticky top-0 h-screen px-3 lg:px-6 py-7 border-r border-[#E5E5E3] dark:border-[#242426] bg-white dark:bg-[#0B0B0C]">
        <div className="space-y-8">
          {/* Single-element Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('feed')}
            className="px-3 text-left block whitespace-nowrap shrink-0 focus-visible:outline-none"
          >
            <span className="font-editorial text-2xl lg:text-3xl font-bold tracking-tight text-[#141413] dark:text-white">
              <span className="hidden lg:inline">Koma</span>
              <span className="lg:hidden">K</span>
            </span>
          </button>

          {/* Primary Nav */}
          <nav className="space-y-1.5" aria-label="メインナビゲーション">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-center lg:justify-start gap-3.5 px-3 py-3 rounded-xl text-sm transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
                    isActive
                      ? 'bg-[#F8F8F7] dark:bg-[#19191B] text-[#141413] dark:text-white font-semibold'
                      : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100/70 dark:hover:bg-neutral-900 hover:text-[#141413] dark:hover:text-white font-medium'
                  }`}
                >
                  <Icon
                    className={`w-5 h-5 shrink-0 ${
                      isActive && item.id === 'hstorage' ? 'text-[#2563EB] dark:text-blue-400' : ''
                    }`}
                    strokeWidth={isActive ? 2.2 : 1.75}
                  />
                  <span className="hidden lg:inline">{item.label}</span>
                </button>
              );
            })}

            <div className="pt-3">
              <button
                type="button"
                onClick={() => {
                  setPreselectedAsset(null);
                  setIsCreateOpen(true);
                }}
                className="w-full flex items-center justify-center lg:justify-start gap-3 px-3 py-3 rounded-xl bg-[#E11D48] hover:bg-rose-700 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
              >
                <PlusSquare className="w-5 h-5 shrink-0" strokeWidth={2} />
                <span className="hidden lg:inline">新規投稿</span>
              </button>
            </div>
          </nav>
        </div>

        {/* Bottom Theme Toggle & Account Snippet */}
        <div className="space-y-2 pt-4 border-t border-neutral-100 dark:border-neutral-800/80">
          <button
            type="button"
            onClick={toggleTheme}
            className="w-full flex items-center justify-center lg:justify-start gap-3 px-3 py-2.5 rounded-xl text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-900 hover:text-[#141413] dark:hover:text-white transition-colors whitespace-nowrap"
          >
            {isDark ? (
              <>
                <Sun className="w-4 h-4 shrink-0" />
                <span className="hidden lg:inline">ライトモード</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 shrink-0" />
                <span className="hidden lg:inline">ダークモード</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Mobile Top Bar (3-Zone Contract) */}
      <header className="md:hidden sticky top-0 z-30 flex items-center justify-between gap-4 px-4 h-14 bg-white/95 dark:bg-[#0B0B0C]/95 backdrop-blur-md border-b border-[#E5E5E3] dark:border-[#242426]">
        <button
          type="button"
          onClick={() => setActiveTab('feed')}
          className="font-editorial text-2xl font-bold tracking-tight text-[#141413] dark:text-white whitespace-nowrap shrink-0"
        >
          Koma
        </button>

        <nav className="flex items-center gap-4 text-xs font-medium text-neutral-600 dark:text-neutral-300">
          <button
            type="button"
            onClick={() => setActiveTab('hstorage')}
            className="hover:text-[#2563EB] transition-colors whitespace-nowrap shrink-0"
          >
            HStorage
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800"
            aria-label="テーマ切り替え"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </nav>

        <button
          type="button"
          onClick={() => {
            setPreselectedAsset(null);
            setIsCreateOpen(true);
          }}
          className="px-3 py-1.5 rounded-lg bg-[#E11D48] text-white text-xs font-semibold whitespace-nowrap shrink-0"
        >
          投稿する
        </button>
      </header>

      {/* Main Content Canvas */}
      <main className="flex-1 min-w-0 px-4 sm:px-8 lg:px-10 py-6 sm:py-8 pb-24 md:pb-12">
        {activeTab === 'feed' && (
          <div className="max-w-[1000px] mx-auto grid grid-cols-1 xl:grid-cols-[minmax(0,620px)_320px] gap-8 items-start justify-center">
            {/* Center Feed Column */}
            <div className="space-y-6">
              {/* Stories Strip */}
              <div className="bg-white dark:bg-[#111111] border border-[#E5E5E3] dark:border-[#242426] rounded-2xl px-4 py-4">
                <div className="flex items-center gap-4 overflow-x-auto no-scrollbar">
                  {stories.map((story, idx) => (
                    <button
                      key={story.id}
                      type="button"
                      onClick={() => setStoryViewerIndex(idx)}
                      className="flex flex-col items-center gap-1.5 shrink-0 group focus-visible:outline-none"
                    >
                      <div
                        className={`p-[2.5px] rounded-full transition-transform duration-150 group-hover:scale-105 ${
                          story.viewed
                            ? 'bg-neutral-200 dark:bg-neutral-700'
                            : 'bg-gradient-to-tr from-[#E11D48] via-rose-500 to-[#2563EB]'
                        }`}
                      >
                        <div className="p-[2px] rounded-full bg-white dark:bg-[#111111]">
                          <div className="relative w-14 h-14 rounded-full overflow-hidden">
                            <SmartImage
                              src={story.authorAvatarUrl}
                              alt={story.authorName}
                              sizes="56px"
                              className="object-cover"
                            />
                          </div>
                        </div>
                      </div>
                      <span className="text-[11px] font-medium text-neutral-700 dark:text-neutral-300 max-w-[64px] truncate">
                        {story.authorName}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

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
            <aside className="hidden xl:block sticky top-8 space-y-6">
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

      {/* Mobile Bottom Tab Bar (<= 15% Viewport Height) */}
      <nav
        className="md:hidden fixed inset-x-0 bottom-0 z-30 h-14 bg-white/95 dark:bg-[#0B0B0C]/95 backdrop-blur-md border-t border-[#E5E5E3] dark:border-[#242426] flex items-center justify-around px-2"
        aria-label="モバイルナビゲーション"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 px-3 py-1.5 rounded-lg transition-colors ${
                isActive
                  ? 'text-[#141413] dark:text-white font-semibold'
                  : 'text-neutral-500 dark:text-neutral-400'
              }`}
              aria-label={item.label}
            >
              <Icon className="w-5 h-5" strokeWidth={isActive ? 2.2 : 1.75} />
              <span className="text-[10px] whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </nav>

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
