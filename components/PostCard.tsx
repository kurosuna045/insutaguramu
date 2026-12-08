'use client';

import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Heart,
  MessageCircle,
  Bookmark,
  Link2,
  Check,
  HardDrive,
  Lock,
  Maximize2,
} from 'lucide-react';
import type { FeedPost } from '@/lib/types';
import { formatBytes, getFilterCss } from '@/lib/hstorage-client';
import { SmartImage } from './SmartImage';

interface PostCardProps {
  post: FeedPost;
  onToggleLike: (postId: string) => void;
  onToggleBookmark: (postId: string) => void;
  onAddComment: (postId: string, text: string) => void;
  onOpenDetail: (post: FeedPost) => void;
  onCopyDirectLink: (post: FeedPost) => void;
  priority?: boolean;
}

export function PostCard({
  post,
  onToggleLike,
  onToggleBookmark,
  onAddComment,
  onOpenDetail,
  onCopyDirectLink,
  priority = false,
}: PostCardProps) {
  const [commentText, setCommentText] = useState('');
  const [showBurstHeart, setShowBurstHeart] = useState(false);
  const [copiedJustNow, setCopiedJustNow] = useState(false);
  const lastTapRef = useRef<number>(0);

  const aspectClass =
    post.aspectRatio === '3:4'
      ? 'aspect-[4/5]'
      : post.aspectRatio === '4:3'
        ? 'aspect-[4/3]'
        : 'aspect-square';

  const handleImageTap = () => {
    const now = Date.now();
    if (now - lastTapRef.current < 300) {
      if (!post.isLiked) {
        onToggleLike(post.id);
      }
      setShowBurstHeart(true);
      setTimeout(() => setShowBurstHeart(false), 750);
    }
    lastTapRef.current = now;
  };

  const handleCopy = () => {
    onCopyDirectLink(post);
    setCopiedJustNow(true);
    setTimeout(() => setCopiedJustNow(false), 1800);
  };

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = commentText.trim();
    if (!trimmed) return;
    onAddComment(post.id, trimmed);
    setCommentText('');
  };

  return (
    <article className="bg-white dark:bg-[#111111] border border-[#E5E5E3] dark:border-[#242426] rounded-2xl overflow-hidden shadow-sm transition-colors">
      {/* Author Header */}
      <div className="flex items-center justify-between px-4 py-3.5">
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative w-10 h-10 rounded-full overflow-hidden border border-black/10 dark:border-white/10 shrink-0">
            <SmartImage
              src={post.authorAvatarUrl}
              alt={post.authorName}
              sizes="40px"
              className="object-cover"
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold tracking-tight text-[#141413] dark:text-[#F4F4F2] truncate">
                {post.authorName || post.authorHandle}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400 truncate">
              <span className="truncate">{post.location}</span>
              <span aria-hidden="true">·</span>
              <span className="shrink-0">{post.createdAtLabel}</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onOpenDetail(post)}
          className="p-2 rounded-lg text-neutral-500 hover:text-[#141413] dark:text-neutral-400 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
          aria-label="拡大表示と詳細を開く"
          title="拡大表示"
        >
          <Maximize2 className="w-4 h-4" strokeWidth={1.75} />
        </button>
      </div>

      {post.caption && (
        <p className="whitespace-pre-wrap break-words px-4 pb-3 text-sm leading-relaxed">{post.caption}</p>
      )}

      {/* Media Frame */}
      <div
        className={`relative w-full ${aspectClass} bg-neutral-100 dark:bg-neutral-900 overflow-hidden cursor-pointer select-none`}
        onClick={handleImageTap}
      >
        <SmartImage
          src={post.imageUrl}
          alt={post.caption.slice(0, 60)}
          priority={priority}
          sizes="(max-width: 768px) 100vw, 620px"
          className="object-cover transition-transform duration-300"
          style={{ filter: getFilterCss(post.filter) }}
        />

        <AnimatePresence>
          {showBurstHeart && (
            <motion.div
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1.15, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0 flex items-center justify-center pointer-events-none"
            >
              <Heart
                className="w-20 h-20 text-[#1D4ED8] fill-[#1D4ED8] drop-shadow-lg"
                strokeWidth={1.5}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Action Bar */}
      <div className="px-4 pt-3 pb-4 space-y-2.5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2 dark:border-neutral-800">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onToggleLike(post.id)}
              className={`inline-flex items-center gap-1.5 px-2 py-2 -ml-2 rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                post.isLiked
                  ? 'text-blue-700 dark:text-blue-300'
                  : 'text-[#141413] dark:text-[#F4F4F2] hover:bg-neutral-100 dark:hover:bg-neutral-800'
              }`}
              aria-pressed={post.isLiked}
              aria-label={post.isLiked ? 'いいねを取り消す' : 'いいね'}
            >
              <Heart
                className={`w-5 h-5 transition-transform duration-150 ${
                  post.isLiked ? 'fill-current scale-110' : ''
                }`}
                strokeWidth={1.8}
              />
              <span className="font-mono-tech text-xs tabular-nums">
                <span className="hidden sm:inline">いいね · </span>{post.likesCount.toLocaleString('ja-JP')}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onOpenDetail(post)}
              className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-sm font-medium text-[#141413] dark:text-[#F4F4F2] hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
              aria-label="コメントを見る"
            >
              <MessageCircle className="w-5 h-5" strokeWidth={1.8} />
              <span className="font-mono-tech text-xs tabular-nums">
                <span className="hidden sm:inline">コメント · </span>{post.comments.length}
              </span>
            </button>

            {post.hstorage && (
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium text-[#2563EB] dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
                title="HStorage 直リンクをコピー"
                aria-label="HStorage 直リンクをコピー"
              >
                {copiedJustNow ? (
                  <>
                    <Check className="w-4 h-4" strokeWidth={2} />
                    <span>コピー済み</span>
                  </>
                ) : (
                  <>
                    <Link2 className="w-4 h-4" strokeWidth={1.8} />
                    <span className="hidden sm:inline">直リンク</span>
                  </>
                )}
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => onToggleBookmark(post.id)}
            className={`p-2 -mr-2 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] dark:focus-visible:ring-white ${
              post.isBookmarked
                ? 'text-[#141413] dark:text-white'
                : 'text-neutral-500 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
            }`}
            aria-pressed={post.isBookmarked}
            aria-label={post.isBookmarked ? '保存を解除' : '投稿を保存'}
          >
            <Bookmark
              className={`w-5 h-5 ${post.isBookmarked ? 'fill-current' : ''}`}
              strokeWidth={1.8}
            />
          </button>
        </div>

        {/* Unboxed EXIF & HStorage Metadata Line (Zero-Pill Discipline) */}
        {(post.cameraExif || post.hstorage) && (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-neutral-500 dark:text-neutral-400 pt-0.5">
            {post.cameraExif && (
              <span className="font-mono-tech">{post.cameraExif}</span>
            )}
            {post.cameraExif && post.hstorage && <span aria-hidden="true">·</span>}
            {post.hstorage && (
              <>
                <span className="inline-flex items-center gap-1">
                  <HardDrive className="w-3.5 h-3.5 text-[#2563EB] dark:text-blue-400" strokeWidth={1.8} />
                  <span>HStorage</span>
                </span>
                {post.hstorage.isEncrypted && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Lock className="w-3 h-3" strokeWidth={1.8} />
                      <span>AES暗号化</span>
                    </span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span className="font-mono-tech tabular-nums">
                  {formatBytes(post.hstorage.sizeBytes)}
                </span>
              </>
            )}
          </div>
        )}

        {/* Comments Preview */}
        {post.comments.length > 0 && (
          <div className="pt-1 space-y-1">
            {post.comments.slice(-2).map((comment) => (
              <p
                key={comment.id}
                className="text-[13px] leading-snug text-neutral-700 dark:text-neutral-300"
              >
                <span className="font-semibold text-[#141413] dark:text-white mr-1.5">
                  {comment.authorHandle}
                </span>
                {comment.text}
              </p>
            ))}
            {post.comments.length > 2 && (
              <button
                type="button"
                onClick={() => onOpenDetail(post)}
                className="text-xs text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200 transition-colors"
              >
                コメント{post.comments.length}件をすべて見る
              </button>
            )}
          </div>
        )}

        {/* Inline Quick Comment */}
        <form
          onSubmit={handleCommentSubmit}
          className="flex items-center gap-2 pt-2 border-t border-neutral-100 dark:border-neutral-800/80"
        >
          <input
            type="text"
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder="コメントを追加…"
            aria-label="コメント"
            className="min-w-0 flex-1 rounded-full bg-slate-100 px-3 dark:bg-neutral-800 text-sm text-[#141413] dark:text-[#F4F4F2] placeholder:text-neutral-400 focus:outline-none py-1"
          />
          <button
            type="submit"
            disabled={!commentText.trim()}
            className="text-xs font-semibold text-[#1D4ED8] disabled:text-neutral-300 dark:disabled:text-neutral-700 transition-colors px-2 py-1 whitespace-nowrap shrink-0"
          >
            送信
          </button>
        </form>
      </div>
    </article>
  );
}
