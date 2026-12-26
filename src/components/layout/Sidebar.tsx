import {
  ChevronRight,
  ExternalLink,
  Heart,
  Home,
  Library,
  Moon,
  Search,
  Sparkles,
  Sun,
} from 'lucide-react';
import type { PlaylistRule, Song, ThemeMode, VtuberProfile } from '../../types/songbook';
import { PlaylistIcon } from '../common/PlaylistIcon';
import { SidebarRoulette } from './SidebarRoulette';

interface SidebarProps {
  profile: VtuberProfile;
  activePlaylistId: string;
  playlistCounts: Record<string, number>;
  favoritesCount: number;
  roulettePool: Song[];
  roulettePoolLabel: string;
  mode: ThemeMode;
  onSelectPlaylist: (id: string) => void;
  onFocusSearch: () => void;
  onToggleTheme: () => void;
  onOpenRules: () => void;
  onCopySong: (song: Song) => void;
  onInspectSong: (song: Song) => void;
}

export function Sidebar({
  profile,
  activePlaylistId,
  playlistCounts,
  favoritesCount,
  roulettePool,
  roulettePoolLabel,
  mode,
  onSelectPlaylist,
  onFocusSearch,
  onToggleTheme,
  onOpenRules,
  onCopySong,
  onInspectSong,
}: SidebarProps) {
  return (
    <aside className="hidden lg:flex flex-col w-[304px] xl:w-[316px] shrink-0 gap-2 h-full min-h-0 select-none">
      {/* Top Navigation Card (Home + Search + Prominent Homework CTA) */}
      <div
        className="rounded-xl px-3 py-2.5 space-y-1"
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

        {/* Prominent Homework Song Request CTA */}
        <button
          type="button"
          onClick={onOpenRules}
          className="mt-1 w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-bold transition-[background-color,transform] duration-150 enabled:active:scale-[0.97] cursor-pointer"
          style={{
            backgroundColor: 'rgba(var(--accent-rgb), 0.14)',
            color: 'var(--accent)',
            border: '1px solid rgba(var(--accent-rgb), 0.32)',
          }}
        >
          <span className="inline-flex items-center gap-2.5 min-w-0">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span className="truncate">숙제곡 신청하기</span>
          </span>
          <ChevronRight className="w-4 h-4 shrink-0 opacity-80" />
        </button>
      </div>

      {/* Genres Panel */}
      <div
        className="flex-1 min-h-0 rounded-xl flex flex-col overflow-hidden"
        style={{
          backgroundColor: 'var(--bg-panel)',
          boxShadow: mode === 'light' ? '0 1px 2px rgba(0,0,0,0.04)' : undefined,
        }}
      >
        <div className="px-4 pt-3.5 pb-2 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold" style={{ color: 'var(--text-secondary)' }}>
            <Library className="w-4 h-4" />
            <span>장르</span>
          </div>
          <span className="text-[11px] font-medium tabular-nums" style={{ color: 'var(--text-muted)' }}>
            {profile.playlists.filter((p) => p.id !== 'all').length}개
          </span>
        </div>

        <nav
          className="flex-1 overflow-y-auto overscroll-contain px-2 pb-3 space-y-0.5"
          aria-label="노래책 장르"
        >
          {/* Liked Songs with crisp Heart Icon */}
          <button
            type="button"
            onClick={() => onSelectPlaylist('favorites')}
            className="group w-full flex items-center gap-3 px-2 py-1.5 rounded-lg text-left transition-colors cursor-pointer hover:bg-[var(--bg-hover)]"
            style={{
              backgroundColor: activePlaylistId === 'favorites' ? 'var(--bg-active)' : undefined,
            }}
          >
            <span
              className="w-10 h-10 rounded-[8px] flex items-center justify-center shrink-0 text-white transition-transform duration-200 group-hover:scale-[1.05]"
              style={{
                background: 'linear-gradient(135deg, var(--accent) 0%, #9b5cf6 100%)',
                boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.14)',
              }}
            >
              <Heart className="w-4 h-4 fill-white" />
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
                찜 목록 · {favoritesCount}곡
              </div>
            </div>
          </button>

          {profile.playlists
            .filter((pl) => pl.id !== 'all')
            .map((pl: PlaylistRule) => {
              const isActive = activePlaylistId === pl.id;
              const count = playlistCounts[pl.id] ?? 0;
              const [gFrom, gTo] = pl.gradient ?? ['#4A4D57', '#262830'];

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
                    className="w-10 h-10 rounded-[8px] flex items-center justify-center shrink-0 text-white transition-transform duration-200 group-hover:scale-[1.05]"
                    style={{
                      background: `linear-gradient(145deg, ${gFrom} 0%, ${gTo} 100%)`,
                      boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.1)',
                    }}
                  >
                    <PlaylistIcon name={pl.icon} className="w-[18px] h-[18px]" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div
                      className="text-[14px] font-semibold truncate"
                      style={{ color: isActive ? 'var(--accent)' : 'var(--text-primary)' }}
                    >
                      {pl.title}
                    </div>
                    <div className="text-xs truncate mt-0.5 tabular-nums" style={{ color: 'var(--text-muted)' }}>
                      장르 · {count}곡
                    </div>
                  </div>
                </button>
              );
            })}
        </nav>
      </div>

      {/* Embedded Vertical Slot-Machine Random Roulette directly above Artist Profile Footer */}
      <SidebarRoulette
        pool={roulettePool}
        poolLabel={roulettePoolLabel}
        mode={mode}
        onCopySong={onCopySong}
        onInspectSong={onInspectSong}
      />

      {/* Artist Profile & Theme Switcher Footer at the Very Bottom */}
      <div
        className="rounded-xl px-4 py-3 space-y-2.5 shrink-0"
        style={{
          backgroundColor: 'var(--bg-panel)',
          boxShadow: mode === 'light' ? '0 1px 2px rgba(0,0,0,0.04)' : undefined,
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onSelectPlaylist('all')}
            className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
          >
            <span
              className="w-8 h-8 rounded-full overflow-hidden shrink-0 flex items-center justify-center bg-white"
              style={{ boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.08)' }}
            >
              <img
                src={profile.avatarUrl}
                alt={profile.name}
                className="w-full h-full object-cover"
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
    </aside>
  );
}
