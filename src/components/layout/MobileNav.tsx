import { Heart, Library, Music2, Shuffle, X } from 'lucide-react';
import type { PlaylistRule, VtuberProfile } from '../../types/songbook';
import { PlaylistIcon } from '../common/PlaylistIcon';
import { PorongiSticker } from '../common/PorongiSticker';

interface MobileNavProps {
  profile: VtuberProfile;
  activePlaylistId: string;
  playlistCounts: Record<string, number>;
  favoritesCount: number;
  playlistDrawerOpen: boolean;
  onSelectPlaylist: (id: string) => void;
  onOpenRandom: () => void;
  onSetPlaylistDrawerOpen: (open: boolean) => void;
}

export function MobileNav({
  profile,
  activePlaylistId,
  playlistCounts,
  favoritesCount,
  playlistDrawerOpen,
  onSelectPlaylist,
  onOpenRandom,
  onSetPlaylistDrawerOpen,
}: MobileNavProps) {
  return (
    <>
      {/* Mobile Playlist Sheet */}
      {playlistDrawerOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 flex items-end bg-black/65 backdrop-blur-sm"
          onClick={() => onSetPlaylistDrawerOpen(false)}
        >
          <div
            className="w-full max-h-[78vh] rounded-t-2xl flex flex-col overflow-hidden animate-modal-in"
            style={{
              backgroundColor: 'var(--bg-panel)',
              boxShadow: 'var(--shadow-soft)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="px-5 pt-4 pb-3 flex items-center justify-between border-b"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <span className="font-bold text-base" style={{ color: 'var(--text-primary)' }}>
                플레이리스트
              </span>
              <button
                type="button"
                onClick={() => onSetPlaylistDrawerOpen(false)}
                aria-label="플레이리스트 닫기"
                className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
                style={{ backgroundColor: 'var(--chip-bg)', color: 'var(--text-secondary)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain p-3 space-y-1">
              {profile.playlists.map((pl: PlaylistRule) => {
                const active = activePlaylistId === pl.id;
                const [gFrom, gTo] = pl.gradient ?? ['#54233B', '#1A1217'];
                return (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => {
                      onSelectPlaylist(pl.id);
                      onSetPlaylistDrawerOpen(false);
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left cursor-pointer hover:bg-[var(--bg-hover)]"
                    style={{ backgroundColor: active ? 'var(--bg-active)' : undefined }}
                  >
                    <span
                      className="w-11 h-11 rounded-[6px] flex items-center justify-center text-white shrink-0 overflow-hidden"
                      style={{ background: `linear-gradient(145deg, ${gFrom}, ${gTo})` }}
                    >
                      {pl.coverImage ? (
                        <img src={pl.coverImage} alt={pl.title} className="w-full h-full object-cover" />
                      ) : pl.sticker ? (
                        <PorongiSticker mood={pl.sticker} className="w-10 h-10" />
                      ) : (
                        <PlaylistIcon name={pl.icon} className="w-4 h-4" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div
                        className="text-sm font-semibold truncate"
                        style={{ color: active ? 'var(--accent)' : 'var(--text-primary)' }}
                      >
                        {pl.title}
                      </div>
                      <div className="text-xs truncate mt-0.5" style={{ color: 'var(--text-muted)' }}>
                        {pl.subtitle ?? `${playlistCounts[pl.id] ?? 0}곡`}
                      </div>
                    </div>
                    <span className="text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                      {playlistCounts[pl.id] ?? 0}곡
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Fixed Mobile Bottom Navigation Bar */}
      <nav
        aria-label="모바일 탐색"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t backdrop-blur-xl px-2 py-1.5"
        style={{
          backgroundColor: 'var(--glass-bar)',
          borderColor: 'var(--border-subtle)',
          paddingBottom: 'max(0.45rem, env(safe-area-inset-bottom))',
        }}
      >
        <div className="grid grid-cols-4 gap-1 max-w-md mx-auto">
          <button
            type="button"
            onClick={() => onSelectPlaylist('all')}
            className="flex flex-col items-center justify-center py-1.5 rounded-lg gap-0.5 text-[11px] font-semibold cursor-pointer"
            style={{ color: activePlaylistId === 'all' ? 'var(--text-primary)' : 'var(--text-muted)' }}
          >
            <Music2 className="w-5 h-5" />
            <span>전체곡</span>
          </button>

          <button
            type="button"
            onClick={() => onSetPlaylistDrawerOpen(true)}
            className="flex flex-col items-center justify-center py-1.5 rounded-lg gap-0.5 text-[11px] font-semibold cursor-pointer"
            style={{
              color:
                activePlaylistId !== 'all' && activePlaylistId !== 'favorites'
                  ? 'var(--text-primary)'
                  : 'var(--text-muted)',
            }}
          >
            <Library className="w-5 h-5" />
            <span>플레이리스트</span>
          </button>

          <button
            type="button"
            onClick={onOpenRandom}
            className="flex flex-col items-center justify-center py-1.5 rounded-lg gap-0.5 text-[11px] font-semibold cursor-pointer"
            style={{ color: 'var(--text-muted)' }}
          >
            <Shuffle className="w-5 h-5" />
            <span>랜덤뽑기</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectPlaylist('favorites')}
            className="relative flex flex-col items-center justify-center py-1.5 rounded-lg gap-0.5 text-[11px] font-semibold cursor-pointer"
            style={{ color: activePlaylistId === 'favorites' ? 'var(--accent)' : 'var(--text-muted)' }}
          >
            <span className="relative">
              <Heart className={`w-5 h-5 ${activePlaylistId === 'favorites' ? 'fill-current' : ''}`} />
              {favoritesCount > 0 && (
                <span
                  className="absolute -top-1 -right-2.5 min-w-[16px] h-4 px-1 rounded-full text-[10px] font-bold flex items-center justify-center tabular-nums"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-on)' }}
                >
                  {favoritesCount}
                </span>
              )}
            </span>
            <span>찜 목록</span>
          </button>
        </div>
      </nav>
    </>
  );
}
