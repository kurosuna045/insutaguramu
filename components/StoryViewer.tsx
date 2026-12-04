'use client';

import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { X, ChevronLeft, ChevronRight, MapPin } from 'lucide-react';
import type { StoryItem } from '@/lib/types';
import { SmartImage } from './SmartImage';

interface StoryViewerProps {
  stories: StoryItem[];
  initialIndex: number;
  onClose: () => void;
  onMarkViewed: (storyId: string) => void;
}

export function StoryViewer({
  stories,
  initialIndex,
  onClose,
  onMarkViewed,
}: StoryViewerProps) {
  const [index, setIndex] = useState(initialIndex);
  const [progress, setProgress] = useState(0);

  const currentStory = stories[index];

  useEffect(() => {
    if (currentStory) {
      onMarkViewed(currentStory.id);
    }
  }, [currentStory, onMarkViewed]);

  const goToStory = (nextIndex: number) => {
    setProgress(0);
    setIndex(nextIndex);
  };

  useEffect(() => {
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          if (index < stories.length - 1) {
            setIndex((i) => i + 1);
          } else {
            onClose();
          }
          return 0;
        }
        return prev + 2;
      });
    }, 100);
    return () => clearInterval(interval);
  }, [index, stories.length, onClose]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && index < stories.length - 1) {
        setProgress(0);
        setIndex((i) => i + 1);
      }
      if (e.key === 'ArrowLeft' && index > 0) {
        setProgress(0);
        setIndex((i) => i - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [index, stories.length, onClose]);

  if (!currentStory) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#050505]/95 flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="ストーリービューア"
    >
      <button
        type="button"
        onClick={onClose}
        className="fixed top-5 right-5 z-50 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
        aria-label="ストーリーを閉じる"
      >
        <X className="w-5 h-5" />
      </button>

      <div
        className="relative w-full max-w-[420px] aspect-[9/16] max-h-[88vh] rounded-2xl overflow-hidden bg-neutral-900 border border-white/10"
        onClick={(e) => e.stopPropagation()}
      >
        <SmartImage
          src={currentStory.imageUrl}
          alt={currentStory.caption}
          sizes="420px"
          className="object-cover"
        />

        {/* Top Scrim & Progress Bars */}
        <div className="absolute inset-x-0 top-0 p-4 bg-gradient-to-b from-black/75 via-black/35 to-transparent space-y-3">
          <div className="flex items-center gap-1.5">
            {stories.map((s, idx) => (
              <div
                key={s.id}
                className="flex-1 h-0.5 rounded-full bg-white/25 overflow-hidden"
              >
                <div
                  className="h-full bg-white transition-all duration-100"
                  style={{
                    width: idx < index ? '100%' : idx === index ? `${progress}%` : '0%',
                  }}
                />
              </div>
            ))}
          </div>

          <div className="flex items-center gap-2.5">
            <div className="relative w-8 h-8 rounded-full overflow-hidden border border-white/40 shrink-0">
              <SmartImage
                src={currentStory.authorAvatarUrl}
                alt={currentStory.authorName}
                sizes="32px"
                className="object-cover"
              />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate">
                {currentStory.authorHandle}
              </p>
              <p className="text-[11px] text-white/75 flex items-center gap-1 truncate">
                <MapPin className="w-3 h-3 shrink-0" />
                <span>
                  {currentStory.location} · {currentStory.createdAtLabel}
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Caption Scrim */}
        <motion.div
          key={currentStory.id}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute inset-x-0 bottom-0 p-5 bg-gradient-to-t from-black/85 via-black/45 to-transparent"
        >
          <p className="text-sm text-white leading-relaxed">{currentStory.caption}</p>
        </motion.div>

        {/* Left / Right Tap Areas */}
        {index > 0 && (
          <button
            type="button"
            onClick={() => goToStory(index - 1)}
            className="absolute left-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/40 hover:bg-black/65 text-white flex items-center justify-center transition-colors"
            aria-label="前のストーリー"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}
        {index < stories.length - 1 && (
          <button
            type="button"
            onClick={() => goToStory(index + 1)}
            className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/40 hover:bg-black/65 text-white flex items-center justify-center transition-colors"
            aria-label="次のストーリー"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}
      </div>
    </div>
  );
}
