export type NavTab = 'feed' | 'explore' | 'hstorage' | 'profile';

export type PhotoFilter = 'none' | 'tokyo-mono' | 'portra-warm' | 'cobalt-cool' | 'fade-35mm';

export type PostCategory =
  | 'すべて'
  | 'ストリート'
  | '建築'
  | 'ライフスタイル'
  | '風景'
  | 'スタジオ';

export interface UserProfile {
  id: string;
  handle: string;
  displayName: string;
  bio: string;
  avatarUrl: string;
  location: string;
  followersCount: number;
  followingCount: number;
  isFollowing?: boolean;
}

export interface CommentItem {
  id: string;
  authorHandle: string;
  authorAvatarUrl: string;
  text: string;
  createdAtLabel: string;
}

export interface HStorageAsset {
  id: string;
  externalId?: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  previewUrl: string;
  directUrl: string;
  shareUrl: string;
  isEncrypted: boolean;
  expiresLabel: string;
  sha256: string;
  mode: 'vault' | 'live';
  createdAt: string;
  isSeeded?: boolean;
}

export interface FeedPost {
  id: string;
  authorId: string;
  authorHandle: string;
  authorName: string;
  authorAvatarUrl: string;
  imageUrl: string;
  aspectRatio: '3:4' | '1:1' | '4:3';
  filter: PhotoFilter;
  caption: string;
  location: string;
  cameraExif: string;
  category: Exclude<PostCategory, 'すべて'>;
  createdAtLabel: string;
  likesCount: number;
  isLiked: boolean;
  isBookmarked: boolean;
  comments: CommentItem[];
  hstorage?: {
    assetId: string;
    externalId?: string;
    directUrl: string;
    shareUrl: string;
    isEncrypted: boolean;
    sizeBytes: number;
  };
}

export interface StoryItem {
  id: string;
  authorHandle: string;
  authorName: string;
  authorAvatarUrl: string;
  imageUrl: string;
  caption: string;
  location: string;
  createdAtLabel: string;
  viewed: boolean;
}
