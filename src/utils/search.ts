import { getChoseong } from 'es-hangul';
import type { PlaylistFilter, Song, SortOption } from '../types/songbook';

const CHOSEONG_REGEX = /^[ㄱ-ㅎ\s]+$/;

function normalize(text: string): string {
  return text.toLowerCase().replace(/\s+/g, '');
}

export function isSongNew(song: Song, withinDays = 14): boolean {
  if (song.isNew) return true;
  if (!song.addedAt) return false;
  const added = Date.parse(song.addedAt);
  if (Number.isNaN(added)) return false;
  const diffDays = (Date.now() - added) / (1000 * 60 * 60 * 24);
  return diffDays >= 0 && diffDays <= withinDays;
}

export function matchesSearch(song: Song, rawQuery: string): boolean {
  const trimmed = rawQuery.trim();
  if (!trimmed) return true;

  const queryNorm = normalize(trimmed);
  const fields = [
    song.title,
    song.artist,
    ...(song.aliases ?? []),
    ...song.genres,
    ...(song.moods ?? []),
    song.note ?? '',
  ];

  // Standard substring match across all normalized fields
  for (const field of fields) {
    if (!field) continue;
    if (normalize(field).includes(queryNorm)) {
      return true;
    }
  }

  // Korean initial consonant (초성) search: e.g., "ㅂㅍㅈ" -> "밤편지", "ㅅㄱㅇㅈㅍㅅ" -> "사건의 지평선"
  if (CHOSEONG_REGEX.test(trimmed)) {
    const queryChoseong = trimmed.replace(/\s+/g, '');
    for (const field of fields) {
      if (!field) continue;
      const fieldChoseong = getChoseong(field).replace(/\s+/g, '');
      if (fieldChoseong.includes(queryChoseong)) {
        return true;
      }
    }
  }

  return false;
}

export function matchesPlaylistFilter(song: Song, filter: PlaylistFilter): boolean {
  if (filter.language && song.language !== filter.language) return false;
  if (filter.genre && !song.genres.includes(filter.genre)) return false;
  if (filter.genres && filter.genres.length > 0 && !filter.genres.some((g) => song.genres.includes(g))) {
    return false;
  }
  if (filter.mood && !(song.moods ?? []).includes(filter.mood)) return false;
  if (filter.status && song.status !== filter.status) return false;
  if (filter.minPrice !== undefined && (song.price ?? 0) < filter.minPrice) return false;
  if (filter.isRecommended && !song.isRecommended) return false;
  if (filter.isNew && !isSongNew(song)) return false;
  if (filter.hasYoutube && !song.youtubeUrl?.trim()) return false;
  if (filter.hasMr && !song.mrUrl?.trim()) return false;
  return true;
}

export function sortSongs(songs: Song[], sortBy: SortOption): Song[] {
  const copy = [...songs];
  switch (sortBy) {
    case 'recommended':
      return copy.sort((a, b) => {
        // Newly added songs appear first so both streamer and viewers immediately see fresh additions
        const newDiff = Number(isSongNew(b)) - Number(isSongNew(a));
        if (newDiff !== 0) return newDiff;
        if (isSongNew(a) && isSongNew(b)) {
          const dateA = a.addedAt ?? '0000-00-00';
          const dateB = b.addedAt ?? '0000-00-00';
          if (dateA !== dateB) return dateB.localeCompare(dateA);
          return 0; // Keep insertion order (most recently added on top)
        }
        const recDiff = Number(Boolean(b.isRecommended)) - Number(Boolean(a.isRecommended));
        if (recDiff !== 0) return recDiff;
        return a.title.localeCompare(b.title, 'ko-KR');
      });
    case 'newest':
      return copy.sort((a, b) => {
        const dateA = a.addedAt ?? '0000-00-00';
        const dateB = b.addedAt ?? '0000-00-00';
        if (dateA !== dateB) return dateB.localeCompare(dateA);
        const newDiff = Number(isSongNew(b)) - Number(isSongNew(a));
        if (newDiff !== 0) return newDiff;
        return 0;
      });
    case 'artist':
      return copy.sort((a, b) => {
        const artistDiff = a.artist.localeCompare(b.artist, 'ko-KR');
        if (artistDiff !== 0) return artistDiff;
        return a.title.localeCompare(b.title, 'ko-KR');
      });
    case 'title':
    default:
      return copy.sort((a, b) => a.title.localeCompare(b.title, 'ko-KR'));
  }
}

export function slugifyId(artist: string, title: string): string {
  const base = `${artist}-${title}`
    .toLowerCase()
    .replace(/[^a-z0-9가-힣ぁ-ゔァ-ヴー々〆〤]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  const rand = Math.random().toString(36).slice(2, 6);
  return base ? `${base}-${rand}` : `song-${Date.now().toString(36)}`;
}
