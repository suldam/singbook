import { useState } from 'react';
import { Check, Copy, Heart, Play, RotateCcw, Star } from 'lucide-react';
import type { Song, ThemeMode } from '../../types/songbook';
import { extractYouTubeMeta } from '../../utils/coverArt';
import { isSongNew } from '../../utils/search';
import { CoverThumbnail } from '../common/CoverThumbnail';
import { PorongiSticker } from '../common/PorongiSticker';
import { StatusBadge } from '../common/StatusBadge';

interface TrackTableProps {
  songs: Song[];
  playlistKey: string;
  selectedSongId: string | null;
  copiedSongId: string | null;
  mode: ThemeMode;
  compactDesktop?: boolean;
  isFavorite: (id: string) => boolean;
  onSelectSong: (song: Song) => void;
  onCopySong: (song: Song) => void;
  onToggleFavorite: (id: string) => void;
  onPreviewYoutube: (song: Song) => void;
  onMoodClick: (mood: string) => void;
  onResetFilters: () => void;
}

export function TrackTable({
  songs,
  playlistKey,
  selectedSongId,
  copiedSongId,
  mode,
  compactDesktop = false,
  isFavorite,
  onSelectSong,
  onCopySong,
  onToggleFavorite,
  onPreviewYoutube,
  onMoodClick,
  onResetFilters,
}: TrackTableProps) {
  const [burstHeartId, setBurstHeartId] = useState<string | null>(null);
  const isLight = mode === 'light';
  const gridColsClass = compactDesktop
    ? 'md:grid-cols-[36px_minmax(0,1fr)_86px_84px_148px]'
    : 'md:grid-cols-[36px_minmax(0,2fr)_92px_minmax(0,1fr)_88px_148px]';

  const handleHeartClick = (e: React.MouseEvent, songId: string) => {
    e.stopPropagation();
    const adding = !isFavorite(songId);
    onToggleFavorite(songId);
    if (adding) {
      setBurstHeartId(songId);
      window.setTimeout(() => {
        setBurstHeartId((prev) => (prev === songId ? null : prev));
      }, 480);
    }
  };

  if (songs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 px-6 text-center animate-hero-reveal">
        <div
          className="w-20 h-20 rounded-full overflow-hidden flex items-center justify-center mb-4"
          style={{
            background: 'radial-gradient(circle at 35% 30%, #fff8fc, #ead9f6)',
            boxShadow: 'inset 0 0 0 1px var(--img-ring)',
          }}
        >
          <PorongiSticker mood="tears" className="w-16 h-16" />
        </div>
        <h3 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
          일치하는 노래를 찾지 못했어요
        </h3>
        <p className="mt-1.5 text-sm max-w-sm" style={{ color: 'var(--text-muted)' }}>
          검색어를 줄이거나 초성(예: ㅂㅍㅈ)으로 다시 찾아보실 수 있어요.
        </p>
        <button
          type="button"
          onClick={onResetFilters}
          className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold cursor-pointer transition-transform active:scale-[0.96]"
          style={{
            backgroundColor: 'var(--text-primary)',
            color: 'var(--bg-panel)',
          }}
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>전체 목록으로 돌아가기</span>
        </button>
      </div>
    );
  }

  return (
    <div className="px-3 sm:px-6 pt-1 pb-10">
      {/* Authentic Spotify Minimal Table Header */}
      <div
        className={`hidden md:grid ${gridColsClass} gap-4 items-center px-3 py-2 text-xs font-medium border-b mb-2 select-none`}
        style={{
          color: 'var(--text-muted)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <span className="text-center">#</span>
        <span>제목</span>
        <span className="text-center">난이도</span>
        {!compactDesktop && <span>장르 · 분위기</span>}
        <span className="text-center">치즈🧀</span>
        <span className="text-right pr-2">신청</span>
      </div>

      <div key={playlistKey} className="space-y-0.5" role="list" aria-label="노래 목록">
        {songs.map((song, idx) => {
          const active = selectedSongId === song.id;
          const copied = copiedSongId === song.id;
          const fav = isFavorite(song.id);
          const bursting = burstHeartId === song.id;
          const hasYt = Boolean(extractYouTubeMeta(song.youtubeUrl));
          const fresh = isSongNew(song);
          const cascadeDelay = idx < 14 ? `${idx * 18}ms` : undefined;

          return (
            <div
              key={song.id}
              role="listitem"
              onClick={() => onSelectSong(song)}
              className={`group grid grid-cols-[minmax(0,1fr)_auto] ${gridColsClass} gap-3 md:gap-4 items-center px-2.5 sm:px-3 py-2 rounded-[8px] cursor-pointer transition-[background-color,transform] duration-150 hover:bg-[var(--bg-hover)] ${
                cascadeDelay ? 'animate-row-cascade' : ''
              }`}
              style={{
                backgroundColor: active ? 'var(--bg-active)' : undefined,
                animationDelay: cascadeDelay,
              }}
            >
              {/* Column 1: Track Number / Active Equalizer -> Clean Copy Trigger on Hover */}
              <div className="hidden md:flex items-center justify-center">
                {active ? (
                  <span
                    className="flex items-end justify-center gap-[2px] h-3.5 group-hover:hidden"
                    aria-hidden="true"
                  >
                    <span className="w-[2.5px] h-3 rounded-full bg-[var(--accent)] eq-bar-1" />
                    <span className="w-[2.5px] h-3.5 rounded-full bg-[var(--accent)] eq-bar-2" />
                    <span className="w-[2.5px] h-2.5 rounded-full bg-[var(--accent)] eq-bar-3" />
                  </span>
                ) : (
                  <span
                    className="font-display text-sm tabular-nums group-hover:hidden"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {idx + 1}
                  </span>
                )}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onCopySong(song);
                  }}
                  title="신청 문구 복사"
                  aria-label={`${song.title} 신청 문구 복사`}
                  className="hidden group-hover:flex w-7 h-7 items-center justify-center cursor-pointer transition-transform active:scale-[0.9]"
                  style={{ color: copied ? 'var(--accent)' : 'var(--text-primary)' }}
                >
                  {copied ? <Check className="w-4 h-4 stroke-[2.5]" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>

              {/* Column 2: Cover (micro-zoom on hover) + Clean Title + Inline Subtitle */}
              <div className="flex items-center gap-3 min-w-0">
                <div className="transition-transform duration-200 ease-out group-hover:scale-[1.06] shrink-0">
                  <CoverThumbnail song={song} size="sm" isActive={active} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="text-[15px] font-medium truncate leading-snug transition-colors duration-150"
                      style={{ color: active ? 'var(--accent)' : 'var(--text-primary)' }}
                    >
                      {song.title}
                    </span>
                    {fresh && (
                      <span
                        className="shrink-0 px-1.5 py-[1px] rounded text-[10px] font-extrabold tracking-wide leading-tight"
                        style={{
                          backgroundColor: 'rgba(var(--accent-rgb), 0.16)',
                          color: 'var(--accent)',
                        }}
                        title="최근 추가된 곡"
                      >
                        NEW
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 mt-0.5 min-w-0 text-[13px]" style={{ color: 'var(--text-secondary)' }}>
                    <StatusBadge status={song.status} onlySpecial subtle isLight={isLight} />
                    <span className="truncate">{song.artist}</span>
                    {song.isRecommended && (
                      <Star
                        className="w-3 h-3 shrink-0 fill-current"
                        style={{ color: 'var(--accent)' }}
                        aria-label="추천곡"
                      />
                    )}
                    {song.difficulty ? (
                      <span
                        className="md:hidden text-[11px] tabular-nums shrink-0"
                        style={{ color: 'var(--accent)' }}
                        aria-label={`난이도 ${song.difficulty}점`}
                      >
                        · ★{song.difficulty}
                      </span>
                    ) : null}
                    {song.price ? (
                      <span
                        className="md:hidden text-[11px] tabular-nums shrink-0"
                        style={{ color: song.price >= 5000 ? 'var(--accent)' : 'var(--text-muted)' }}
                      >
                        · {song.price.toLocaleString()}🧀
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>

              {/* Column 3: Difficulty Stars (Right next to Title!) */}
              <div
                className="hidden md:flex items-center justify-center text-[12px] tracking-[0.5px] whitespace-nowrap select-none"
                title={song.difficulty ? `난이도 ${song.difficulty} / 5` : '난이도 미설정'}
                aria-label={song.difficulty ? `난이도 5점 중 ${song.difficulty}점` : '난이도 미설정'}
              >
                {song.difficulty ? (
                  <span style={{ color: 'var(--accent)' }}>
                    {'★'.repeat(Math.min(5, Math.max(1, song.difficulty)))}
                    <span style={{ color: 'var(--text-muted)', opacity: 0.28 }}>
                      {'★'.repeat(Math.max(0, 5 - Math.min(5, Math.max(1, song.difficulty))))}
                    </span>
                  </span>
                ) : (
                  <span className="text-xs" style={{ color: 'var(--text-muted)', opacity: 0.55 }}>
                    -
                  </span>
                )}
              </div>

              {/* Column 4: Clean Plain-Text Genre & Mood */}
              {!compactDesktop && (
                <div className="hidden md:flex items-center gap-1 min-w-0 text-[13px] truncate" style={{ color: 'var(--text-secondary)' }}>
                  <span className="truncate">{song.genres.slice(0, 2).join(', ')}</span>
                  {song.moods && song.moods.length > 0 && (
                    <>
                      <span className="opacity-40 shrink-0">·</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onMoodClick(song.moods![0]);
                        }}
                        className="truncate hover:underline cursor-pointer"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        #{song.moods[0]}
                      </button>
                    </>
                  )}
                </div>
              )}

              {/* Column 4: Quiet Cheese Price Indicator */}
              <div
                className="hidden md:block text-center text-xs tabular-nums whitespace-nowrap font-medium"
                style={{
                  color:
                    song.price && song.price >= 5000
                      ? 'var(--accent)'
                      : song.price
                        ? 'var(--text-secondary)'
                        : 'var(--text-muted)',
                }}
              >
                {song.price ? `${song.price.toLocaleString()}🧀` : '-'}
              </div>

              {/* Column 5: Minimal Restrained Actions with Sparkle Heart Burst */}
              <div className="flex items-center justify-end gap-1.5 shrink-0">
                {hasYt && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onPreviewYoutube(song);
                    }}
                    title="미리듣기"
                    aria-label={`${song.title} 미리듣기`}
                    className="w-8 h-8 rounded-full flex items-center justify-center transition-[background-color,transform] duration-150 enabled:active:scale-[0.94] cursor-pointer hover:bg-[var(--chip-hover)]"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={(e) => handleHeartClick(e, song.id)}
                  aria-label={fav ? '찜 해제' : '찜하기'}
                  aria-pressed={fav}
                  className={`relative w-8 h-8 rounded-full flex items-center justify-center transition-[opacity,color] duration-150 cursor-pointer ${
                    fav ? 'opacity-100' : 'opacity-70 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100'
                  }`}
                  style={{
                    color: fav ? 'var(--accent)' : 'var(--text-secondary)',
                  }}
                >
                  {bursting && (
                    <span
                      className="pointer-events-none absolute inset-0 rounded-full border-2 animate-spark-ring"
                      style={{ borderColor: 'var(--accent)' }}
                      aria-hidden="true"
                    />
                  )}
                  <Heart className={`w-4 h-4 ${fav ? 'fill-current' : ''} ${bursting ? 'animate-heart-pop' : ''}`} />
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onCopySong(song);
                  }}
                  aria-label={`${song.title} 신청 복사`}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-[background-color,color,transform,box-shadow] duration-150 enabled:active:scale-[0.96] cursor-pointer hover:bg-[var(--chip-hover)]"
                  style={{
                    backgroundColor: copied ? 'var(--accent)' : 'var(--chip-bg)',
                    color: copied ? 'var(--accent-on)' : 'var(--text-primary)',
                    boxShadow: copied ? '0 4px 14px rgba(var(--accent-rgb), 0.35)' : undefined,
                  }}
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                      <span>복사됨</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3 opacity-80" />
                      <span>복사</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
