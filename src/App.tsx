import { lazy, Suspense } from 'react';
import { RotateCcw } from 'lucide-react';
import { PorongiSticker } from './components/common/PorongiSticker';
import { useFavorites } from './hooks/useFavorites';
import { useHashRoute } from './hooks/useHashRoute';
import { useSongbookData } from './hooks/useSongbookData';
import { useTheme } from './hooks/useTheme';
import { SongbookPage } from './pages/SongbookPage';

const AdminPage = lazy(() => import('./pages/AdminPage'));

export function App() {
  const { location, navigate, updateQuery } = useHashRoute();
  const { profile, songs, loading, error, hasLocalDraft, reload, saveDraft, clearDraft, markPublished } =
    useSongbookData();
  const { mode, toggleMode } = useTheme(profile);
  const { favoriteIds, isFavorite, toggleFavorite } = useFavorites();

  if (loading) {
    return (
      <div
        className="h-screen w-full flex flex-col items-center justify-center gap-3"
        style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-secondary)' }}
      >
        <div
          className="w-16 h-16 rounded-full overflow-hidden flex items-center justify-center animate-pulse"
          style={{ background: 'radial-gradient(circle at 35% 30%, #fff7fb, #eddbf7)' }}
        >
          <PorongiSticker mood="idle" className="w-14 h-14" />
        </div>
        <p className="text-sm font-semibold">포롱이가 노래책을 펼치는 중...</p>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div
        className="h-screen w-full flex flex-col items-center justify-center p-6 text-center gap-3"
        style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
      >
        <h1 className="text-lg font-bold">노래책 데이터를 불러오지 못했어요</h1>
        <p className="text-sm max-w-md" style={{ color: 'var(--text-muted)' }}>
          {error ?? 'public/data/profile.json 및 songs.json 파일을 확인해 주세요.'}
        </p>
        <button
          type="button"
          onClick={() => void reload(true)}
          className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold cursor-pointer"
          style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-on)' }}
        >
          <RotateCcw className="w-4 h-4" />
          <span>다시 시도</span>
        </button>
      </div>
    );
  }

  if (location.path === '/admin') {
    return (
      <Suspense
        fallback={
          <div
            className="h-screen w-full flex items-center justify-center text-sm font-semibold"
            style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-muted)' }}
          >
            관리 스튜디오 로딩 중...
          </div>
        }
      >
        <AdminPage
          profile={profile}
          songs={songs}
          mode={mode}
          hasLocalDraft={hasLocalDraft}
          onSaveDraft={saveDraft}
          onClearDraft={clearDraft}
          onMarkPublished={markPublished}
          onGoViewer={() => navigate('/')}
        />
      </Suspense>
    );
  }

  return (
    <SongbookPage
      profile={profile}
      songs={songs}
      mode={mode}
      hasLocalDraft={hasLocalDraft}
      initialPlaylistId={location.params.get('playlist') ?? 'all'}
      initialQuery={location.params.get('q') ?? ''}
      favoriteIds={favoriteIds}
      isFavorite={isFavorite}
      onToggleFavorite={toggleFavorite}
      onToggleTheme={toggleMode}
      onUpdateUrlQuery={updateQuery}
      onGoAdmin={() => navigate('/admin')}
    />
  );
}

export default App;
