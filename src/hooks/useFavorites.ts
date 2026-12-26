import { useCallback, useEffect, useState } from 'react';

const FAVORITES_KEY = 'vtuber_songbook_favorites_v1';

export function useFavorites() {
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(FAVORITES_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(favoriteIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [favoriteIds]);

  const toggleFavorite = useCallback((songId: string) => {
    setFavoriteIds((prev) =>
      prev.includes(songId) ? prev.filter((id) => id !== songId) : [songId, ...prev],
    );
  }, []);

  const isFavorite = useCallback((songId: string) => favoriteIds.includes(songId), [favoriteIds]);

  return { favoriteIds, toggleFavorite, isFavorite };
}
