import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  PorongiMood,
  Song,
  SongLanguage,
  SongStatus,
  SortOption,
  ThemeMode,
  VtuberProfile,
} from '../types/songbook';
import { copyTextToClipboard, formatCopyToast, formatRequestText } from '../utils/clipboard';
import { matchesPlaylistFilter, matchesSearch, sortSongs } from '../utils/search';
import { Toast } from '../components/common/Toast';
import { BottomActionBar } from '../components/layout/BottomActionBar';
import { DetailPanel } from '../components/layout/DetailPanel';
import { MobileNav } from '../components/layout/MobileNav';
import { Sidebar } from '../components/layout/Sidebar';
import { HeroBanner } from '../components/songbook/HeroBanner';
import { RandomPickerModal } from '../components/songbook/RandomPickerModal';
import { RulesModal } from '../components/songbook/RulesModal';
import { SearchFilterBar } from '../components/songbook/SearchFilterBar';
import { TrackTable } from '../components/songbook/TrackTable';
import { YoutubePreviewModal } from '../components/songbook/YoutubePreviewModal';

interface SongbookPageProps {
  profile: VtuberProfile;
  songs: Song[];
  mode: ThemeMode;
  hasLocalDraft: boolean;
  initialPlaylistId: string;
  initialQuery: string;
  favoriteIds: string[];
  isFavorite: (id: string) => boolean;
  onToggleFavorite: (id: string) => void;
  onToggleTheme: () => void;
  onUpdateUrlQuery: (updates: Record<string, string | null | undefined>) => void;
  onGoAdmin: () => void;
}

