import { useState } from 'react';
import {
  BadgeCheck,
  BookOpen,
  Moon,
  Play,
  Share2,
  Shuffle,
  Sun,
} from 'lucide-react';
import type { PlaylistRule, ThemeMode, VtuberProfile } from '../../types/songbook';
import { PlaylistIcon } from '../common/PlaylistIcon';
import { PorongiSticker } from '../common/PorongiSticker';
import { HeroSakuraOverlay } from './HeroSakuraOverlay';

interface HeroBannerProps {
  profile: VtuberProfile;
  activePlaylist: PlaylistRule | null;
  isFavoritesView: boolean;
  playlistCounts: Record<string, number>;
  totalCount: number;
  filteredCount: number;
  recommendedCount: number;
  mode: ThemeMode;
  hasLocalDraft: boolean;
  showQuickPicks: boolean;
  onSelectPlaylist: (id: string) => void;
  onOpenRandom: () => void;
  onOpenRules: () => void;
  onShareUrl: () => void;
  onToggleTheme: () => void;
  onBoopPorongi?: () => void;
  onGoAdmin?: () => void;
}

export function HeroBanner({
  profile,
  activePlaylist,
  isFavoritesView,
  playlistCounts,
  totalCount,
  filteredCount,
  recommendedCount,
  mode,
  hasLocalDraft,
  showQuickPicks,
  onSelectPlaylist,
  onOpenRandom,
  onOpenRules,
  onShareUrl,
  onToggleTheme,
  onBoopPorongi,
  onGoAdmin,
}: HeroBannerProps) {
  const [squishKey, setSquishKey] = useState(0);

  const isMainAll = !isFavoritesView && (!activePlaylist || activePlaylist.id === 'all');
  const viewKey = isFavoritesView ? 'favorites' : activePlaylist?.id ?? 'all';
  const [gradFrom, gradTo] = isFavoritesView
    ? ['#9D3466', '#2B1526']
    : activePlaylist?.gradient ?? ['#5C2B46', '#1D1521'];

  const heroTitle = isFavoritesView
    ? '내가 찜한 곡'
    : isMainAll
      ? profile.name
      : activePlaylist?.title ?? profile.name;

  const heroSubtitle = isFavoritesView
    ? '자주 신청하고 싶은 나만의 최애곡 모음'
    : isMainAll
      ? profile.tagline
      : activePlaylist?.subtitle ?? profile.tagline;

  const quickPickPlaylists = profile.playlists.filter((p) => p.id !== 'all').slice(0, 6);

  const handlePorongiTap = () => {
    setSquishKey((prev) => prev + 1);
    onBoopPorongi?.();
  };

  return (
    <header className="relative shrink-0">
      {/* Subtle ambient Spotify top color wash extending softly into the content area */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[440px] opacity-35 transition-opacity duration-500"
        style={{
          background: `radial-gradient(ellipse 85% 60% at 22% 0%, ${gradFrom} 0%, transparent 72%)`,
        }}
        aria-hidden="true"
      />

      {/* Full-Bleed Atmospheric Stage Header */}
      <div className="relative overflow-hidden">
        {isMainAll && profile.bannerUrl ? (
          <>
            <img
              src={profile.bannerUrl}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover object-center animate-ken-burns"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  mode === 'dark'
                    ? 'linear-gradient(100deg, rgba(12,9,15,0.9) 0%, rgba(18,12,22,0.68) 54%, rgba(18,18,18,0.42) 100%), linear-gradient(180deg, rgba(18,18,18,0.04) 0%, rgba(18,18,18,0.58) 74%, var(--bg-panel) 100%)'
                    : 'linear-gradient(100deg, rgba(28,16,24,0.84) 0%, rgba(44,22,36,0.6) 56%, rgba(28,16,24,0.38) 100%), linear-gradient(180deg, rgba(0,0,0,0) 68%, rgba(255,255,255,0.18) 100%)',
              }}
            />
          </>
        ) : (
          <>
            <div
              className="absolute inset-0 transition-colors duration-500"
              style={{
                background: `linear-gradient(135deg, ${gradFrom} 0%, ${gradTo} 100%)`,
              }}
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  mode === 'dark'
                    ? 'linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(18,18,18,0.52) 76%, var(--bg-panel) 100%)'
                    : 'linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.22) 100%)',
              }}
            />
          </>
        )}

        {/* Ambient floating sakura petals & twinkling starlight */}
        <HeroSakuraOverlay />

        <div className="relative z-10 px-5 sm:px-8 pt-5 sm:pt-8 pb-7">
          {/* Top utility row */}
          <div className="flex items-center justify-between gap-2 mb-5 lg:mb-4">
            <div>
              {hasLocalDraft && onGoAdmin && (
                <button
                  type="button"
                  onClick={onGoAdmin}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-400/20 text-amber-100 backdrop-blur-md cursor-pointer transition-transform enabled:active:scale-[0.96]"
                >
                  <span>임시 편집 미리보기 중 · 관리로 돌아가기</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 lg:hidden">
              <button
                type="button"
                onClick={onOpenRules}
                aria-label="신청 규칙 보기"
                className="w-9 h-9 rounded-full flex items-center justify-center bg-black/35 text-white backdrop-blur-md cursor-pointer transition-transform active:scale-[0.96]"
              >
                <BookOpen className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label="테마 전환"
                className="w-9 h-9 rounded-full flex items-center justify-center bg-black/35 text-white backdrop-blur-md cursor-pointer transition-transform active:scale-[0.96]"
              >
                {mode === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Smooth Animated Identity Block (crossfades smoothly on playlist switch!) */}
          <div key={viewKey} className="flex flex-col sm:flex-row sm:items-end gap-5 sm:gap-7 animate-hero-reveal">
            <button
              type="button"
              onClick={isMainAll ? handlePorongiTap : undefined}
              title={isMainAll ? '포롱이를 눌러보세요 ♪' : undefined}
              className={`group relative w-28 h-28 sm:w-40 sm:h-40 shrink-0 overflow-hidden flex items-center justify-center transition-transform duration-200 ${
                isMainAll
                  ? 'rounded-full cursor-pointer hover:scale-[1.03]'
                  : 'rounded-xl cursor-default'
              }`}
              style={{
                background:
                  isMainAll && profile.avatarUrl.endsWith('.webp')
                    ? 'radial-gradient(circle at 35% 28%, #fff8fc 0%, #f5e5f6 62%, #e4d4f7 100%)'
                    : undefined,
                boxShadow: '0 20px 48px rgba(0,0,0,0.55), inset 0 0 0 1px rgba(255,255,255,0.16)',
              }}
            >
              <div
                key={squishKey}
                className={`w-full h-full flex items-center justify-center ${
                  squishKey > 0 ? 'animate-porongi-squish' : ''
                }`}
              >
                {isMainAll ? (
                  <img
                    src={profile.avatarUrl}
                    alt={profile.name}
                    className={`w-full h-full transition-transform duration-300 group-hover:scale-[1.04] ${
                      profile.avatarUrl.endsWith('.webp')
                        ? 'object-contain scale-[1.22] -translate-y-[4%]'
                        : 'object-cover'
                    }`}
                  />
                ) : isFavoritesView ? (
                  profile.favoritesCoverUrl ? (
                    <img
                      src={profile.favoritesCoverUrl}
                      alt="내가 찜한 곡"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div
                      className="w-full h-full flex items-center justify-center"
                      style={{ background: 'linear-gradient(135deg, #f49ac1 0%, #8b5cf6 100%)' }}
                    >
                      <PorongiSticker mood="heart" className="w-24 h-24 sm:w-32 sm:h-32" />
                    </div>
                  )
                ) : activePlaylist?.coverImage ? (
                  <img
                    src={activePlaylist.coverImage}
                    alt={activePlaylist.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div
                    className="w-full h-full flex items-center justify-center text-white/95"
                    style={{ background: `linear-gradient(145deg, ${gradFrom}, ${gradTo})` }}
                  >
                    {activePlaylist?.sticker ? (
                      <PorongiSticker mood={activePlaylist.sticker} className="w-24 h-24 sm:w-32 sm:h-32" />
                    ) : (
                      <PlaylistIcon name={activePlaylist?.icon ?? 'music'} className="w-14 h-14 sm:w-16 sm:h-16" />
                    )}
                  </div>
                )}
              </div>
            </button>

            <div className="min-w-0 flex-1 pb-1">
              <div className="flex items-center gap-1.5 text-xs sm:text-[13px] font-semibold text-white/92 mb-2">
                <BadgeCheck className="w-4 h-4 text-[#8ED3FF] shrink-0" />
                <span>{isFavoritesView ? '내 즐겨찾기' : isMainAll ? '공식 버튜버 노래책' : '큐레이션 플레이리스트'}</span>
              </div>

              <h1 className="font-display text-3xl sm:text-5xl lg:text-[54px] font-extrabold tracking-[-0.03em] text-white leading-[1.06] truncate">
                {heroTitle}
              </h1>

              <p className="mt-2.5 text-sm text-white/82 max-w-xl leading-relaxed">
                {heroSubtitle}
              </p>

              <div className="mt-2.5 flex flex-wrap items-center gap-x-2 text-xs sm:text-[13px] text-white/70 tabular-nums">
                <span className="font-semibold text-white">{filteredCount}곡</span>
                {!isMainAll && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>전체 {totalCount}곡 중</span>
                  </>
                )}
                {isMainAll && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>추천곡 {recommendedCount}곡</span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Spotify Iconic Action Bar */}
      <div className="relative z-10 px-5 sm:px-8 pt-5 pb-4 flex flex-wrap items-center gap-3.5">
        <button
          type="button"
          onClick={onOpenRandom}
          disabled={filteredCount === 0}
          title="오늘 뭐 부르지? 랜덤 1곡 뽑기"
          aria-label="오늘 뭐 부르지? 랜덤 1곡 뽑기"
          className="group w-[54px] h-[54px] rounded-full flex items-center justify-center shrink-0 transition-[transform,box-shadow] duration-200 hover:scale-[1.07] enabled:active:scale-[0.96] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          style={{
            backgroundColor: 'var(--accent)',
            color: 'var(--accent-on)',
            boxShadow: 'var(--shadow-glow)',
          }}
        >
          <Shuffle className="w-5 h-5 stroke-[2.5] transition-transform duration-300 group-hover:rotate-12" />
        </button>

        <button
          type="button"
          onClick={onOpenRandom}
          disabled={filteredCount === 0}
          className="text-sm font-bold transition-colors cursor-pointer hover:underline disabled:opacity-40"
          style={{ color: 'var(--text-primary)' }}
        >
          오늘 뭐 부르지? 랜덤 뽑기
        </button>

        <div className="flex items-center gap-2 ml-auto">
          <button
            type="button"
            onClick={onOpenRules}
            className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold border transition-[background-color,transform] duration-150 enabled:active:scale-[0.96] cursor-pointer hover:bg-[var(--bg-hover)]"
            style={{
              borderColor: 'var(--border-strong)',
              color: 'var(--text-primary)',
            }}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>신청 규칙</span>
          </button>

          <button
            type="button"
            onClick={onShareUrl}
            aria-label="현재 목록 링크 공유"
            title="현재 목록 링크 공유"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition-[background-color,transform] duration-150 enabled:active:scale-[0.96] cursor-pointer hover:bg-[var(--chip-hover)]"
            style={{
              backgroundColor: 'var(--chip-bg)',
              color: 'var(--text-secondary)',
            }}
          >
            <Share2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">공유</span>
          </button>
        </div>
      </div>

      {/* Spotify Signature Home 6-Tile Quick Picks Grid with Tactile Cover Zoom & Spring Play Orb */}
      {isMainAll && showQuickPicks && quickPickPlaylists.length > 0 && (
        <div className="relative z-10 px-5 sm:px-8 pb-5">
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5">
            {quickPickPlaylists.map((pl) => {
              const [gFrom, gTo] = pl.gradient ?? ['#5C2B46', '#1D1521'];
              const count = playlistCounts[pl.id] ?? 0;

              return (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => onSelectPlaylist(pl.id)}
                  className="group relative flex items-center gap-3 pr-3 h-14 rounded-[6px] overflow-hidden text-left transition-[background-color,transform] duration-150 enabled:active:scale-[0.98] cursor-pointer hover:bg-[var(--chip-hover)]"
                  style={{ backgroundColor: 'var(--chip-bg)' }}
                >
                  <span
                    className="w-14 h-14 shrink-0 flex items-center justify-center text-white/95 overflow-hidden"
                    style={{ background: `linear-gradient(145deg, ${gFrom}, ${gTo})` }}
                  >
                    {pl.coverImage ? (
                      <img
                        src={pl.coverImage}
                        alt={pl.title}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.09]"
                      />
                    ) : pl.sticker ? (
                      <PorongiSticker mood={pl.sticker} className="w-12 h-12" />
                    ) : (
                      <PlaylistIcon name={pl.icon} className="w-5 h-5" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                      {pl.title}
                    </div>
                    <div className="text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                      {count}곡
                    </div>
                  </div>
                  <span
                    className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 opacity-0 translate-y-1.5 scale-90 group-hover:opacity-100 group-hover:translate-y-0 group-hover:scale-100 transition-[opacity,transform] duration-200 ease-out"
                    style={{
                      backgroundColor: 'var(--accent)',
                      color: 'var(--accent-on)',
                      boxShadow: '0 6px 16px rgba(0, 0, 0, 0.35)',
                    }}
                    aria-hidden="true"
                  >
                    <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}
