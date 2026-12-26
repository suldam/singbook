import {
  Check,
  Copy,
  ExternalLink,
  Heart,
  Play,
  X,
} from 'lucide-react';
import type { RequestFormat, Song, ThemeMode, VtuberProfile } from '../../types/songbook';
import { LANGUAGE_LABELS, STATUS_META } from '../../types/songbook';
import { formatRequestText } from '../../utils/clipboard';
import { extractYouTubeMeta, getSongCoverImage } from '../../utils/coverArt';
import { CoverThumbnail } from '../common/CoverThumbnail';
import { StatusBadge } from '../common/StatusBadge';

interface DetailPanelProps {
  profile: VtuberProfile;
  song: Song | null;
  requestFormats: RequestFormat[];
  activeFormatId: string;
  copied: boolean;
  isFavorite: boolean;
  mode: ThemeMode;
  onSelectFormat: (id: string) => void;
  onCopy: (song: Song) => void;
  onToggleFavorite: (id: string) => void;
  onPreviewYoutube: (song: Song) => void;
  onClose: () => void;
}

export function DetailPanel({
  profile,
  song,
  requestFormats,
  activeFormatId,
  copied,
  isFavorite,
  mode,
  onSelectFormat,
  onCopy,
  onToggleFavorite,
  onPreviewYoutube,
  onClose,
}: DetailPanelProps) {
  if (!song) return null;

  const activeFormat =
    requestFormats.find((f) => f.id === activeFormatId) ?? requestFormats[0];
  const previewText = activeFormat ? formatRequestText(song, activeFormat) : song.title;
  const ytMeta = extractYouTubeMeta(song.youtubeUrl);
  const mrMeta = extractYouTubeMeta(song.mrUrl);
  const ambientArt = getSongCoverImage(song, false);

  const panelContent = (
    <div className="relative flex flex-col h-full overflow-hidden">
      {/* Apple Music / Spotify Now-Playing Ambient Blurred Cover Glow */}
      {ambientArt && (
        <div
          key={`glow-${song.id}`}
          className="pointer-events-none absolute inset-x-0 top-0 h-72 overflow-hidden opacity-25 animate-cover-reveal"
          aria-hidden="true"
        >
          <img
            src={ambientArt}
            alt=""
            className="w-full h-full object-cover blur-3xl scale-125 saturate-150"
          />
          <div
            className="absolute inset-0"
            style={{
              background: 'linear-gradient(180deg, transparent 0%, var(--bg-panel) 100%)',
            }}
          />
        </div>
      )}

      {/* Header */}
      <div className="relative z-10 flex items-center justify-between px-4 pt-4 pb-3 shrink-0">
        <span className="text-sm font-bold truncate" style={{ color: 'var(--text-primary)' }}>
          선택한 곡
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="상세 패널 닫기"
          className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-colors hover:bg-[var(--chip-hover)]"
          style={{ color: 'var(--text-secondary)' }}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="relative z-10 flex-1 overflow-y-auto overscroll-contain px-4 pb-6 space-y-5">
        <div key={song.id} className="max-w-[260px] mx-auto xl:max-w-none animate-cover-reveal">
          <CoverThumbnail song={song} size="lg" />
        </div>

        {/* Title, Artist & Heart */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-xl font-extrabold leading-tight tracking-[-0.02em] break-words" style={{ color: 'var(--text-primary)' }}>
              {song.title}
            </h2>
            <p className="text-sm font-medium mt-1" style={{ color: 'var(--text-secondary)' }}>
              {song.artist}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onToggleFavorite(song.id)}
            aria-label={isFavorite ? '찜 해제' : '찜하기'}
            className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-colors hover:bg-[var(--chip-hover)]"
            style={{
              color: isFavorite ? 'var(--accent)' : 'var(--text-secondary)',
            }}
          >
            <Heart className={`w-5 h-5 ${isFavorite ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Request Copy Card */}
        <div
          className="rounded-xl p-4 space-y-3"
          style={{ backgroundColor: 'var(--bg-panel-alt)' }}
        >
          <div className="flex items-center gap-1.5 flex-wrap">
            {requestFormats.map((fmt) => {
              const active = fmt.id === activeFormat?.id;
              return (
                <button
                  key={fmt.id}
                  type="button"
                  onClick={() => onSelectFormat(fmt.id)}
                  className="px-2.5 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer"
                  style={{
                    backgroundColor: active
                      ? mode === 'dark'
                        ? '#ffffff'
                        : '#18181b'
                      : 'var(--chip-bg)',
                    color: active
                      ? mode === 'dark'
                        ? '#121212'
                        : '#ffffff'
                      : 'var(--text-secondary)',
                  }}
                >
                  {fmt.label}
                </button>
              );
            })}
          </div>

          <div
            className="rounded-lg px-3 py-2.5 text-[13px] font-medium break-all"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
            }}
          >
            {previewText}
          </div>

          <button
            type="button"
            onClick={() => onCopy(song)}
            className="w-full py-2.5 px-4 rounded-full text-sm font-bold flex items-center justify-center gap-2 transition-transform enabled:active:scale-[0.96] cursor-pointer"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-on)',
            }}
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 stroke-[2.5]" />
                <span>클립보드에 복사됨</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>신청 문구 복사하기</span>
              </>
            )}
          </button>
        </div>

        {/* Spotify "About the Artist" style VTuber Comment Card */}
        {song.note && (
          <div
            className="rounded-xl p-4 space-y-2.5"
            style={{ backgroundColor: 'var(--bg-panel-alt)' }}
          >
            <div className="flex items-center gap-2.5">
              <span
                className="w-8 h-8 rounded-full overflow-hidden shrink-0 flex items-center justify-center bg-white"
                style={{
                  boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.08)',
                }}
              >
                <img
                  src={profile.avatarUrl}
                  alt={profile.name}
                  className="w-full h-full object-cover"
                />
              </span>
              <div className="min-w-0">
                <div className="text-xs font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                  {profile.name}의 코멘트
                </div>
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  곡 메모
                </div>
              </div>
            </div>
            <p className="text-[13px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {song.note}
            </p>
          </div>
        )}

        {/* YouTube Preview & MR Card */}
        {(ytMeta || song.mrUrl) && (
          <div
            className="rounded-xl p-4 space-y-2.5"
            style={{ backgroundColor: 'var(--bg-panel-alt)' }}
          >
            <div className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
              {ytMeta && song.mrUrl ? '커버 클립 · MR 반주' : ytMeta ? '커버 · 라이브 클립' : 'MR 반주'}
            </div>
            <div className="flex flex-wrap gap-2">
              {ytMeta && (
                <>
                  <button
                    type="button"
                    onClick={() => onPreviewYoutube(song)}
                    className="flex-1 py-2 px-3 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors hover:bg-[var(--chip-hover)]"
                    style={{
                      backgroundColor: 'var(--chip-bg)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>미리듣기</span>
                  </button>
                  <a
                    href={ytMeta.watchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-2 px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1 transition-colors hover:bg-[var(--chip-hover)]"
                    style={{
                      backgroundColor: 'var(--chip-bg)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <span>YouTube</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </>
              )}
              {song.mrUrl && (
                <a
                  href={mrMeta ? mrMeta.watchUrl : song.mrUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 py-2 px-3.5 rounded-full text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors hover:opacity-90"
                  style={{
                    backgroundColor: 'rgba(var(--accent-rgb), 0.16)',
                    color: 'var(--accent)',
                  }}
                >
                  <span>MR 반주 열기</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        )}

        {/* Track Metadata Summary */}
        <div
          className="rounded-xl p-4 space-y-3"
          style={{ backgroundColor: 'var(--bg-panel-alt)' }}
        >
          <div className="flex items-center justify-between text-xs">
            <span style={{ color: 'var(--text-muted)' }}>가창 상태</span>
            <StatusBadge status={song.status} isLight={mode === 'light'} />
          </div>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
            {STATUS_META[song.status].description}
          </p>
          <div
            className="pt-2.5 border-t grid grid-cols-2 gap-2.5 text-xs"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <div>
              <div style={{ color: 'var(--text-muted)' }}>언어</div>
              <div className="font-semibold mt-0.5" style={{ color: 'var(--text-primary)' }}>
                {LANGUAGE_LABELS[song.language]}
              </div>
            </div>
            <div>
              <div style={{ color: 'var(--text-muted)' }}>{song.price ? '치즈 신청' : '가창 키'}</div>
              <div
                className="font-semibold mt-0.5 tabular-nums"
                style={{ color: song.price && song.price >= 5000 ? 'var(--accent)' : 'var(--text-primary)' }}
              >
                {song.price ? `${song.price.toLocaleString()}원` : song.key ?? '원키'}
              </div>
            </div>
            {song.difficulty && (
              <div>
                <div style={{ color: 'var(--text-muted)' }}>난이도</div>
                <div className="font-semibold mt-0.5 tracking-wider" style={{ color: 'var(--accent)' }}>
                  {'★'.repeat(Math.min(5, Math.max(1, song.difficulty)))}
                  <span style={{ color: 'var(--text-muted)', opacity: 0.35 }}>
                    {'★'.repeat(Math.max(0, 5 - song.difficulty))}
                  </span>
                </div>
              </div>
            )}
            {song.price && song.key && (
              <div>
                <div style={{ color: 'var(--text-muted)' }}>가창 키</div>
                <div className="font-semibold mt-0.5 tabular-nums" style={{ color: 'var(--text-primary)' }}>
                  {song.key}
                </div>
              </div>
            )}
          </div>

          <div className="pt-2.5 border-t flex flex-wrap gap-1.5" style={{ borderColor: 'var(--border-subtle)' }}>
            {song.genres.map((g) => (
              <span
                key={g}
                className="px-2.5 py-0.5 rounded-full text-[11px] font-medium"
                style={{ backgroundColor: 'var(--chip-bg)', color: 'var(--text-secondary)' }}
              >
                {g}
              </span>
            ))}
            {(song.moods ?? []).map((m) => (
              <span
                key={m}
                className="px-2.5 py-0.5 rounded-full text-[11px]"
                style={{ backgroundColor: 'var(--chip-bg)', color: 'var(--text-muted)' }}
              >
                #{m}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* XL Desktop Docked Spotify Right Sidebar */}
      <aside
        className="hidden xl:flex flex-col w-[320px] shrink-0 rounded-xl overflow-hidden h-full min-h-0 animate-panel-in"
        style={{
          backgroundColor: 'var(--bg-panel)',
          boxShadow: mode === 'light' ? '0 1px 2px rgba(0,0,0,0.04)' : undefined,
        }}
      >
        {panelContent}
      </aside>

      {/* Mobile / Tablet Slide-over Modal */}
      <div
        className="xl:hidden fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-sm p-0 sm:p-4"
        onClick={onClose}
      >
        <div
          className="w-full sm:max-w-md max-h-[88vh] rounded-t-2xl sm:rounded-2xl overflow-hidden animate-modal-in flex flex-col"
          style={{
            backgroundColor: 'var(--bg-panel)',
            boxShadow: 'var(--shadow-soft)',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {panelContent}
        </div>
      </div>
    </>
  );
}
