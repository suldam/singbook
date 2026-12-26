export type SongLanguage = 'KR' | 'JP' | 'EN' | 'ETC';

export type SongStatus = 'ready' | 'one_verse' | 'practicing' | 'special';

export type PlaylistIconName =
  | 'music'
  | 'sparkles'
  | 'clock'
  | 'cherry'
  | 'heart'
  | 'moon'
  | 'flame'
  | 'mic';

export type PorongiMood =
  | 'idle'
  | 'heart'
  | 'party'
  | 'cheese'
  | 'tears'
  | 'faint'
  | 'bonk'
  | 'rage';

export type SortOption = 'recommended' | 'newest' | 'title' | 'artist';

export type ThemeMode = 'dark' | 'light';

export interface Song {
  id: string;
  title: string;
  artist: string;
  aliases?: string[];
  language: SongLanguage;
  genres: string[];
  moods?: string[];
  status: SongStatus;
  key?: string;
  price?: number;
  difficulty?: number;
  isRecommended?: boolean;
  isNew?: boolean;
  note?: string;
  mrUrl?: string;
  youtubeUrl?: string;
  coverUrl?: string;
  addedAt?: string;
}

export interface PlaylistFilter {
  language?: SongLanguage;
  genre?: string;
  genres?: string[];
  mood?: string;
  status?: SongStatus;
  minPrice?: number;
  isRecommended?: boolean;
  isNew?: boolean;
  hasYoutube?: boolean;
  hasMr?: boolean;
}

export interface PlaylistRule {
  id: string;
  title: string;
  subtitle?: string;
  icon: PlaylistIconName;
  sticker?: PorongiMood;
  coverImage?: string;
  gradient?: [string, string];
  filter: PlaylistFilter;
}

export interface RequestFormat {
  id: string;
  label: string;
  template: string;
}

export interface SocialLink {
  label: string;
  type: 'chzzk' | 'soop' | 'youtube' | 'x' | 'cafe' | 'other';
  url: string;
}

export interface VtuberProfile {
  name: string;
  handle: string;
  tagline: string;
  avatarUrl: string;
  bannerUrl?: string;
  favoritesCoverUrl?: string;
  adminPassHash?: string;
  copyToastTemplate: string;
  theme: {
    defaultMode: ThemeMode;
    accentColor: string;
    secondaryColor: string;
  };
  links: SocialLink[];
  requestFormats: RequestFormat[];
  rules: string[];
  playlists: PlaylistRule[];
}

export interface GitHubConfig {
  owner: string;
  repo: string;
  branch: string;
  token: string;
  rememberToken: boolean;
}

export const LANGUAGE_LABELS: Record<SongLanguage, string> = {
  KR: '한국어',
  JP: '일본어',
  EN: '영어',
  ETC: '기타',
};

export const STATUS_META: Record<
  SongStatus,
  { label: string; shortLabel: string; description: string }
> = {
  ready: {
    label: '완곡 가능',
    shortLabel: '완곡',
    description: '전곡 모두 부를 수 있는 곡이에요',
  },
  one_verse: {
    label: '1절만',
    shortLabel: '1절',
    description: '방송 템포나 목 컨디션상 1절만 진행해요',
  },
  practicing: {
    label: '연습중',
    shortLabel: '연습중',
    description: '열심히 익히는 중인 곡! 응원해 주세요 ♪',
  },
  special: {
    label: '스페셜',
    shortLabel: '스페셜',
    description: '기념일이나 특별 신청 시 부르는 고난도/시그니처 곡',
  },
};
