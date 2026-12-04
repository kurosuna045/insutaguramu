'use client';

import avatarHaruka from '@/src/assets/images/avatar_haruka_1794899828554.jpg';
import avatarRen from '@/src/assets/images/avatar_ren_1794899827252.jpg';
import avatarSora from '@/src/assets/images/avatar_sora_1794899829259.jpg';
import feedAtelier from '@/src/assets/images/feed_atelier_workspace_1794899827859.jpg';
import feedBotanical from '@/src/assets/images/feed_botanical_shadow_1794899828748.jpg';
import feedCoastal from '@/src/assets/images/feed_coastal_film_1794899827275.jpg';
import feedMatcha from '@/src/assets/images/feed_kyoto_matcha_1794899826762.jpg';
import feedArchitecture from '@/src/assets/images/feed_minimal_architecture_1794899825582.jpg';
import feedTokyoRain from '@/src/assets/images/feed_tokyo_rain_1794899826299.jpg';

import type { FeedPost, StoryItem, UserProfile } from './types';

export const CURRENT_USER: UserProfile = {
  id: 'user_haruka',
  handle: 'haruka_koma',
  displayName: 'Haruka Kurosuna',
  bio: '東京・鎌倉を拠点に 35mm フィルムと建築の光を記録しています。全オリジナルRAW・高解像度データを HStorage でアーカイブ中。',
  avatarUrl: avatarHaruka.src,
  location: '東京 · 日本',
  followersCount: 4820,
  followingCount: 318,
};

export const SUGGESTED_CREATORS: UserProfile[] = [
  {
    id: 'user_ren',
    handle: 'ren_arch',
    displayName: 'Ren Takahashi',
    bio: '建築写真家 / コンクリートと自然光の対話',
    avatarUrl: avatarRen.src,
    location: '直島 · 香川',
    followersCount: 12400,
    followingCount: 194,
    isFollowing: true,
  },
  {
    id: 'user_sora',
    handle: 'sora_atelier',
    displayName: 'Sora Mizuno',
    bio: '静物・器・朝の光。京都と東京のアトリエから。',
    avatarUrl: avatarSora.src,
    location: '京都 · 日本',
    followersCount: 8390,
    followingCount: 412,
    isFollowing: false,
  },
];

export const INITIAL_STORIES: StoryItem[] = [
  {
    id: 'story_1',
    authorHandle: 'haruka_koma',
    authorName: 'Haruka',
    authorAvatarUrl: avatarHaruka.src,
    imageUrl: feedTokyoRain.src,
    caption: '雨上がりの路地裏。35mm F2 で撮った夜の赤提灯。',
    location: '新宿 · 東京',
    createdAtLabel: '1時間前',
    viewed: false,
  },
  {
    id: 'story_2',
    authorHandle: 'ren_arch',
    authorName: 'Ren',
    authorAvatarUrl: avatarRen.src,
    imageUrl: feedArchitecture.src,
    caption: '正午前の美術館中庭。影の角度が一番美しい時間。',
    location: '表参道 · 東京',
    createdAtLabel: '3時間前',
    viewed: false,
  },
  {
    id: 'story_3',
    authorHandle: 'sora_atelier',
    authorName: 'Sora',
    authorAvatarUrl: avatarSora.src,
    imageUrl: feedMatcha.src,
    caption: '今朝の一服。黒楽茶碗と檜のテーブルに差し込む障子の光。',
    location: '東山 · 京都',
    createdAtLabel: '5時間前',
    viewed: false,
  },
  {
    id: 'story_4',
    authorHandle: 'kamakura_film',
    authorName: 'Kenji',
    authorAvatarUrl: avatarRen.src,
    imageUrl: feedCoastal.src,
    caption: '国道134号線の夕暮れ。Portra 400 の発色が心地よい。',
    location: '稲村ヶ崎 · 鎌倉',
    createdAtLabel: '8時間前',
    viewed: true,
  },
];

