import { Copy, ExternalLink, Play, X } from 'lucide-react';
import type { Song } from '../../types/songbook';
import { extractYouTubeMeta } from '../../utils/coverArt';

interface YoutubePreviewModalProps {
  song: Song | null;
  onClose: () => void;
  onCopySong: (song: Song) => void;
}

export function YoutubePreviewModal({
  song,
  onClose,
  onCopySong,
}: YoutubePreviewModalProps) {
  if (!song) return null;
  const yt = extractYouTubeMeta(song.youtubeUrl);
  if (!yt) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-3xl border overflow-hidden animate-modal-in shadow-2xl"
        style={{
          backgroundColor: 'var(--bg-panel)',
          borderColor: 'var(--border-strong)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="px-5 py-3.5 flex items-center justify-between gap-3 border-b"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Play className="w-4 h-4 shrink-0 fill-current" style={{ color: 'var(--accent)' }} />
            <div className="min-w-0">
              <div className="text-sm font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                {song.title}
              </div>
              <div className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                {song.artist}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="플레이어 닫기"
            className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 cursor-pointer"
            style={{ backgroundColor: 'var(--chip-bg)', color: 'var(--text-secondary)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="aspect-video w-full bg-black">
          <iframe
            src={yt.embedUrl}
            title={`${song.title} 미리듣기`}
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>

        <div className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            일부 공식 음원 영상은 저작권 설정으로 외부 재생이 제한될 수 있어요.
          </p>
          <div className="flex items-center gap-2">
            <a
              href={yt.watchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              <span>YouTube에서 열기</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <button
              type="button"
              onClick={() => onCopySong(song)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold cursor-pointer"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-on)',
              }}
            >
              <Copy className="w-3.5 h-3.5" />
              <span>이 곡 신청 복사</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
