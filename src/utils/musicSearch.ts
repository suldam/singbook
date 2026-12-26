import type { SongLanguage } from '../types/songbook';

export type MusicSearchCountry = 'ALL' | 'US' | 'JP';

export interface MusicSearchCandidate {
  trackId: number;
  title: string;
  artist: string;
  album: string;
  coverUrl: string;
  previewUrl?: string;
  genre: string;
  language: SongLanguage;
  releaseYear?: string;
}

interface RawItunesTrack {
  trackId?: number;
  trackName?: string;
  artistName?: string;
  collectionName?: string;
  artworkUrl100?: string;
  artworkUrl60?: string;
  previewUrl?: string;
  primaryGenreName?: string;
  releaseDate?: string;
}

interface RawMelonSong {
  SONGID?: string;
  SONGNAME?: string;
  ARTISTNAME?: string;
  ALBUMNAME?: string;
  ALBUMIMG?: string;
}

function upscaleArtwork(url?: string): string {
  if (!url) return '';
  return url.replace(/\d+x\d+bb(\.\w+)$/i, '600x600bb$1');
}

function decodeHtml(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\u00a0/g, ' ')
    .trim();
}

function mapGenreToKorean(rawGenre?: string, store?: 'US' | 'JP'): string {
  const g = (rawGenre ?? '').toLowerCase();
  if (g.includes('k-pop') || g.includes('korean')) return 'K-POP';
  if (g.includes('j-pop') || g.includes('kayokyoku') || g.includes('anime')) return 'J-POP';
  if (g.includes('hip-hop') || g.includes('rap')) return '랩/힙합';
  if (g.includes('ballad')) return '발라드';
  if (g.includes('r&b') || g.includes('soul')) return 'R&B';
  if (g.includes('jazz')) return '재즈';
  if (g.includes('indie')) return '인디';
  if (g.includes('soundtrack')) return 'OST';
  if (g.includes('rock') || g.includes('alternative')) return store === 'JP' ? 'J-POP' : 'K-POP';
  if (g.includes('pop')) return store === 'JP' ? 'J-POP' : 'POP';
  return rawGenre?.trim() || '기타';
}

function inferLanguage(title: string, artist: string, genre: string, store?: 'US' | 'JP'): SongLanguage {
  const combined = `${title} ${artist}`;
  if (/[ぁ-ゔァ-ヴー\u4E00-\u9FFF]/.test(combined) || genre === 'J-POP') return 'JP';
  if (/[가-힣]/.test(combined) || genre === 'K-POP') return 'KR';
  if (store === 'JP') return 'JP';
  return 'EN';
}

function parseItunesResults(
  rawResults: RawItunesTrack[],
  store: 'US' | 'JP',
): MusicSearchCandidate[] {
  const list: MusicSearchCandidate[] = [];

  for (const item of rawResults) {
    if (!item.trackName || !item.artistName) continue;
    const cover = upscaleArtwork(item.artworkUrl100 ?? item.artworkUrl60);
    if (!cover) continue;

    const genre = mapGenreToKorean(item.primaryGenreName, store);
    list.push({
      trackId: item.trackId ?? Math.floor(Math.random() * 1e9),
      title: item.trackName,
      artist: item.artistName,
      album: item.collectionName ?? '',
      coverUrl: cover,
      previewUrl: item.previewUrl,
      genre,
      language: inferLanguage(item.trackName, item.artistName, genre, store),
      releaseYear: item.releaseDate?.slice(0, 4),
    });
  }

  return list;
}

