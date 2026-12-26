export interface NormalizedMusicCandidate {
  trackId: number;
  title: string;
  artist: string;
  album: string;
  coverUrl: string;
  previewUrl?: string;
  genre: string;
  language: 'KR' | 'JP' | 'EN' | 'ETC';
  releaseYear?: string;
  source?: 'vibe' | 'melon' | 'itunes';
}

const REQUEST_HEADERS: Record<string, string> = {
  Accept: 'application/json',
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
};

function decodeHtmlEntities(input: string): string {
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

function mapKoreanGenre(raw?: string, language?: 'KR' | 'JP' | 'EN' | 'ETC'): string {
  const g = (raw ?? '').toLowerCase();
  if (g.includes('j-팝') || g.includes('j-pop') || g.includes('j-락') || g.includes('일본')) return 'J-POP';
  if (g.includes('애니') || g.includes('anime')) return 'J-POP';
  if (g.includes('랩') || g.includes('힙합') || g.includes('hip-hop') || g.includes('rap')) return '랩/힙합';
  if (g.includes('발라드') || g.includes('ballad')) return '발라드';
  if (g.includes('인디') || g.includes('indie') || g.includes('포크')) return '인디';
  if (g.includes('r&b') || g.includes('알앤비') || g.includes('소울') || g.includes('soul')) return 'R&B';
  if (g.includes('재즈') || g.includes('jazz')) return '재즈';
  if (g.includes('ost') || g.includes('사운드트랙') || g.includes('드라마') || g.includes('영화')) return 'OST';
  if (g.includes('댄스') || g.includes('k-pop') || g.includes('아이돌')) return 'K-POP';
  if (g.includes('록') || g.includes('락') || g.includes('rock') || g.includes('밴드')) {
    return language === 'JP' ? 'J-POP' : 'K-POP';
  }
  if (g.includes('pop') || g.includes('팝')) {
    if (language === 'JP') return 'J-POP';
    if (language === 'KR') return 'K-POP';
    return 'POP';
  }
  if (language === 'JP') return 'J-POP';
  if (language === 'KR') return 'K-POP';
  return 'POP';
}

function inferSongLanguage(
  title: string,
  artist: string,
  rawGenre?: string,
  isOversea?: boolean,
): 'KR' | 'JP' | 'EN' | 'ETC' {
  const g = (rawGenre ?? '').toLowerCase();
  const text = `${title} ${artist}`;
  if (
    /[ぁ-ゔァ-ヴー]/.test(text) ||
    /[\u4E00-\u9FFF]/.test(text) ||
    g.includes('j-팝') ||
    g.includes('j-락') ||
    g.includes('j-pop') ||
    g.includes('일본') ||
    g.includes('애니')
  ) {
    return 'JP';
  }
  if (/[가-힣]/.test(text) || isOversea === false || g.includes('k-pop') || g.includes('국내')) {
    return 'KR';
  }
  return 'EN';
}

function isInstrumentalTitle(title: string): boolean {
  return /\(\s*(inst\.?|mr|instrumental|off vocal|karaoke)\s*\)|\binst\.\b/i.test(title);
}

interface VibeTrack {
  trackId?: number;
  trackTitle?: string;
  isOversea?: boolean;
  artists?: Array<{ artistName?: string; genreNames?: string }>;
  album?: {
    albumTitle?: string;
    releaseDate?: string;
    imageUrl?: string;
  };
}

interface VibeResponse {
  response?: {
    result?: {
      trackResult?: {
        tracks?: VibeTrack[];
      };
    };
  };
}

async function fetchVibeTracks(query: string, limit: number): Promise<NormalizedMusicCandidate[]> {
  try {
    const url = `https://apis.naver.com/vibeWeb/musicapiweb/v4/searchall?query=${encodeURIComponent(query)}`;
    const res = await fetch(url, { headers: REQUEST_HEADERS });
    if (!res.ok) return [];
    const data = (await res.json()) as VibeResponse;
    const tracks = data.response?.result?.trackResult?.tracks ?? [];

    const out: NormalizedMusicCandidate[] = [];
    for (const t of tracks) {
      const title = decodeHtmlEntities(t.trackTitle ?? '');
      const artistList = (t.artists ?? [])
        .map((a) => decodeHtmlEntities(a.artistName ?? ''))
        .filter(Boolean);
      const artist = artistList.join(', ');
      if (!title || !artist) continue;

      const rawGenre = t.artists?.[0]?.genreNames ?? '';
      const language = inferSongLanguage(title, artist, rawGenre, t.isOversea);
      const rawCover = t.album?.imageUrl ?? '';
      const coverUrl = rawCover
        ? rawCover.replace(/type=r\d+\w*/i, 'type=r480Fll')
        : '';

      out.push({
        trackId: t.trackId ?? Math.floor(Math.random() * 1e9),
        title,
        artist,
        album: decodeHtmlEntities(t.album?.albumTitle ?? ''),
        coverUrl,
        genre: mapKoreanGenre(rawGenre, language),
        language,
        releaseYear: t.album?.releaseDate?.slice(0, 4),
        source: 'vibe',
      });
    }

    // Prefer original vocal versions over (Inst.)
    out.sort((a, b) => Number(isInstrumentalTitle(a.title)) - Number(isInstrumentalTitle(b.title)));
    return out.slice(0, limit);
  } catch {
    return [];
  }
}

interface MelonSong {
  SONGID?: string;
  SONGNAME?: string;
  ARTISTNAME?: string;
  ALBUMNAME?: string;
  ALBUMIMG?: string;
}

interface MelonResponse {
  SONGCONTENTS?: MelonSong[];
}

async function fetchMelonTracks(query: string, limit: number): Promise<NormalizedMusicCandidate[]> {
  try {
    const url = `https://www.melon.com/search/keyword/index.json?query=${encodeURIComponent(query)}`;
    const res = await fetch(url, { headers: REQUEST_HEADERS });
    if (!res.ok) return [];
    const data = (await res.json()) as MelonResponse;
    const songs = data.SONGCONTENTS ?? [];

    const out: NormalizedMusicCandidate[] = [];
    for (const s of songs) {
      const title = decodeHtmlEntities(s.SONGNAME ?? '');
      const artist = decodeHtmlEntities(s.ARTISTNAME ?? '');
      if (!title || !artist) continue;

      const rawImg = s.ALBUMIMG ?? '';
      const coverUrl = rawImg ? rawImg.replace(/\/melon\/resize\/\d+/i, '/melon/resize/500') : '';
      const language = inferSongLanguage(title, artist);

      out.push({
        trackId: Number(s.SONGID) || Math.floor(Math.random() * 1e9),
        title,
        artist,
        album: decodeHtmlEntities(s.ALBUMNAME ?? ''),
        coverUrl,
        genre: mapKoreanGenre('', language),
        language,
        source: 'melon',
      });
    }

    out.sort((a, b) => Number(isInstrumentalTitle(a.title)) - Number(isInstrumentalTitle(b.title)));
    return out.slice(0, limit);
  } catch {
    return [];
  }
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

async function fetchItunesStore(
  query: string,
  store: 'JP' | 'US',
  limit: number,
): Promise<NormalizedMusicCandidate[]> {
  try {
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=music&entity=song&country=${store}&limit=${limit}`;
    const res = await fetch(url, { headers: REQUEST_HEADERS });
    if (!res.ok) return [];
    const data = (await res.json()) as { results?: RawItunesTrack[] };
    const out: NormalizedMusicCandidate[] = [];

    for (const item of data.results ?? []) {
      const title = item.trackName?.trim() ?? '';
      const artist = item.artistName?.trim() ?? '';
      const rawArt = item.artworkUrl100 ?? item.artworkUrl60 ?? '';
      if (!title || !artist || !rawArt) continue;
      const coverUrl = rawArt.replace(/\d+x\d+bb(\.\w+)$/i, '600x600bb$1');
      const language = inferSongLanguage(
        title,
        artist,
        item.primaryGenreName,
        store === 'US' ? undefined : true,
      );
      const effectiveLang =
        language === 'EN' && store === 'JP' && /[ぁ-ゔァ-ヴー\u4E00-\u9FFF]/.test(`${title} ${artist}`)
          ? 'JP'
          : language;

      out.push({
        trackId: item.trackId ?? Math.floor(Math.random() * 1e9),
        title,
        artist,
        album: item.collectionName ?? '',
        coverUrl,
        previewUrl: item.previewUrl,
        genre: mapKoreanGenre(item.primaryGenreName, effectiveLang),
        language: effectiveLang,
        releaseYear: item.releaseDate?.slice(0, 4),
        source: 'itunes',
      });
    }

    return out;
  } catch {
    return [];
  }
}

function normalizeForDedupe(text: string): string {
  return text
    .toLowerCase()
    .replace(/\(.*?\)/g, '')
    .replace(/[\s\-_'"`.,!?·]/g, '');
}

function dedupeTracks(items: NormalizedMusicCandidate[]): NormalizedMusicCandidate[] {
  const seen = new Set<string>();
  const out: NormalizedMusicCandidate[] = [];

  for (const item of items) {
    if (!item.coverUrl) continue;
    const key = `${normalizeForDedupe(item.title)}::${normalizeForDedupe(item.artist).slice(0, 12)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}

/**
 * Combined server-side music search optimized for Korean VTubers:
 * - NAVER VIBE + Melon return authentic Korean titles AND find Japanese songs searched in Korean or Japanese.
 * - iTunes JP/US fills in indie/Vocaloid/VTuber/global tracks when Korean stores have few matches.
 */
export async function searchKoreanAndJapaneseMusic(
  rawQuery: string,
  limit = 8,
): Promise<NormalizedMusicCandidate[]> {
  const query = rawQuery.trim();
  if (!query) return [];

  const hasJapaneseChars = /[ぁ-ゔァ-ヴー\u4E00-\u9FFF]/.test(query);
  const hasHangul = /[가-힣]/.test(query);

  const tasks: Array<Promise<NormalizedMusicCandidate[]>> = [
    fetchVibeTracks(query, limit),
    fetchMelonTracks(query, limit),
  ];

  // Always include iTunes JP for Japanese queries (or as backup for niche JP/Vocaloid tracks)
  if (hasJapaneseChars || !hasHangul) {
    tasks.push(fetchItunesStore(query, 'JP', limit));
    if (!hasJapaneseChars) {
      tasks.push(fetchItunesStore(query, 'US', Math.min(4, limit)));
    }
  }

  const settled = await Promise.all(tasks);
  let merged = dedupeTracks(settled.flat());

  // If Hangul query still returned few hits (e.g., niche cover/indie), supplement with iTunes JP+US
  if (merged.length < 3 && hasHangul) {
    const [jpHits, usHits] = await Promise.all([
      fetchItunesStore(query, 'JP', 4),
      fetchItunesStore(query, 'US', 4),
    ]);
    merged = dedupeTracks([...merged, ...jpHits, ...usHits]);
  }

  // Keep unique trackId values across mixed sources so React keys never collide
  const usedIds = new Set<number>();
  return merged.slice(0, limit).map((item, idx) => {
    let tid = item.trackId;
    while (usedIds.has(tid)) {
      tid = tid * 31 + idx + 1;
    }
    usedIds.add(tid);
    return tid === item.trackId ? item : { ...item, trackId: tid };
  });
}
