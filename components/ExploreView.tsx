'use client';

import { useState, useMemo } from 'react';
import { Search, Heart, MessageCircle, Camera } from 'lucide-react';
import type { FeedPost, PostCategory } from '@/lib/types';
import { getFilterCss } from '@/lib/hstorage-client';
import { SmartImage } from './SmartImage';

const CATEGORIES: PostCategory[] = [
  'すべて',
  'ストリート',
  '建築',
  'ライフスタイル',
  '風景',
  'スタジオ',
];

interface ExploreViewProps {
  posts: FeedPost[];
  onOpenDetail: (post: FeedPost) => void;
}

export function ExploreView({ posts, onOpenDetail }: ExploreViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<PostCategory>('すべて');
  const [query, setQuery] = useState('');

  const filteredPosts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts.filter((post) => {
      const catMatch =
        selectedCategory === 'すべて' || post.category === selectedCategory;
      const queryMatch =
        !q ||
        post.caption.toLowerCase().includes(q) ||
        post.authorHandle.toLowerCase().includes(q) ||
        post.location.toLowerCase().includes(q) ||
        post.cameraExif.toLowerCase().includes(q);
      return catMatch && queryMatch;
    });
  }, [posts, selectedCategory, query]);

  return (
    <section className="space-y-6">
      {/* Header & Search */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold tracking-tight text-[#141413] dark:text-white text-balance">
            写真と光のギャラリー
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
            クリエイターが HStorage に保存した高解像度ショットを探索
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="場所、カメラ、キーワード検索..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-[#111111] border border-[#E5E5E3] dark:border-[#242426] text-sm text-[#141413] dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
        </div>
      </div>

      {/* Category Segmented Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {CATEGORIES.map((category) => {
          const active = selectedCategory === category;
          return (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
                active
                  ? 'bg-[#141413] text-white dark:bg-white dark:text-[#141413]'
                  : 'bg-white dark:bg-[#111111] text-neutral-600 dark:text-neutral-300 border border-[#E5E5E3] dark:border-[#242426] hover:text-[#141413] dark:hover:text-white'
              }`}
            >
              {category}
            </button>
          );
        })}
      </div>

      {/* Bento Photography Grid */}
      {filteredPosts.length === 0 ? (
        <div className="bg-white dark:bg-[#111111] border border-[#E5E5E3] dark:border-[#242426] rounded-2xl p-12 text-center">
          <p className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
            条件に一致する投稿が見つかりませんでした
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('すべて');
              setQuery('');
            }}
            className="mt-3 px-4 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-xs font-medium text-[#141413] dark:text-white hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
          >
            フィルターをリセット
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 auto-rows-[200px] sm:auto-rows-[240px] gap-3 sm:gap-4">
          {filteredPosts.map((post, idx) => {
            const isHeroTile = idx % 5 === 0 && filteredPosts.length >= 3;
            return (
              <button
                key={post.id}
                type="button"
                onClick={() => onOpenDetail(post)}
                className={`group relative rounded-2xl overflow-hidden bg-neutral-200 dark:bg-neutral-900 border border-[#E5E5E3] dark:border-[#242426] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
                  isHeroTile ? 'col-span-2 row-span-2' : 'col-span-1 row-span-1'
                }`}
              >
                <SmartImage
                  src={post.imageUrl}
                  alt={post.caption.slice(0, 60)}
                  sizes={isHeroTile ? '(max-width: 768px) 100vw, 660px' : '(max-width: 768px) 50vw, 320px'}
                  className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  style={{ filter: getFilterCss(post.filter) }}
                />

                {/* Measured Contrast Scrim on Hover / Focus */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-200 p-4 flex flex-col justify-end">
                  <p className="text-xs font-semibold text-white truncate">
                    {post.authorHandle}
                  </p>
                  <p className="text-[11px] text-white/80 truncate mt-0.5">
                    {post.location}
                  </p>
                  <div className="flex items-center justify-between gap-2 mt-2 text-white text-xs">
                    <div className="flex items-center gap-3 font-mono-tech tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Heart className="w-3.5 h-3.5 fill-white" />
                        {post.likesCount}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MessageCircle className="w-3.5 h-3.5" />
                        {post.comments.length}
                      </span>
                    </div>
                    {isHeroTile && post.cameraExif && (
                      <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-white/80 font-mono-tech truncate">
                        <Camera className="w-3 h-3 shrink-0" />
                        {post.cameraExif}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
