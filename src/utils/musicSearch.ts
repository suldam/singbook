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

function upscaleArtwork(url?: string): string {
  if (!url) return '';
  return url.replace(/\d+x\d+bb(\.\w+)$/i, '600x600bb$1');
}

function mapGenreToKorean(rawGenre?: string, store?: 'US' | 'JP'): string {
  const g = (rawGenre ?? '').toLowerCase();
  if (g.includes('k-pop') || g.includes('korean')) return 'K-POP';
  if (g.includes('j-pop') || g.includes('kayokyoku')) return 'J-POP';
  if (g.includes('anime')) return '애니송';
  if (g.includes('ballad')) return '발라드';
  if (g.includes('rock') || g.includes('alternative')) return '록';
  if (g.includes('r&b') || g.includes('soul')) return 'R&B';
  if (g.includes('jazz')) return '재즈';
  if (g.includes('indie')) return '인디';
  if (g.includes('electronic') || g.includes('dance')) return '일렉트로닉';
  if (g.includes('soundtrack')) return 'OST';
  if (g.includes('pop')) return store === 'JP' ? 'J-POP' : '팝';
  return rawGenre?.trim() || '기타';
}

function inferLanguage(title: string, artist: string, genre: string, store: 'US' | 'JP'): SongLanguage {
  const combined = `${title} ${artist}`;
  if (/[ぁ-ゔァ-ヴー]/.test(combined) || genre === 'J-POP' || genre === '애니송') return 'JP';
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

function fetchItunesJsonp(url: string): Promise<{ results?: RawItunesTrack[] }> {
  return new Promise((resolve, reject) => {
    const callbackName = `__itunesCb_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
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

    win[callbackName] = (data: { results?: RawItunesTrack[] }) => {
      window.clearTimeout(timer);
      cleanup();
      resolve(data);
    };

    script.onerror = () => {
      window.clearTimeout(timer);
      cleanup();
      reject(new Error('앨범 검색 서버에 연결하지 못했습니다.'));
    };

    script.src = `${url}&callback=${callbackName}`;
    document.head.appendChild(script);
  });
}

async function querySingleStore(
  cleanQuery: string,
  store: 'US' | 'JP',
  limit: number,
): Promise<MusicSearchCandidate[]> {
  // Note: Apple iTunes Search API does not index music under country=KR.
  // US and JP catalogs index Korean (Hangul), Japanese, and global tracks with official 600x600 art.
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(cleanQuery)}&media=music&entity=song&country=${store}&limit=${limit}`;

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as { results?: RawItunesTrack[] };
    return parseItunesResults(data.results ?? [], store);
  } catch {
    const data = await fetchItunesJsonp(url);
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

/**
 * Searches official Apple iTunes catalog (free, no API key required).
 * In 'ALL' mode, queries US and JP stores in parallel so Korean, Japanese, and global songs
 * all return crisp 600x600 official album artwork on the first try.
 */
export async function searchMusicMetadata(
  query: string,
  country: MusicSearchCountry = 'ALL',
  limit = 8,
): Promise<MusicSearchCandidate[]> {
  const clean = query.trim();
  if (!clean) return [];

  if (country === 'ALL') {
    const isJapanese = /[ぁ-ゔァ-ヴー]/.test(clean);
    const primary: 'US' | 'JP' = isJapanese ? 'JP' : 'US';
    const secondary: 'US' | 'JP' = isJapanese ? 'US' : 'JP';

    const [a, b] = await Promise.allSettled([
      querySingleStore(clean, primary, limit),
      querySingleStore(clean, secondary, Math.min(4, limit)),
    ]);

    const merged = [
      ...(a.status === 'fulfilled' ? a.value : []),
      ...(b.status === 'fulfilled' ? b.value : []),
    ];
    return dedupeCandidates(merged).slice(0, limit);
  }

  return dedupeCandidates(await querySingleStore(clean, country, limit));
}

export async function findBestCoverForSong(
  title: string,
  artist: string,
  language: SongLanguage,
): Promise<MusicSearchCandidate | null> {
  const store: 'US' | 'JP' = language === 'JP' ? 'JP' : 'US';
  const cleanTitle = title.replace(/\(.*?\)/g, '').trim();
  const cleanArtist = artist.replace(/\(.*?\)/g, '').trim();

  const queries = [
    `${cleanTitle} ${cleanArtist}`.trim(),
    cleanTitle,
  ];

  for (const q of queries) {
    if (!q) continue;
    const hits = await querySingleStore(q, store, 3);
    if (hits.length > 0) return hits[0];
  }

  const altStore: 'US' | 'JP' = store === 'JP' ? 'US' : 'JP';
  const fallback = await querySingleStore(cleanTitle, altStore, 3);
  return fallback[0] ?? null;
}
