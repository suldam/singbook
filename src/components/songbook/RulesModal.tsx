import { ExternalLink, X } from 'lucide-react';
import type { SongStatus, ThemeMode, VtuberProfile } from '../../types/songbook';
import { STATUS_META } from '../../types/songbook';
import { PorongiSticker } from '../common/PorongiSticker';
import { StatusBadge } from '../common/StatusBadge';

interface RulesModalProps {
  open: boolean;
  profile: VtuberProfile;
  mode: ThemeMode;
  onClose: () => void;
}

const ALL_STATUSES: SongStatus[] = ['ready', 'one_verse', 'practicing', 'special'];

export function RulesModal({ open, profile, mode, onClose }: RulesModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[85vh] rounded-2xl overflow-hidden animate-modal-in flex flex-col"
        style={{
          backgroundColor: 'var(--bg-panel)',
          boxShadow: 'var(--shadow-soft)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="px-5 py-4 flex items-center justify-between border-b shrink-0"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center gap-2.5 font-bold text-base" style={{ color: 'var(--text-primary)' }}>
            <span
              className="w-8 h-8 rounded-full overflow-hidden shrink-0 flex items-center justify-center"
              style={{ background: 'radial-gradient(circle at 35% 30%, #fff8fc, #ead9f6)' }}
            >
              <PorongiSticker mood="cheese" className="w-7 h-7" />
            </span>
            <span>노래 신청 안내</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer hover:bg-[var(--chip-hover)]"
            style={{ color: 'var(--text-secondary)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain p-5 space-y-6">
          <section>
            <h3 className="text-xs font-bold mb-2.5" style={{ color: 'var(--text-muted)' }}>
              신청 전 확인 사항
            </h3>
            <ul className="space-y-2">
              {profile.rules.map((rule, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-3 text-sm leading-relaxed px-3.5 py-2.5 rounded-xl"
                  style={{ backgroundColor: 'var(--bg-panel-alt)', color: 'var(--text-primary)' }}
                >
                  <span
                    className="text-xs font-bold mt-0.5 tabular-nums shrink-0"
                    style={{ color: 'var(--accent)' }}
                  >
                    {idx + 1}.
                  </span>
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h3 className="text-xs font-bold mb-2.5" style={{ color: 'var(--text-muted)' }}>
              곡 상태 표기 안내
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {ALL_STATUSES.map((st) => (
                <div
                  key={st}
                  className="p-3 rounded-xl space-y-1.5"
                  style={{ backgroundColor: 'var(--bg-panel-alt)' }}
                >
                  <StatusBadge status={st} isLight={mode === 'light'} />
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                    {STATUS_META[st].description}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {profile.links.length > 0 && (
            <section>
              <h3 className="text-xs font-bold mb-2.5" style={{ color: 'var(--text-muted)' }}>
                채널 · 커뮤니티
              </h3>
              <div className="flex flex-wrap gap-2">
                {profile.links.map((link) => (
                  <a
                    key={link.label}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition-colors hover:bg-[var(--chip-hover)]"
                    style={{
                      backgroundColor: 'var(--chip-bg)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <span>{link.label}</span>
                    <ExternalLink className="w-3 h-3 opacity-70" />
                  </a>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