export const INITIAL_POSTS: FeedPost[] = [
  {
    id: 'post_1',
    authorId: 'user_haruka',
    authorHandle: 'haruka_koma',
    authorName: 'Haruka Kurosuna',
    authorAvatarUrl: avatarHaruka.src,
    imageUrl: feedTokyoRain.src,
    aspectRatio: '3:4',
    filter: 'none',
    caption:
      '小雨の降る夜、石畳に映り込む提灯の赤と濡れたアスファルトの青。こういう湿度の高い東京の夜がいちばんフィルムに馴染む。',
    location: '思い出横丁 · 東京',
    cameraExif: 'Leica M6 · 35mm f/2.0 · Cinestill 800T',
    category: 'ストリート',
    createdAtLabel: '2時間前',
    likesCount: 428,
    isLiked: false,
    isBookmarked: true,
    comments: [
      {
        id: 'c_1',
        authorHandle: 'ren_arch',
        authorAvatarUrl: avatarRen.src,
        text: '濡れた石畳のハイライトの階調が素晴らしいですね。',
        createdAtLabel: '1時間前',
      },
      {
        id: 'c_2',
        authorHandle: 'sora_atelier',
        authorAvatarUrl: avatarSora.src,
        text: '透明傘越しの光が映画のワンシーンみたいです。',
        createdAtLabel: '42分前',
      },
    ],
  },
  {
    id: 'post_2',
    authorId: 'user_ren',
    authorHandle: 'ren_arch',
    authorName: 'Ren Takahashi',
    authorAvatarUrl: avatarRen.src,
    imageUrl: feedArchitecture.src,
    aspectRatio: '1:1',
    filter: 'none',
    caption:
      '打ち放しコンクリートとトラバーチンの床。パーゴラが落とす幾何学的な影が、1時間ごとに壁の表情を変えていく静かな中庭。',
    location: '青山 · 東京',
    cameraExif: 'Hasselblad 500C/M · 80mm f/5.6 · Portra 160',
    category: '建築',
    createdAtLabel: '5時間前',
    likesCount: 612,
    isLiked: true,
    isBookmarked: false,
    comments: [
      {
        id: 'c_3',
        authorHandle: 'haruka_koma',
        authorAvatarUrl: avatarHaruka.src,
        text: '人のシルエットが入ったタイミングが完璧ですね。',
        createdAtLabel: '4時間前',
      },
    ],
  },
  {
    id: 'post_3',
    authorId: 'user_sora',
    authorHandle: 'sora_atelier',
    authorName: 'Sora Mizuno',
    authorAvatarUrl: avatarSora.src,
    imageUrl: feedMatcha.src,
    aspectRatio: '3:4',
    filter: 'none',
    caption:
      '京都の朝、障子越しの柔らかな光の中で点てる一服。手捻りの黒楽茶碗は光の当たり方でわずかに緑がかった表情を見せる。',
    location: '東山区 · 京都',
    cameraExif: 'Fujifilm X-Pro3 · 35mm f/1.4 · ISO 200',
    category: 'ライフスタイル',
    createdAtLabel: '9時間前',
    likesCount: 519,
    isLiked: false,
    isBookmarked: true,
    comments: [],
  },
  {
    id: 'post_4',
    authorId: 'user_haruka',
    authorHandle: 'haruka_koma',
    authorName: 'Haruka Kurosuna',
    authorAvatarUrl: avatarHaruka.src,
    imageUrl: feedCoastal.src,
    aspectRatio: '4:3',
    filter: 'none',
    caption:
      '夕方4時半、鎌倉高校前から江ノ島へと続く海沿いの道。波の反射と電線が黄金色に溶け合うほんの15分間のマジックアワー。',
    location: '稲村ヶ崎 · 鎌倉',
    cameraExif: 'Contax G2 · 45mm f/2.8 · Kodak Portra 400',
    category: '風景',
    createdAtLabel: '1日前',
    likesCount: 845,
    isLiked: false,
    isBookmarked: false,
    comments: [
      {
        id: 'c_4',
        authorHandle: 'sora_atelier',
        authorAvatarUrl: avatarSora.src,
        text: '来週ちょうど鎌倉に行く予定です！この時間帯を狙ってみます。',
        createdAtLabel: '20時間前',
      },
    ],
  },
  {
    id: 'post_5',
    authorId: 'user_haruka',
    authorHandle: 'haruka_koma',
    authorName: 'Haruka Kurosuna',
    authorAvatarUrl: avatarHaruka.src,
    imageUrl: feedAtelier.src,
    aspectRatio: '1:1',
    filter: 'none',
    caption:
      '現像から戻ったコンタクトシートをルーペで選別する週末の机。お気に入りのコマをセレクト中。',
    location: '中目黒アトリエ · 東京',
    cameraExif: 'Leica M3 · 50mm f/2.0 · Ilford HP5',
    category: 'スタジオ',
    createdAtLabel: '2日前',
    likesCount: 374,
    isLiked: false,
    isBookmarked: false,
    comments: [],
  },
  {
    id: 'post_6',
    authorId: 'user_ren',
    authorHandle: 'ren_arch',
    authorName: 'Ren Takahashi',
    authorAvatarUrl: avatarRen.src,
    imageUrl: feedBotanical.src,
    aspectRatio: '3:4',
    filter: 'none',
    caption:
      '西日が漆喰の壁に描くオリーブの影のスタディ。植物と壁の距離が数センチ変わるだけで、輪郭のシャープさが劇的に変わる。',
    location: '清澄白河 · 東京',
    cameraExif: 'Sony α7CR · 50mm f/2.5 · ISO 100',
    category: '建築',
    createdAtLabel: '3日前',
    likesCount: 298,
    isLiked: false,
    isBookmarked: false,
    comments: [],
  },
];
