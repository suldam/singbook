import { useCallback, useEffect, useState } from 'react';
import type { Song, VtuberProfile } from '../types/songbook';

interface SongbookDataState {
  profile: VtuberProfile | null;
  songs: Song[];
  loading: boolean;
  error: string | null;
  hasLocalDraft: boolean;
}

const DRAFT_SONGS_KEY = 'vtuber_songbook_draft_songs_v1';
const DRAFT_PROFILE_KEY = 'vtuber_songbook_draft_profile_v1';

export function useSongbookData() {
  const [state, setState] = useState<SongbookDataState>({
    profile: null,
    songs: [],
    loading: true,
    error: null,
    hasLocalDraft: false,
  });

  const loadData = useCallback(async (ignoreDraft = false) => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const bust = Date.now();
      const [profileRes, songsRes] = await Promise.all([
        fetch(`./data/profile.json?v=${bust}`, { cache: 'no-store' }),
        fetch(`./data/songs.json?v=${bust}`, { cache: 'no-store' }),
      ]);

      if (!profileRes.ok) throw new Error(`profile.json을 불러오지 못했습니다 (${profileRes.status})`);
      if (!songsRes.ok) throw new Error(`songs.json을 불러오지 못했습니다 (${songsRes.status})`);

      const remoteProfile = (await profileRes.json()) as VtuberProfile;
      const remoteSongs = (await songsRes.json()) as Song[];

      if (!ignoreDraft) {
        const draftSongsRaw = localStorage.getItem(DRAFT_SONGS_KEY);
        const draftProfileRaw = localStorage.getItem(DRAFT_PROFILE_KEY);
        if (draftSongsRaw || draftProfileRaw) {
          try {
            const parsedSongs = draftSongsRaw ? (JSON.parse(draftSongsRaw) as Song[]) : remoteSongs;
            const parsedProfile = draftProfileRaw
              ? (JSON.parse(draftProfileRaw) as VtuberProfile)
              : remoteProfile;
            setState({
              profile: parsedProfile,
              songs: parsedSongs,
              loading: false,
              error: null,
              hasLocalDraft: true,
            });
            return;
          } catch {
            localStorage.removeItem(DRAFT_SONGS_KEY);
            localStorage.removeItem(DRAFT_PROFILE_KEY);
          }
        }
      }

      setState({
        profile: remoteProfile,
        songs: remoteSongs,
        loading: false,
        error: null,
        hasLocalDraft: false,
      });
    } catch (err) {
      setState({
        profile: null,
        songs: [],
        loading: false,
        error: err instanceof Error ? err.message : '데이터를 불러오는 중 오류가 발생했습니다.',
        hasLocalDraft: false,
      });
    }
  }, []);

  useEffect(() => {
    void loadData(false);
  }, [loadData]);

  const saveDraft = useCallback((nextProfile: VtuberProfile, nextSongs: Song[]) => {
    localStorage.setItem(DRAFT_PROFILE_KEY, JSON.stringify(nextProfile));
    localStorage.setItem(DRAFT_SONGS_KEY, JSON.stringify(nextSongs));
    setState({
      profile: nextProfile,
      songs: nextSongs,
      loading: false,
      error: null,
      hasLocalDraft: true,
    });
  }, []);

  const clearDraft = useCallback(async () => {
    localStorage.removeItem(DRAFT_PROFILE_KEY);
    localStorage.removeItem(DRAFT_SONGS_KEY);
    await loadData(true);
  }, [loadData]);

  const markPublished = useCallback(() => {
    localStorage.removeItem(DRAFT_PROFILE_KEY);
    localStorage.removeItem(DRAFT_SONGS_KEY);
    setState((prev) => ({
      ...prev,
      hasLocalDraft: false,
    }));
  }, []);

  return {
    ...state,
    reload: loadData,
    saveDraft,
    clearDraft,
    markPublished,
  };
}
