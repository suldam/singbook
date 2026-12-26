import {
  BookOpen,
  ExternalLink,
  Home,
  Library,
  Moon,
  Search,
  Sun,
} from 'lucide-react';
import type { PlaylistRule, ThemeMode, VtuberProfile } from '../../types/songbook';
import { PlaylistIcon } from '../common/PlaylistIcon';
import { PorongiSticker } from '../common/PorongiSticker';

interface SidebarProps {
  profile: VtuberProfile;
  activePlaylistId: string;
  playlistCounts: Record<string, number>;
  favoritesCount: number;
  mode: ThemeMode;
  onSelectPlaylist: (id: string) => void;
  onFocusSearch: () => void;
  onToggleTheme: () => void;
  onOpenRules: () => void;
}

export function Sidebar({
  profile,
  activePlaylistId,
  playlistCounts,
  favoritesCount,
  mode,
  onSelectPlaylist,
  onFocusSearch,
  onToggleTheme,
  onOpenRules,
}: SidebarProps) {
  return (
    <aside className="hidden lg:flex flex-col w-[264px] shrink-0 gap-2 h-full min-h-0 select-none">
      {/* Spotify Top Navigation Card (Home + Search) */}
      <div
        className="rounded-xl px-3 py-2.5 space-y-0.5"
        style={{
          backgroundColor: 'var(--bg-panel)',
          boxShadow: mode === 'light' ? '0 1px 2px rgba(0,0,0,0.04)' : undefined,
        }}
      >
        <button
          type="button"
          onClick={() => onSelectPlaylist('all')}
          className="w-full flex items-center gap-3.5 px-3 py-2 rounded-lg text-sm font-bold transition-colors cursor-pointer"
          style={{
            color: activePlaylistId === 'all' ? 'var(--text-primary)' : 'var(--text-secondary)',
            backgroundColor: activePlaylistId === 'all' ? 'var(--bg-hover)' : 'transparent',
          }}
        >
          <Home className="w-5 h-5 shrink-0" />
          <span>홈 · 전체 노래책</span>
        </button>

        <button
          type="button"
          onClick={onFocusSearch}
          className="w-full flex items-center gap-3.5 px-3 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer hover:bg-[var(--bg-hover)]"
          style={{ color: 'var(--text-secondary)' }}
        >
          <Search className="w-5 h-5 shrink-0" />
          <span>노래 검색하기</span>
        </button>
      </div>

      {/* Spotify "Your Library" Main Panel */}
      <div
        className="flex-1 min-h-0 rounded-xl flex flex-col overflow-hidden"
        style={{
          backgroundColor: 'var(--bg-panel)',
          boxShadow: mode === 'light' ? '0 1px 2px rgba(0,0,0,0.04)' : undefined,
        }}
      >
        {/* Library Header */}
        <div className="px-4 pt-3.5 pb-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5 text-sm font-bold" style={{ color: 'var(--text-secondary)' }}>
            <Library className="w-5 h-5" />
            <span>내 노래책</span>
          </div>
          <button
            type="button"
            onClick={onOpenRules}
            title="노래 신청 규칙 보기"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer hover:bg-[var(--chip-hover)]"
            style={{
              backgroundColor: 'var(--chip-bg)',
              color: 'var(--text-secondary)',
            }}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>규칙</span>
          </button>
        </div>

        {/* Scrollable Playlist List */}
        <nav
          className="flex-1 overflow-y-auto overscroll-contain px-2 pb-3 space-y-0.5"
          aria-label="노래책 플레이리스트"
        >
          {/* Liked Songs pinned at top with bespoke Nano Banana cover */}
          <button
            type="button"
            onClick={() => onSelectPlaylist('favorites')}
            className="group w-full flex items-center gap-3 px-2 py-1.5 rounded-lg text-left transition-colors cursor-pointer hover:bg-[var(--bg-hover)]"
            style={{
              backgroundColor: activePlaylistId === 'favorites' ? 'var(--bg-active)' : undefined,
            }}
          >
            <span
              className="w-10 h-10 rounded-[6px] flex items-center justify-center shrink-0 overflow-hidden"
              style={{
                background: 'linear-gradient(135deg, #f49ac1 0%, #8b5cf6 100%)',
                boxShadow: 'inset 0 0 0 1px var(--img-ring)',
              }}
            >
              {profile.favoritesCoverUrl ? (
                <img
                  src={profile.favoritesCoverUrl}
                  alt="내가 찜한 곡"
                  className="w-full h-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.08]"
                />
              ) : (
                <PorongiSticker mood="heart" className="w-9 h-9" />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <div
                className="text-[14px] font-semibold truncate"
                style={{
                  color: activePlaylistId === 'favorites' ? 'var(--accent)' : 'var(--text-primary)',
                }}
              >
                내가 찜한 곡
              </div>
              <div className="text-xs truncate mt-0.5 tabular-nums" style={{ color: 'var(--text-muted)' }}>
                플레이리스트 · {favoritesCount}곡
              </div>
            </div>
          </button>

          {profile.playlists
            .filter((pl) => pl.id !== 'all')
            .map((pl: PlaylistRule) => {
              const isActive = activePlaylistId === pl.id;
              const count = playlistCounts[pl.id] ?? 0;
              const [gFrom, gTo] = pl.gradient ?? ['#54233B', '#1A1217'];

              return (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => onSelectPlaylist(pl.id)}
                  className="group w-full flex items-center gap-3 px-2 py-1.5 rounded-lg text-left transition-colors cursor-pointer hover:bg-[var(--bg-hover)]"
                  style={{
                    backgroundColor: isActive ? 'var(--bg-active)' : undefined,
                  }}
                >
                  <span
                    className="w-10 h-10 rounded-[6px] flex items-center justify-center shrink-0 text-white/95 overflow-hidden"
                    style={{
                      background: `linear-gradient(145deg, ${gFrom} 0%, ${gTo} 100%)`,
                      boxShadow: 'inset 0 0 0 1px var(--img-ring)',
                    }}
                  >
                    {pl.coverImage ? (
                      <img
                        src={pl.coverImage}
                        alt={pl.title}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.08]"
                      />
                    ) : pl.sticker ? (
                      <PorongiSticker mood={pl.sticker} className="w-9 h-9" />
                    ) : (
                      <PlaylistIcon name={pl.icon} className="w-4 h-4" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div
                      className="text-[14px] font-semibold truncate"
                      style={{ color: isActive ? 'var(--accent)' : 'var(--text-primary)' }}
                    >
                      {pl.title}
                    </div>
                    <div className="text-xs truncate mt-0.5 tabular-nums" style={{ color: 'var(--text-muted)' }}>
                      컬렉션 · {count}곡
                    </div>
                  </div>
                </button>
              );
            })}
        </nav>

        {/* Subtle Artist Profile & Theme Switcher Footer */}
        <div
          className="px-3.5 py-3 border-t space-y-2.5 shrink-0"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onSelectPlaylist('all')}
              className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
            >
              <span
                className="w-8 h-8 rounded-full overflow-hidden shrink-0 flex items-center justify-center"
                style={{
                  background: profile.avatarUrl.endsWith('.webp')
                    ? 'radial-gradient(circle at 35% 30%, #fff8fc, #e9d8f7)'
                    : undefined,
                  boxShadow: 'inset 0 0 0 1px var(--img-ring)',
                }}
              >
                <img
                  src={profile.avatarUrl}
                  alt={profile.name}
                  className={`w-full h-full ${
                    profile.avatarUrl.endsWith('.webp')
                      ? 'object-contain scale-[1.22] -translate-y-[4%]'
                      : 'object-cover'
                  }`}
                />
              </span>
              <div className="min-w-0">
                <div className="text-xs font-bold truncate group-hover:underline" style={{ color: 'var(--text-primary)' }}>
                  {profile.name}
                </div>
                <div className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                  {profile.handle}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              title={mode === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환'}
              aria-label="테마 모드 전환"
              className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-colors cursor-pointer hover:bg-[var(--chip-hover)]"
              style={{
                backgroundColor: 'var(--chip-bg)',
                color: 'var(--text-secondary)',
              }}
            >
              {mode === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>

          {profile.links.length > 0 && (
            <div className="flex flex-wrap gap-x-3 gap-y-1">
              {profile.links.map((link) => (
                <a
                  key={link.label}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 text-[11px] font-medium transition-colors hover:underline"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <span>{link.label}</span>
                  <ExternalLink className="w-2.5 h-2.5 opacity-60" />
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
