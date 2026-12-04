'use client';

import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  X,
  Heart,
  Bookmark,
  Link2,
  Download,
  Lock,
  HardDrive,
  Check,
  Camera,
} from 'lucide-react';
import type { FeedPost } from '@/lib/types';
import { formatBytes, getFilterCss } from '@/lib/hstorage-client';
import { SmartImage } from './SmartImage';

interface PostDetailModalProps {
  post: FeedPost;
  onClose: () => void;
  onToggleLike: (postId: string) => void;
  onToggleBookmark: (postId: string) => void;
  onAddComment: (postId: string, text: string) => void;
  onCopyDirectLink: (post: FeedPost) => void;
}

export function PostDetailModal({
  post,
  onClose,
  onToggleLike,
  onToggleBookmark,
  onAddComment,
  onCopyDirectLink,
}: PostDetailModalProps) {
  const [commentText, setCommentText] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleCopy = () => {
    onCopyDirectLink(post);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = commentText.trim();
    if (!trimmed) return;
    onAddComment(post.id, trimmed);
    setCommentText('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${post.authorHandle} の投稿詳細`}
    >
      <button
        type="button"
        onClick={onClose}
        className="fixed top-4 right-4 z-50 w-10 h-10 rounded-full bg-black/70 text-white hover:bg-black flex items-center justify-center border border-white/15 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        aria-label="モーダルを閉じる"
      >
        <X className="w-5 h-5" />
      </button>

      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.97 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl max-h-[90vh] bg-white dark:bg-[#111111] border border-neutral-200 dark:border-neutral-800 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-[1.25fr_1fr]"
      >
        {/* High-res Photo Pane */}
        <div className="relative bg-[#050505] min-h-[300px] sm:min-h-[420px] lg:min-h-[560px] flex items-center justify-center">
          <SmartImage
            src={post.imageUrl}
            alt={post.caption.slice(0, 80)}
            sizes="(max-width: 1024px) 100vw, 720px"
            className="object-contain"
            style={{ filter: getFilterCss(post.filter) }}
          />
        </div>

        {/* Details & Comments Pane */}
        <div className="flex flex-col max-h-[50vh] lg:max-h-[88vh]">
          {/* Author Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-200 dark:border-neutral-800 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative w-9 h-9 rounded-full overflow-hidden border border-black/10 dark:border-white/10 shrink-0">
                <SmartImage
                  src={post.authorAvatarUrl}
                  alt={post.authorName}
                  sizes="36px"
                  className="object-cover"
                />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#141413] dark:text-white truncate">
                  {post.authorHandle}
                </p>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                  {post.location} · {post.createdAtLabel}
                </p>
              </div>
            </div>
            <span className="text-xs text-neutral-500 dark:text-neutral-400 shrink-0">
              {post.category}
            </span>
          </div>

          {/* Caption, EXIF, HStorage & Comments */}
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
            <p className="text-sm leading-relaxed text-[#141413] dark:text-neutral-200">
              <span className="font-semibold mr-2">{post.authorHandle}</span>
              {post.caption}
            </p>

            {/* Camera EXIF & HStorage Direct Link Block */}
            {(post.cameraExif || post.hstorage) && (
              <div className="p-3.5 rounded-xl bg-[#F8F8F7] dark:bg-[#19191B] border border-neutral-200/80 dark:border-neutral-800 space-y-2.5">
                {post.cameraExif && (
                  <div className="flex items-center gap-2 text-xs text-neutral-600 dark:text-neutral-300">
                    <Camera className="w-3.5 h-3.5 shrink-0 text-neutral-400" />
                    <span className="font-mono-tech">{post.cameraExif}</span>
                  </div>
                )}

                {post.hstorage && (
                  <>
                    <div className="flex items-center justify-between gap-2 text-xs text-neutral-600 dark:text-neutral-300">
                      <div className="flex items-center gap-2 min-w-0">
                        <HardDrive className="w-3.5 h-3.5 shrink-0 text-[#2563EB] dark:text-blue-400" />
                        <span className="truncate font-mono-tech">
                          {post.hstorage.externalId
                            ? `external_id: ${post.hstorage.externalId}`
                            : post.hstorage.directUrl}
                        </span>
                      </div>
                      <span className="font-mono-tech tabular-nums shrink-0 text-neutral-500">
                        {formatBytes(post.hstorage.sizeBytes)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={handleCopy}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-[#141413] dark:text-white hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap"
                      >
                        {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Link2 className="w-3.5 h-3.5" />}
                        <span>{copied ? 'コピーしました' : '直リンクをコピー'}</span>
                      </button>
                      <a
                        href={
                          post.hstorage.externalId
                            ? `/api/hstorage/download?external_id=${encodeURIComponent(post.hstorage.externalId)}&download=1`
                            : post.hstorage.shareUrl
                        }
                        download
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2563EB] text-white text-xs font-medium hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>署名付き保存</span>
                      </a>
                    </div>

                    {post.hstorage.isEncrypted && (
                      <div className="flex items-center gap-1.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                        <Lock className="w-3 h-3" />
                        <span>HStorage 暗号化保管対象ファイル</span>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* Comments List */}
            <div className="space-y-3 pt-1">
              <h4 className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                コメント（{post.comments.length}）
              </h4>
              {post.comments.length === 0 ? (
                <p className="text-xs text-neutral-400 dark:text-neutral-500 py-2">
                  まだコメントはありません。最初のコメントを投稿しましょう。
                </p>
              ) : (
                post.comments.map((comment) => (
                  <div key={comment.id} className="flex items-start gap-2.5">
                    <div className="relative w-7 h-7 rounded-full overflow-hidden shrink-0 mt-0.5">
                      <SmartImage
                        src={comment.authorAvatarUrl}
                        alt={comment.authorHandle}
                        sizes="28px"
                        className="object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] leading-snug text-[#141413] dark:text-neutral-200">
                        <span className="font-semibold mr-1.5">{comment.authorHandle}</span>
                        {comment.text}
                      </p>
                      <span className="text-[11px] text-neutral-400">
                        {comment.createdAtLabel}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Bottom Actions + Input */}
          <div className="border-t border-neutral-200 dark:border-neutral-800 px-5 py-3.5 space-y-3 shrink-0 bg-white dark:bg-[#111111]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => onToggleLike(post.id)}
                  className={`inline-flex items-center gap-1.5 text-sm font-medium transition-colors ${
                    post.isLiked
                      ? 'text-[#E11D48]'
                      : 'text-[#141413] dark:text-white hover:text-[#E11D48]'
                  }`}
                >
                  <Heart className={`w-5 h-5 ${post.isLiked ? 'fill-[#E11D48]' : ''}`} />
                  <span className="font-mono-tech text-xs tabular-nums">
                    {post.likesCount.toLocaleString('ja-JP')} いいね
                  </span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => onToggleBookmark(post.id)}
                className="text-neutral-600 dark:text-neutral-300 hover:text-[#141413] dark:hover:text-white transition-colors"
                aria-label="ブックマーク切り替え"
              >
                <Bookmark className={`w-5 h-5 ${post.isBookmarked ? 'fill-current' : ''}`} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex items-center gap-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="コメントを入力..."
                className="flex-1 px-3 py-2 rounded-lg bg-[#F8F8F7] dark:bg-[#19191B] border border-neutral-200 dark:border-neutral-800 text-sm text-[#141413] dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
              <button
                type="submit"
                disabled={!commentText.trim()}
                className="px-4 py-2 rounded-lg bg-[#141413] dark:bg-white text-white dark:text-[#141413] text-xs font-semibold disabled:opacity-40 transition-opacity whitespace-nowrap shrink-0"
              >
                投稿
              </button>
            </form>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
