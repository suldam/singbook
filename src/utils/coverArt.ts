import type { Song } from '../types/songbook';

export interface YouTubeMeta {
  videoId: string;
  startSeconds: number;
  thumbnailUrl: string;
  hqThumbnailUrl: string;
  embedUrl: string;
  watchUrl: string;
}

function parseTimestamp(raw: string | null): number {
  if (!raw) return 0;
  if (/^\d+$/.test(raw)) return Number(raw);
  const match = raw.match(/(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?/i);
  if (!match) return 0;
  const h = Number(match[1] ?? 0);
  const m = Number(match[2] ?? 0);
  const s = Number(match[3] ?? 0);
  return h * 3600 + m * 60 + s;
}

export function extractYouTubeMeta(url?: string): YouTubeMeta | null {
  if (!url || !url.trim()) return null;
  try {
    const parsed = new URL(url.trim());
    const host = parsed.hostname.replace(/^www\./, '');
    let videoId = '';

    if (host === 'youtu.be') {
      videoId = parsed.pathname.slice(1).split('/')[0] ?? '';
    } else if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com') {
      if (parsed.pathname === '/watch') {
        videoId = parsed.searchParams.get('v') ?? '';
      } else if (parsed.pathname.startsWith('/shorts/')) {
        videoId = parsed.pathname.split('/')[2] ?? '';
      } else if (parsed.pathname.startsWith('/embed/')) {
        videoId = parsed.pathname.split('/')[2] ?? '';
      } else if (parsed.pathname.startsWith('/live/')) {
        videoId = parsed.pathname.split('/')[2] ?? '';
      }
    }

    if (!videoId || !/^[a-zA-Z0-9_-]{6,16}$/.test(videoId)) return null;

    const startSeconds = parseTimestamp(parsed.searchParams.get('t') ?? parsed.searchParams.get('start'));
    const startParam = startSeconds > 0 ? `&start=${startSeconds}` : '';

    return {
      videoId,
      startSeconds,
      // mqdefault is native 16:9 with zero black letterbox bars!
      thumbnailUrl: `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`,
      hqThumbnailUrl: `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`,
      embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0${startParam}`,
      watchUrl: startSeconds > 0
        ? `https://www.youtube.com/watch?v=${videoId}&t=${startSeconds}s`
        : `https://www.youtube.com/watch?v=${videoId}`,
    };
  } catch {
    return null;
  }
}

export interface GeneratedSleevePalette {
  bgFrom: string;
  bgTo: string;
  accent: string;
  monogram: string;
  variant: number;
}

// Editorial dark-rose / satin-pearl studio sleeves (zero neon-purple slop!)
const SLEEVE_PALETTES: Array<{ bgFrom: string; bgTo: string; accent: string }> = [
  { bgFrom: '#2C1D26', bgTo: '#161116', accent: '#F988B4' }, // Velvet Rose
  { bgFrom: '#23202E', bgTo: '#13121A', accent: '#C4B5FD' }, // Twilight Lilac
  { bgFrom: '#2C2220', bgTo: '#171313', accent: '#FDA4AF' }, // Warm Peach Satin
  { bgFrom: '#1D2530', bgTo: '#11151C', accent: '#93C5FD' }, // Midnight Pearl
  { bgFrom: '#2B1E29', bgTo: '#171117', accent: '#F4A6C8' }, // Sakura Dusk
  { bgFrom: '#222629', bgTo: '#141618', accent: '#E5B8D0' }, // Obsidian Champagne
  { bgFrom: '#29202B', bgTo: '#161218', accent: '#E9A8F2' }, // Orchid Mist
  { bgFrom: '#281F23', bgTo: '#161114', accent: '#FBCFE8' }, // Blush Noir
];

function hashString(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 31 + input.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

function getMonogram(title: string, artist: string): string {
  const cleanTitle = title.replace(/\(.*?\)/g, '').trim();
  const latinLetters = cleanTitle.match(/[A-Za-z0-9]+/g);
  if (latinLetters && latinLetters.length >= 2) {
    return `${latinLetters[0][0]}${latinLetters[1][0]}`.toUpperCase();
  }
  if (latinLetters && latinLetters[0].length >= 2) {
    return latinLetters[0].slice(0, 2).toUpperCase();
  }
  const firstChar = cleanTitle.slice(0, 1) || artist.slice(0, 1) || '♪';
  return firstChar;
}

export function getGeneratedSleeve(song: Pick<Song, 'id' | 'title' | 'artist'>): GeneratedSleevePalette {
  const seed = hashString(song.id || song.title);
  const palette = SLEEVE_PALETTES[seed % SLEEVE_PALETTES.length];
  return {
    ...palette,
    monogram: getMonogram(song.title, song.artist),
    variant: seed % 3,
  };
}

export function getSongCoverImage(song: Song, preferLarge = false): string | null {
  if (song.coverUrl?.trim()) return song.coverUrl.trim();
  const yt = extractYouTubeMeta(song.youtubeUrl);
  if (!yt) return null;
  return preferLarge ? yt.hqThumbnailUrl : yt.thumbnailUrl;
}