function fetchJsonp<T>(url: string, callbackParam = 'callback'): Promise<T> {
  return new Promise((resolve, reject) => {
    const callbackName = `__musicCb_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const script = document.createElement('script');
    const win = window as unknown as Record<string, unknown>;

    const cleanup = () => {
      delete win[callbackName];
      if (script.parentNode) script.parentNode.removeChild(script);
    };

    const timer = window.setTimeout(() => {
      cleanup();
      reject(new Error('앨범 검색 응답 시간이 초과되었습니다.'));
    }, 8000);

    win[callbackName] = (data: T) => {
      window.clearTimeout(timer);
      cleanup();
      resolve(data);
    };

    script.onerror = () => {
      window.clearTimeout(timer);
      cleanup();
      reject(new Error('앨범 검색 서버에 연결하지 못했습니다.'));
    };

    const sep = url.includes('?') ? '&' : '?';
    script.src = `${url}${sep}${callbackParam}=${callbackName}`;
    document.head.appendChild(script);
  });
}

async function queryMelonJsonp(cleanQuery: string, limit: number): Promise<MusicSearchCandidate[]> {
  try {
    const url = `https://www.melon.com/search/keyword/index.json?query=${encodeURIComponent(cleanQuery)}`;
    const data = await fetchJsonp<{ SONGCONTENTS?: RawMelonSong[] }>(url, 'jscallback');
    const out: MusicSearchCandidate[] = [];
    for (const s of data.SONGCONTENTS ?? []) {
      const title = decodeHtml(s.SONGNAME ?? '');
      const artist = decodeHtml(s.ARTISTNAME ?? '');
      const coverUrl = (s.ALBUMIMG ?? '').replace(/\/melon\/resize\/\d+/i, '/melon/resize/500');
      if (!title || !artist || !coverUrl) continue;
      const language = inferLanguage(title, artist, '');
      out.push({
        trackId: Number(s.SONGID) || Math.floor(Math.random() * 1e9),
        title,
        artist,
        album: decodeHtml(s.ALBUMNAME ?? ''),
        coverUrl,
        genre: language === 'JP' ? 'J-POP' : language === 'KR' ? 'K-POP' : 'POP',
        language,
      });
    }
    return out.slice(0, limit);
  } catch {
    return [];
  }
}

async function querySingleItunesStore(
  cleanQuery: string,
  store: 'US' | 'JP',
  limit: number,
): Promise<MusicSearchCandidate[]> {
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(cleanQuery)}&media=music&entity=song&country=${store}&limit=${limit}`;

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as { results?: RawItunesTrack[] };
    return parseItunesResults(data.results ?? [], store);
  } catch {
    const data = await fetchJsonp<{ results?: RawItunesTrack[] }>(url, 'callback');
    return parseItunesResults(data.results ?? [], store);
  }
}

function dedupeCandidates(items: MusicSearchCandidate[]): MusicSearchCandidate[] {
  const seenKeys = new Set<string>();
  const seenIds = new Set<number>();
  const out: MusicSearchCandidate[] = [];
  for (const item of items) {
    const key = `${item.title.toLowerCase()}::${item.artist.toLowerCase()}`;
    if (seenKeys.has(key) || seenIds.has(item.trackId)) continue;
    seenKeys.add(key);
    seenIds.add(item.trackId);
    out.push(item);
  }
  return out;
}

async function queryServerMusicProxy(
  cleanQuery: string,
  limit: number,
): Promise<MusicSearchCandidate[] | null> {
  try {
    const res = await fetch(
      `/api/music-search?q=${encodeURIComponent(cleanQuery)}&limit=${limit}`,
      { cache: 'no-store' },
    );
    const contentType = res.headers.get('content-type') ?? '';
    if (!res.ok || !contentType.includes('application/json')) return null;
    const data = (await res.json()) as { results?: MusicSearchCandidate[] };
    return Array.isArray(data.results) ? data.results : null;
  } catch {
    return null;
  }
}

/**
 * Searches Korean + Japanese + Global official music catalogs:
 * 1) Uses `/api/music-search` (NAVER VIBE + Melon + iTunes JP/US) on Cloudflare Pages & localhost
 *    so Korean songs return real Korean titles and Japanese songs are found whether typed in Korean or Japanese.
 * 2) Falls back cleanly to Melon JSONP + iTunes JP/US directly in the browser on static GitHub Pages.
 */
export async function searchMusicMetadata(
  query: string,
  country: MusicSearchCountry = 'ALL',
  limit = 8,
): Promise<MusicSearchCandidate[]> {
  const clean = query.trim();
  if (!clean) return [];

  if (country === 'ALL') {
    const proxyHits = await queryServerMusicProxy(clean, limit);
    if (proxyHits && proxyHits.length > 0) {
      return dedupeCandidates(proxyHits).slice(0, limit);
    }

    // Static fallback (e.g., GitHub Pages without Functions): Melon JSONP + iTunes JP & US
    const hasJapanese = /[ぁ-ゔァ-ヴー\u4E00-\u9FFF]/.test(clean);
    const hasHangul = /[가-힣]/.test(clean);

    const [melonRes, jpRes, usRes] = await Promise.allSettled([
      queryMelonJsonp(clean, limit),
      querySingleItunesStore(clean, 'JP', limit),
      querySingleItunesStore(clean, 'US', Math.min(4, limit)),
    ]);

    const melon = melonRes.status === 'fulfilled' ? melonRes.value : [];
    const jp = jpRes.status === 'fulfilled' ? jpRes.value : [];
    const us = usRes.status === 'fulfilled' ? usRes.value : [];

    const ordered = hasJapanese
      ? [...jp, ...melon, ...us]
      : hasHangul
        ? [...melon, ...jp, ...us]
        : [...melon, ...us, ...jp];

    return dedupeCandidates(ordered).slice(0, limit);
  }

  return dedupeCandidates(await querySingleItunesStore(clean, country, limit));
}

export async function findBestCoverForSong(
  title: string,
  artist: string,
  language: SongLanguage,
): Promise<MusicSearchCandidate | null> {
  const cleanTitle = title.replace(/\(.*?\)/g, '').trim();
  const cleanArtist = artist.replace(/\(.*?\)/g, '').trim();

  const combined = `${cleanTitle} ${cleanArtist}`.trim();
  if (combined) {
    const proxyHits = await queryServerMusicProxy(combined, 3);
    if (proxyHits && proxyHits.length > 0) return proxyHits[0];
  }

  const store: 'US' | 'JP' = language === 'JP' ? 'JP' : 'US';
  for (const q of [combined, cleanTitle]) {
    if (!q) continue;
    const hits = await querySingleItunesStore(q, store, 3);
    if (hits.length > 0) return hits[0];
  }

  const altStore: 'US' | 'JP' = store === 'JP' ? 'US' : 'JP';
  const fallback = await querySingleItunesStore(cleanTitle, altStore, 3);
  return fallback[0] ?? null;
}