export function SongbookPage({
  profile,
  songs,
  mode,
  hasLocalDraft,
  initialPlaylistId,
  initialQuery,
  favoriteIds,
  isFavorite,
  onToggleFavorite,
  onToggleTheme,
  onUpdateUrlQuery,
  onGoAdmin,
}: SongbookPageProps) {
  const [activePlaylistId, setActivePlaylistId] = useState<string>(initialPlaylistId || 'all');
  const [query, setQuery] = useState<string>(initialQuery || '');
  const [languageFilter, setLanguageFilter] = useState<SongLanguage | 'ALL'>('ALL');
  const [statusFilter, setStatusFilter] = useState<SongStatus | 'ALL'>('ALL');
  const [moodFilter, setMoodFilter] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<SortOption>('recommended');

  const [selectedSongId, setSelectedSongId] = useState<string | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [activeFormatId, setActiveFormatId] = useState<string>(
    profile.requestFormats[0]?.id ?? 'chat',
  );
  const [copiedSongId, setCopiedSongId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; variant: 'copy' | 'info'; mood: PorongiMood } | null>(null);

  const [randomOpen, setRandomOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [previewSong, setPreviewSong] = useState<Song | null>(null);
  const [mobilePlaylistOpen, setMobilePlaylistOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const mainScrollRef = useRef<HTMLDivElement | null>(null);
  const boopIndexRef = useRef(0);
  const toastTimerRef = useRef<number | null>(null);
  const copiedTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string, variant: 'copy' | 'info' = 'copy', mood: PorongiMood = 'party') => {
    setToast({ message, variant, mood });
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2400);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
    };
  }, []);

  useEffect(() => {
    onUpdateUrlQuery({
      playlist: activePlaylistId === 'all' ? null : activePlaylistId,
      q: query.trim() || null,
    });
  }, [activePlaylistId, query, onUpdateUrlQuery]);

  const activePlaylist = useMemo(
    () => profile.playlists.find((p) => p.id === activePlaylistId) ?? null,
    [profile.playlists, activePlaylistId],
  );

  const isFavoritesView = activePlaylistId === 'favorites';

  const playlistCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const pl of profile.playlists) {
      counts[pl.id] = songs.filter((s) => matchesPlaylistFilter(s, pl.filter)).length;
    }
    return counts;
  }, [profile.playlists, songs]);

  const recommendedCount = useMemo(
    () => songs.filter((s) => s.isRecommended).length,
    [songs],
  );

  // Extract top moods or genres across current songbook for filter chips
  const availableMoods = useMemo(() => {
    const moodFreq = new Map<string, number>();
    for (const song of songs) {
      for (const mood of song.moods ?? []) {
        moodFreq.set(mood, (moodFreq.get(mood) ?? 0) + 1);
      }
    }
    if (moodFreq.size > 0) {
      return [...moodFreq.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8)
        .map(([mood]) => mood);
    }
    const genreFreq = new Map<string, number>();
    for (const song of songs) {
      for (const genre of song.genres) {
        genreFreq.set(genre, (genreFreq.get(genre) ?? 0) + 1);
      }
    }
    return [...genreFreq.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([genre]) => genre);
  }, [songs]);

  const filteredSongs = useMemo(() => {
    let list = songs;

    if (isFavoritesView) {
      const favSet = new Set(favoriteIds);
      list = list.filter((s) => favSet.has(s.id));
    } else if (activePlaylist) {
      list = list.filter((s) => matchesPlaylistFilter(s, activePlaylist.filter));
    }

    if (languageFilter !== 'ALL') {
      list = list.filter((s) => s.language === languageFilter);
    }
    if (statusFilter !== 'ALL') {
      list = list.filter((s) => s.status === statusFilter);
    }
    if (moodFilter) {
      list = list.filter(
        (s) => (s.moods ?? []).includes(moodFilter) || s.genres.includes(moodFilter),
      );
    }
    if (query.trim()) {
      list = list.filter((s) => matchesSearch(s, query));
    }

    return sortSongs(list, sortBy);
  }, [
    songs,
    isFavoritesView,
    favoriteIds,
    activePlaylist,
    languageFilter,
    statusFilter,
    moodFilter,
    query,
    sortBy,
  ]);

  const selectedSong = useMemo(
    () => songs.find((s) => s.id === selectedSongId) ?? null,
    [songs, selectedSongId],
  );

  const hasActiveFilters =
    Boolean(query.trim()) ||
    languageFilter !== 'ALL' ||
    statusFilter !== 'ALL' ||
    moodFilter !== null;

  const handleResetFilters = useCallback(() => {
    setQuery('');
    setLanguageFilter('ALL');
    setStatusFilter('ALL');
    setMoodFilter(null);
  }, []);

  const handleSelectPlaylist = useCallback((id: string) => {
    setActivePlaylistId(id);
    setLanguageFilter('ALL');
    setStatusFilter('ALL');
    setMoodFilter(null);
    mainScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleFocusSearch = useCallback(() => {
    searchInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    searchInputRef.current?.focus();
  }, []);

  const handleCopySong = useCallback(
    async (song: Song) => {
      const fmt =
        profile.requestFormats.find((f) => f.id === activeFormatId) ??
        profile.requestFormats[0] ?? {
          id: 'default',
          label: '신청',
          template: '!신청 {artist} - {title}',
        };
      const text = formatRequestText(song, fmt);
      const ok = await copyTextToClipboard(text);
      setSelectedSongId(song.id);

      if (ok) {
        setCopiedSongId(song.id);
        if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
        copiedTimerRef.current = window.setTimeout(() => setCopiedSongId(null), 1500);
        const reactionMood: PorongiMood = fmt.id === 'donate' ? 'cheese' : 'party';
        showToast(formatCopyToast(profile.copyToastTemplate, song, text), 'copy', reactionMood);
      } else {
        showToast('복사에 실패했어요. 직접 선택해서 복사해 주세요.', 'info', 'tears');
      }
    },
    [activeFormatId, profile.copyToastTemplate, profile.requestFormats, showToast],
  );

  const handleShareUrl = useCallback(async () => {
    const ok = await copyTextToClipboard(window.location.href);
    showToast(
      ok ? '현재 노래책 링크를 복사했어요' : '링크 복사에 실패했어요.',
      'info',
      ok ? 'idle' : 'tears',
    );
  }, [showToast]);

  const handleToggleFavoriteWithToast = useCallback(
    (songId: string) => {
      const wasFav = isFavorite(songId);
      onToggleFavorite(songId);
      if (!wasFav) {
        const target = songs.find((s) => s.id === songId);
        showToast(
          target ? `『${target.title}』 찜 목록에 담았어요` : '찜 목록에 담았어요',
          'info',
          'heart',
        );
      }
    },
    [isFavorite, onToggleFavorite, showToast, songs],
  );

  const handleSelectSong = useCallback((song: Song) => {
    setSelectedSongId(song.id);
    setDetailOpen(true);
  }, []);

  const handleBoopPorongi = useCallback(() => {
    const reactions: Array<{ msg: string; mood: PorongiMood }> = [
      { msg: '포롱~ 오늘도 듣고 싶은 노래 골라봐 ♪', mood: 'party' },
      { msg: '치즈 준비됐어? 포롱이 대기 중!', mood: 'cheese' },
      { msg: '설담 노래 듣고 푹 힐링하고 가 ♪', mood: 'heart' },
      { msg: '고르기 힘들면 랜덤 뽑기도 눌러봐!', mood: 'idle' },
    ];
    const item = reactions[boopIndexRef.current % reactions.length];
    boopIndexRef.current += 1;
    showToast(item.msg, 'info', item.mood);
  }, [showToast]);

  const poolLabel = isFavoritesView
    ? '내가 찜한 곡'
    : activePlaylist?.title ?? '전체 노래책';

  return (
    <div
      className="h-screen w-full flex flex-col overflow-hidden"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      {/* True Spotify 3-Panel Floating Shell on Pure Canvas */}
      <div className="flex-1 min-h-0 flex gap-2 p-0 lg:p-2 overflow-hidden">
        <Sidebar
          profile={profile}
          activePlaylistId={activePlaylistId}
          playlistCounts={playlistCounts}
          favoritesCount={favoriteIds.length}
          mode={mode}
          onSelectPlaylist={handleSelectPlaylist}
          onFocusSearch={handleFocusSearch}
          onToggleTheme={onToggleTheme}
          onOpenRules={() => setRulesOpen(true)}
        />

        {/* Center Viewport */}
        <main
          className="flex-1 min-w-0 min-h-0 flex flex-col lg:rounded-xl overflow-hidden"
          style={{
            backgroundColor: 'var(--bg-panel)',
            boxShadow: mode === 'light' ? '0 1px 2px rgba(0,0,0,0.04)' : undefined,
          }}
        >
          <div
            ref={mainScrollRef}
            onScroll={(e) => setIsScrolled(e.currentTarget.scrollTop > 180)}
            className="flex-1 overflow-y-auto overscroll-contain pb-20 lg:pb-0"
          >
            <HeroBanner
              profile={profile}
              activePlaylist={activePlaylist}
              isFavoritesView={isFavoritesView}
              playlistCounts={playlistCounts}
              totalCount={songs.length}
              filteredCount={filteredSongs.length}
              recommendedCount={recommendedCount}
              mode={mode}
              hasLocalDraft={hasLocalDraft}
              showQuickPicks={!hasActiveFilters}
              onSelectPlaylist={handleSelectPlaylist}
              onOpenRandom={() => setRandomOpen(true)}
              onOpenRules={() => setRulesOpen(true)}
              onShareUrl={handleShareUrl}
              onToggleTheme={onToggleTheme}
              onBoopPorongi={handleBoopPorongi}
              onGoAdmin={onGoAdmin}
            />

            <SearchFilterBar
              searchInputRef={searchInputRef}
              query={query}
              onQueryChange={setQuery}
              languageFilter={languageFilter}
              onLanguageChange={setLanguageFilter}
              statusFilter={statusFilter}
              onStatusChange={setStatusFilter}
              moodFilter={moodFilter}
              onMoodChange={setMoodFilter}
              availableMoods={availableMoods}
              sortBy={sortBy}
              onSortChange={setSortBy}
              mode={mode}
              elevated={isScrolled}
              hasActiveFilters={hasActiveFilters}
              onResetFilters={handleResetFilters}
            />

            <TrackTable
              songs={filteredSongs}
              playlistKey={activePlaylistId}
              selectedSongId={selectedSongId}
              copiedSongId={copiedSongId}
              mode={mode}
              compactDesktop={Boolean(detailOpen && selectedSong)}
              isFavorite={isFavorite}
              onSelectSong={handleSelectSong}
              onCopySong={handleCopySong}
              onToggleFavorite={handleToggleFavoriteWithToast}
              onPreviewYoutube={(song) => setPreviewSong(song)}
              onMoodClick={(mood) => setMoodFilter((prev) => (prev === mood ? null : mood))}
              onResetFilters={handleResetFilters}
            />
          </div>
        </main>

        {/* Right Detail Panel */}
        {detailOpen && selectedSong && (
          <DetailPanel
            profile={profile}
            song={selectedSong}
            requestFormats={profile.requestFormats}
            activeFormatId={activeFormatId}
            copied={copiedSongId === selectedSong.id}
            isFavorite={isFavorite(selectedSong.id)}
            mode={mode}
            onSelectFormat={setActiveFormatId}
            onCopy={handleCopySong}
            onToggleFavorite={handleToggleFavoriteWithToast}
            onPreviewYoutube={(song) => setPreviewSong(song)}
            onClose={() => setDetailOpen(false)}
          />
        )}
      </div>

      {/* Desktop Spotify Player Deck */}
      <BottomActionBar
        song={selectedSong}
        requestFormats={profile.requestFormats}
        activeFormatId={activeFormatId}
        copied={Boolean(selectedSong && copiedSongId === selectedSong.id)}
        isFavorite={Boolean(selectedSong && isFavorite(selectedSong.id))}
        detailOpen={detailOpen}
        mode={mode}
        onSelectFormat={setActiveFormatId}
        onCopy={handleCopySong}
        onToggleFavorite={handleToggleFavoriteWithToast}
        onPreviewYoutube={(song) => setPreviewSong(song)}
        onOpenRandom={() => setRandomOpen(true)}
        onToggleDetail={() => setDetailOpen((prev) => !prev)}
      />

      {/* Mobile Bottom Tab Navigation */}
      <MobileNav
        profile={profile}
        activePlaylistId={activePlaylistId}
        playlistCounts={playlistCounts}
        favoritesCount={favoriteIds.length}
        playlistDrawerOpen={mobilePlaylistOpen}
        onSelectPlaylist={handleSelectPlaylist}
        onOpenRandom={() => setRandomOpen(true)}
        onSetPlaylistDrawerOpen={setMobilePlaylistOpen}
      />

      {/* Modals & Toast */}
      <RandomPickerModal
        open={randomOpen}
        pool={filteredSongs.length > 0 ? filteredSongs : songs}
        poolLabel={filteredSongs.length > 0 ? poolLabel : '전체 노래책'}
        mode={mode}
        onClose={() => setRandomOpen(false)}
        onCopySong={handleCopySong}
        onInspectSong={handleSelectSong}
      />

      <RulesModal
        open={rulesOpen}
        profile={profile}
        mode={mode}
        onClose={() => setRulesOpen(false)}
      />

      <YoutubePreviewModal
        song={previewSong}
        onClose={() => setPreviewSong(null)}
        onCopySong={handleCopySong}
      />

      <Toast message={toast?.message ?? null} variant={toast?.variant} mood={toast?.mood} />
    </div>
  );
}
