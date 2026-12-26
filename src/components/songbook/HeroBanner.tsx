import { useState } from 'react';
import {
  BadgeCheck,
  BookOpen,
  Heart,
  Moon,
  Play,
  Share2,
  Shuffle,
  Sparkles,
  Sun,
} from 'lucide-react';
import type { PlaylistRule, ThemeMode, VtuberProfile } from '../../types/songbook';
import { PlaylistIcon } from '../common/PlaylistIcon';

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
  onOpenHomework: () => void;
  onOpenGuide: () => void;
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
  onOpenHomework,
  onOpenGuide,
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
    : activePlaylist?.gradient ?? ['#3B3D46', '#23252C'];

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

  const handleAvatarTap = () => {
    setSquishKey((prev) => prev + 1);
    onBoopPorongi?.();
  };

  return (
    <header className="relative shrink-0">
      {/* Clean Minimalist Light-Gray Banner Backdrop (No drifting petals, calm & crisp!) */}
      <div className="relative overflow-hidden">
        {isMainAll && profile.bannerUrl ? (
          <>
            <img
              src={profile.bannerUrl}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  mode === 'dark'
                    ? 'linear-gradient(180deg, rgba(236,237,241,0.12) 0%, rgba(226,228,233,0.08) 78%, rgba(18,18,18,0.18) 100%)'
                    : 'linear-gradient(180deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0) 100%)',
              }}
            />
          </>
        ) : (
          <>
            <div
              className="absolute inset-0 transition-colors duration-300"
              style={{
                background: `linear-gradient(135deg, ${gradFrom} 0%, ${gradTo} 100%)`,
              }}
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  mode === 'dark'
                    ? 'linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(18,18,18,0.48) 78%, var(--bg-panel) 100%)'
                    : 'linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.18) 100%)',
              }}
            />
          </>
        )}

        <div className="relative z-10 px-5 sm:px-8 pt-5 sm:pt-8 pb-7">
          {/* Top utility row */}
          <div className="flex items-center justify-between gap-2 mb-5 lg:mb-4">
            <div>
              {hasLocalDraft && onGoAdmin && (
                <button
                  type="button"
                  onClick={onGoAdmin}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/20 backdrop-blur-md cursor-pointer"
                  style={{ color: isMainAll || mode === 'light' ? '#92400e' : '#fde68a' }}
                >
                  <span>임시 편집 미리보기 중 · 관리로 돌아가기</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 lg:hidden">
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label="테마 전환"
                className="w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md cursor-pointer transition-transform active:scale-[0.96]"
                style={{
                  backgroundColor: isMainAll ? 'rgba(24,24,27,0.1)' : 'rgba(0,0,0,0.3)',
                  color: isMainAll ? '#18181b' : '#ffffff',
                }}
              >
                {mode === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Identity Block */}
          <div key={viewKey} className="flex flex-col sm:flex-row sm:items-end gap-5 sm:gap-7 animate-hero-reveal">
            <button
              type="button"
              onClick={isMainAll ? handleAvatarTap : undefined}
              title={isMainAll ? '설담 프로필 ♪' : undefined}
              className={`group relative w-28 h-28 sm:w-40 sm:h-40 shrink-0 overflow-hidden flex items-center justify-center transition-transform duration-200 ${
                isMainAll
                  ? 'rounded-full cursor-pointer hover:scale-[1.03] bg-white'
                  : 'rounded-2xl cursor-default'
              }`}
              style={{
                boxShadow: isMainAll
                  ? '0 14px 36px rgba(24, 24, 27, 0.16), inset 0 0 0 1px rgba(24, 24, 27, 0.08)'
                  : '0 18px 44px rgba(0,0,0,0.45), inset 0 0 0 1px rgba(255,255,255,0.14)',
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
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                  />
                ) : isFavoritesView ? (
                  <div
                    className="w-full h-full flex items-center justify-center text-white"
                    style={{ background: 'linear-gradient(135deg, var(--accent) 0%, #9b5cf6 100%)' }}
                  >
                    <Heart className="w-14 h-14 sm:w-16 sm:h-16 fill-white" />
                  </div>
                ) : (
                  <div
                    className="w-full h-full flex items-center justify-center text-white/95"
                    style={{ background: `linear-gradient(145deg, ${gradFrom}, ${gradTo})` }}
                  >
                    <PlaylistIcon name={activePlaylist?.icon ?? 'music'} className="w-14 h-14 sm:w-16 sm:h-16" />
                  </div>
                )}
              </div>
            </button>

            <div className="min-w-0 flex-1 pb-1">
              <div
                className="flex items-center gap-1.5 text-xs sm:text-[13px] font-semibold mb-2"
                style={{ color: isMainAll ? '#3f3f46' : 'rgba(255,255,255,0.9)' }}
              >
                <BadgeCheck
                  className="w-4 h-4 shrink-0"
                  style={{ color: isMainAll ? '#e14b84' : '#8ED3FF' }}
                />
                <span>{isFavoritesView ? '내 즐겨찾기' : isMainAll ? '공식 버튜버 노래책' : '장르'}</span>
              </div>

              <h1
                className="font-display text-3xl sm:text-5xl lg:text-[54px] font-extrabold tracking-[-0.03em] leading-[1.06] truncate"
                style={{ color: isMainAll ? '#18181b' : '#ffffff' }}
              >
                {heroTitle}
              </h1>

              <p
                className="mt-2.5 text-sm sm:text-[15px] font-medium max-w-xl leading-relaxed"
                style={{ color: isMainAll ? '#3f3f46' : 'rgba(255,255,255,0.82)' }}
              >
                {heroSubtitle}
              </p>

              <div
                className="mt-2.5 flex flex-wrap items-center gap-x-2 text-xs sm:text-[13px] tabular-nums"
                style={{ color: isMainAll ? '#52525b' : 'rgba(255,255,255,0.72)' }}
              >
                <span className="font-bold" style={{ color: isMainAll ? '#18181b' : '#ffffff' }}>
                  {filteredCount}곡
                </span>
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

      {/* Action Bar: Shuffle + BIG Prominent "숙제곡 신청하기" CTA + Share */}
      <div className="relative z-10 px-5 sm:px-8 pt-5 pb-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onOpenRandom}
          disabled={filteredCount === 0}
          title="오늘 뭐 부르지? 랜덤 1곡 뽑기"
          aria-label="오늘 뭐 부르지? 랜덤 1곡 뽑기"
          className="group w-[52px] h-[52px] rounded-full flex items-center justify-center shrink-0 transition-[transform,box-shadow] duration-200 hover:scale-[1.06] enabled:active:scale-[0.96] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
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
          className="text-sm font-bold transition-colors cursor-pointer hover:underline disabled:opacity-40 mr-1"
          style={{ color: 'var(--text-primary)' }}
        >
          랜덤 뽑기
        </button>

        {/* Large, Unmistakable Prominent Homework Request Button */}
        <button
          type="button"
          onClick={onOpenHomework}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-full text-sm font-extrabold transition-[transform,background-color,box-shadow] duration-150 hover:scale-[1.02] enabled:active:scale-[0.96] cursor-pointer"
          style={{
            backgroundColor: 'rgba(var(--accent-rgb), 0.14)',
            color: 'var(--accent)',
            border: '1.5px solid rgba(var(--accent-rgb), 0.45)',
            boxShadow: '0 4px 16px rgba(var(--accent-rgb), 0.14)',
          }}
        >
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>숙제곡 신청하기</span>
          <span
            className="text-[11px] font-bold px-2 py-0.5 rounded-full"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-on)',
            }}
          >
            안내
          </span>
        </button>

        {/* Dedicated General Songbook Request Guide Button Right Next to Homework CTA */}
        <button
          type="button"
          onClick={onOpenGuide}
          className="inline-flex items-center gap-2 px-4 py-3 rounded-full text-sm font-bold transition-[transform,background-color] duration-150 hover:bg-[var(--chip-hover)] enabled:active:scale-[0.96] cursor-pointer border"
          style={{
            backgroundColor: 'var(--chip-bg)',
            color: 'var(--text-primary)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <BookOpen className="w-4 h-4 shrink-0" style={{ color: 'var(--text-secondary)' }} />
          <span>일반 신청 안내</span>
        </button>

        <div className="flex items-center gap-2 ml-auto">
          <button
            type="button"
            onClick={onShareUrl}
            aria-label="현재 목록 링크 공유"
            title="현재 목록 링크 공유"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full text-xs font-semibold transition-[background-color,transform] duration-150 enabled:active:scale-[0.96] cursor-pointer hover:bg-[var(--chip-hover)]"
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

      {/* Genre 6-Tile Quick Picks Grid with Crisp Vector Icons */}
      {isMainAll && showQuickPicks && quickPickPlaylists.length > 0 && (
        <div className="relative z-10 px-5 sm:px-8 pb-5">
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5">
            {quickPickPlaylists.map((pl) => {
              const [gFrom, gTo] = pl.gradient ?? ['#4A4D57', '#262830'];
              const count = playlistCounts[pl.id] ?? 0;

              return (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => onSelectPlaylist(pl.id)}
                  className="group relative flex items-center gap-3 pr-3 h-14 rounded-[8px] overflow-hidden text-left transition-[background-color,transform] duration-150 enabled:active:scale-[0.98] cursor-pointer hover:bg-[var(--chip-hover)]"
                  style={{ backgroundColor: 'var(--chip-bg)' }}
                >
                  <span
                    className="w-14 h-14 shrink-0 flex items-center justify-center text-white"
                    style={{ background: `linear-gradient(145deg, ${gFrom}, ${gTo})` }}
                  >
                    <PlaylistIcon
                      name={pl.icon}
                      className="w-5 h-5 transition-transform duration-200 group-hover:scale-110"
                    />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                      {pl.title}
                    </div>
                    <div className="text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                      장르 · {count}곡
                    </div>
                  </div>
                  <span
                    className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 opacity-0 translate-y-1.5 scale-90 group-hover:opacity-100 group-hover:translate-y-0 group-hover:scale-100 transition-[opacity,transform] duration-200 ease-out"
                    style={{
                      backgroundColor: 'var(--accent)',
                      color: 'var(--accent-on)',
                      boxShadow: '0 6px 16px rgba(0, 0, 0, 0.3)',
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
