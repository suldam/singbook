import { Check, Copy, Heart, PanelRight, Play, Shuffle } from 'lucide-react';
import type { RequestFormat, Song, ThemeMode } from '../../types/songbook';
import { formatRequestText } from '../../utils/clipboard';
import { extractYouTubeMeta } from '../../utils/coverArt';
import { CoverThumbnail } from '../common/CoverThumbnail';
import { PorongiSticker } from '../common/PorongiSticker';

interface BottomActionBarProps {
  song: Song | null;
  requestFormats: RequestFormat[];
  activeFormatId: string;
  copied: boolean;
  isFavorite: boolean;
  detailOpen: boolean;
  mode: ThemeMode;
  onSelectFormat: (id: string) => void;
  onCopy: (song: Song) => void;
  onToggleFavorite: (id: string) => void;
  onPreviewYoutube: (song: Song) => void;
  onOpenRandom: () => void;
  onToggleDetail: () => void;
}

export function BottomActionBar({
  song,
  requestFormats,
  activeFormatId,
  copied,
  isFavorite,
  detailOpen,
  mode,
  onSelectFormat,
  onCopy,
  onToggleFavorite,
  onPreviewYoutube,
  onOpenRandom,
  onToggleDetail,
}: BottomActionBarProps) {
  const activeFormat =
    requestFormats.find((f) => f.id === activeFormatId) ?? requestFormats[0];
  const hasYt = Boolean(song && extractYouTubeMeta(song.youtubeUrl));
  const previewText = song && activeFormat ? formatRequestText(song, activeFormat) : '';

  return (
    <div
      className="relative hidden lg:flex items-center justify-between gap-4 h-[78px] px-4 shrink-0 overflow-hidden"
      style={{
        backgroundColor: mode === 'dark' ? '#000000' : '#ffffff',
        borderTop: mode === 'light' ? '1px solid var(--border-subtle)' : undefined,
      }}
    >
      {/* Subtle Living Sakura-Lilac Shimmer Hairline when a track is active */}
      {song && (
        <div
          className="pointer-events-none absolute top-0 inset-x-0 h-[1.5px] overflow-hidden"
          style={{ backgroundColor: 'rgba(var(--accent-rgb), 0.14)' }}
          aria-hidden="true"
        >
          <span
            className="block h-full w-1/3 animate-dock-shimmer"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, var(--accent) 50%, var(--accent-2) 85%, transparent 100%)',
            }}
          />
        </div>
      )}

      {/* Left: Now Selected Track (Spotify Player Left Slot) */}
      <div className="flex items-center gap-3 w-[300px] min-w-0">
        {song ? (
          <>
            <button
              key={song.id}
              type="button"
              onClick={onToggleDetail}
              className="flex items-center gap-3 min-w-0 text-left cursor-pointer group animate-hero-reveal"
            >
              <CoverThumbnail song={song} size="md" />
              <div className="min-w-0">
                <div
                  className="text-sm font-semibold truncate group-hover:underline"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {song.title}
                </div>
                <div className="text-xs truncate mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                  {song.artist}
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => onToggleFavorite(song.id)}
              aria-label={isFavorite ? '찜 해제' : '찜하기'}
              className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-colors hover:bg-[var(--chip-bg)]"
              style={{ color: isFavorite ? 'var(--accent)' : 'var(--text-muted)' }}
            >
              <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
            </button>
          </>
        ) : (
          <div className="flex items-center gap-2.5 pl-1 group">
            <span
              className="w-9 h-9 rounded-full overflow-hidden shrink-0 flex items-center justify-center transition-transform duration-200 group-hover:scale-110"
              style={{ background: 'radial-gradient(circle at 35% 30%, #fff8fc, #ead9f6)' }}
            >
              <PorongiSticker mood="idle" className="w-8 h-8" />
            </span>
            <span className="text-xs leading-snug" style={{ color: 'var(--text-muted)' }}>
              곡을 선택하거나 복사하면 하단 퀵바에 표시됩니다
            </span>
          </div>
        )}
      </div>

      {/* Center: Spotify Transport-Style Request Format & Instant Copy */}
      <div className="flex-1 flex flex-col items-center justify-center gap-1.5 max-w-xl min-w-0">
        <div className="flex items-center gap-1">
          {requestFormats.map((fmt) => {
            const active = fmt.id === activeFormat?.id;
            return (
              <button
                key={fmt.id}
                type="button"
                onClick={() => onSelectFormat(fmt.id)}
                className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold transition-colors cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--chip-hover)' : 'transparent',
                  color: active ? 'var(--text-primary)' : 'var(--text-muted)',
                }}
              >
                {fmt.label}
              </button>
            );
          })}
        </div>

        <div className="w-full flex items-center justify-center gap-2 min-w-0">
          <div
            className="px-3.5 py-1.5 rounded-full text-xs truncate max-w-md"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              color: song ? 'var(--text-primary)' : 'var(--text-muted)',
            }}
          >
            {song ? previewText : activeFormat?.template ?? '!신청 가수 - 곡명'}
          </div>

          {song && (
            <button
              type="button"
              onClick={() => onCopy(song)}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold shrink-0 transition-transform enabled:active:scale-[0.96] cursor-pointer"
              style={{
                backgroundColor: copied ? 'var(--accent)' : mode === 'dark' ? '#ffffff' : '#18181b',
                color: copied ? 'var(--accent-on)' : mode === 'dark' ? '#121212' : '#ffffff',
              }}
            >
              {copied ? <Check className="w-3.5 h-3.5 stroke-[2.5]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? '복사됨' : '복사'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Right: Quiet Utility Icons (Spotify Player Right Slot) */}
      <div className="flex items-center justify-end gap-1.5 w-[240px] shrink-0">
        {song && hasYt && (
          <button
            type="button"
            onClick={() => onPreviewYoutube(song)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors hover:bg-[var(--chip-hover)]"
            style={{
              backgroundColor: 'var(--chip-bg)',
              color: 'var(--text-primary)',
            }}
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>미리듣기</span>
          </button>
        )}

        <button
          type="button"
          onClick={onOpenRandom}
          title="랜덤 곡 뽑기"
          aria-label="랜덤 곡 뽑기"
          className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-colors hover:bg-[var(--chip-bg)]"
          style={{ color: 'var(--text-secondary)' }}
        >
          <Shuffle className="w-4 h-4" />
        </button>

        {song && (
          <button
            type="button"
            onClick={onToggleDetail}
            title="곡 상세 패널 토글"
            aria-label="곡 상세 패널 토글"
            className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-colors hover:bg-[var(--chip-bg)]"
            style={{ color: detailOpen ? 'var(--accent)' : 'var(--text-secondary)' }}
          >
            <PanelRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
