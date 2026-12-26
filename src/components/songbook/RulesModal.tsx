import { AlertTriangle, BookOpen, ExternalLink, Sparkles, X } from 'lucide-react';
import type { SongStatus, ThemeMode, VtuberProfile } from '../../types/songbook';
import { STATUS_META } from '../../types/songbook';
import { PorongiSticker } from '../common/PorongiSticker';
import { StatusBadge } from '../common/StatusBadge';

export type GuideModalMode = 'homework' | 'guide';

interface RulesModalProps {
  modalMode: GuideModalMode | null;
  profile: VtuberProfile;
  mode: ThemeMode;
  onClose: () => void;
}

const HOMEWORK_PRICES = [
  { badge: '기본', label: '한국곡', value: '3만 치즈', primary: true },
  { badge: '추가', label: '외국곡', value: '+1만 치즈', primary: false },
  { badge: '추가', label: '초고음곡', value: '+1만 치즈', primary: false },
  { badge: '추가', label: '4분 이상곡', value: '+1만 치즈', primary: false },
];

const HOMEWORK_STEPS = [
  '라이브 채팅으로 “숙제곡 신청하고 싶어요!” 말하기',
  '설담이 곡을 들어본 뒤 OK 할 때까지 대기하기',
  'OK 사인을 받은 뒤 치즈 후원하면 신청 완료!',
];

const ALL_STATUSES: SongStatus[] = ['ready', 'one_verse', 'practicing', 'special'];

export function RulesModal({ modalMode, profile, mode, onClose }: RulesModalProps) {
  if (!modalMode) return null;

  const isHomework = modalMode === 'homework';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[88vh] rounded-2xl overflow-hidden animate-modal-in flex flex-col"
        style={{
          backgroundColor: 'var(--bg-panel)',
          boxShadow: 'var(--shadow-soft)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="px-5 py-4 flex items-center justify-between border-b shrink-0"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center gap-2.5 font-extrabold text-lg" style={{ color: 'var(--text-primary)' }}>
            <span
              className="w-9 h-9 rounded-full overflow-hidden shrink-0 flex items-center justify-center"
              style={{ background: 'radial-gradient(circle at 35% 30%, #fff8fc, #ead9f6)' }}
            >
              <PorongiSticker mood={isHomework ? 'cheese' : 'idle'} className="w-8 h-8" />
            </span>
            <span>{isHomework ? '숙제곡 신청하기' : '노래책 신청 안내'}</span>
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
          {isHomework ? (
            <>
              {/* Homework Cheese Pricing Grid */}
              <section className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold flex items-center gap-1.5" style={{ color: 'var(--text-primary)' }}>
                    <Sparkles className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                    <span>숙제곡 치즈 안내</span>
                  </h3>
                  <span
                    className="text-xs font-semibold px-2.5 py-1 rounded-full"
                    style={{ backgroundColor: 'var(--chip-bg)', color: 'var(--text-secondary)' }}
                  >
                    추가 조건 중복 합산
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {HOMEWORK_PRICES.map((item) => (
                    <div
                      key={item.label}
                      className="rounded-xl p-3.5 space-y-2 border"
                      style={{
                        backgroundColor: item.primary
                          ? 'rgba(var(--accent-rgb), 0.14)'
                          : 'var(--bg-panel-alt)',
                        borderColor: item.primary
                          ? 'rgba(var(--accent-rgb), 0.4)'
                          : 'var(--border-subtle)',
                      }}
                    >
                      <span
                        className="inline-block text-[11px] font-bold px-2 py-0.5 rounded-full"
                        style={{
                          backgroundColor: item.primary ? 'var(--accent)' : 'var(--chip-bg)',
                          color: item.primary ? 'var(--accent-on)' : 'var(--text-secondary)',
                        }}
                      >
                        {item.badge}
                      </span>
                      <div>
                        <div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                          {item.label}
                        </div>
                        <div
                          className="text-base font-extrabold mt-0.5 tabular-nums"
                          style={{ color: item.primary ? 'var(--accent)' : 'var(--text-primary)' }}
                        >
                          {item.value}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* 3-Step Request Process */}
              <section className="space-y-2.5">
                <h3 className="text-sm font-extrabold" style={{ color: 'var(--text-primary)' }}>
                  신청 방법 (3단계)
                </h3>
                <ol className="space-y-2">
                  {HOMEWORK_STEPS.map((step, idx) => (
                    <li
                      key={idx}
                      className="flex items-center gap-3 text-sm font-medium px-4 py-3 rounded-xl"
                      style={{ backgroundColor: 'var(--bg-panel-alt)', color: 'var(--text-primary)' }}
                    >
                      <span
                        className="w-6 h-6 rounded-full text-xs font-extrabold flex items-center justify-center shrink-0 tabular-nums"
                        style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-on)' }}
                      >
                        {idx + 1}
                      </span>
                      <span className="leading-snug">{step}</span>
                    </li>
                  ))}
                </ol>

                {/* Clear High-Visibility Warning */}
                <div
                  className="flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm font-bold border"
                  style={{
                    backgroundColor: 'rgba(244, 63, 94, 0.12)',
                    borderColor: 'rgba(244, 63, 94, 0.35)',
                    color: mode === 'light' ? '#be123c' : '#fda4af',
                  }}
                >
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>OK 사인 전에 먼저 주신 치즈는 그대로 쌀먹합니다!</span>
                </div>
              </section>
            </>
          ) : (
            <>
              {/* General Songbook Request Guide */}
              <section className="space-y-3">
                <h3 className="text-sm font-extrabold flex items-center gap-1.5" style={{ color: 'var(--text-primary)' }}>
                  <BookOpen className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                  <span>노래책 일반 신청 안내</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div
                    className="rounded-xl p-4 border space-y-1"
                    style={{
                      backgroundColor: 'var(--bg-panel-alt)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <div className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                      기본 노래책 곡
                    </div>
                    <div className="text-lg font-extrabold tabular-nums" style={{ color: 'var(--text-primary)' }}>
                      2,000🧀
                    </div>
                  </div>
                  <div
                    className="rounded-xl p-4 border space-y-1"
                    style={{
                      backgroundColor: 'rgba(var(--accent-rgb), 0.1)',
                      borderColor: 'rgba(var(--accent-rgb), 0.3)',
                    }}
                  >
                    <div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                      고음곡
                    </div>
                    <div className="text-lg font-extrabold tabular-nums" style={{ color: 'var(--accent)' }}>
                      5,000🧀
                    </div>
                  </div>
                  <div
                    className="rounded-xl p-4 border space-y-1"
                    style={{
                      backgroundColor: 'rgba(var(--accent-rgb), 0.14)',
                      borderColor: 'rgba(var(--accent-rgb), 0.4)',
                    }}
                  >
                    <div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                      애교곡
                    </div>
                    <div className="text-lg font-extrabold tabular-nums" style={{ color: 'var(--accent)' }}>
                      10,000🧀
                    </div>
                  </div>
                </div>

                <div
                  className="rounded-xl p-4 text-sm leading-relaxed space-y-2"
                  style={{ backgroundColor: 'var(--bg-panel-alt)', color: 'var(--text-secondary)' }}
                >
                  <p>
                    • 기본 <strong style={{ color: 'var(--text-primary)' }}>2,000🧀</strong> · 고음곡{' '}
                    <strong style={{ color: 'var(--accent)' }}>5,000🧀</strong> · 애교곡{' '}
                    <strong style={{ color: 'var(--accent)' }}>10,000🧀</strong> (곡 옆 금액을 확인해 주세요!)
                  </p>
                  <p>• 고음 곡이나 목 컨디션에 따라 거절할 수 있습니다.</p>
                </div>
              </section>

              {/* Status Legend */}
              <section className="space-y-2">
                <h3 className="text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
                  곡 상태 표기 안내
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {ALL_STATUSES.map((st) => (
                    <div
                      key={st}
                      className="p-3 rounded-xl space-y-1"
                      style={{ backgroundColor: 'var(--bg-panel-alt)' }}
                    >
                      <StatusBadge status={st} isLight={mode === 'light'} />
                      <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                        {STATUS_META[st].description}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              {profile.links.length > 0 && (
                <section>
                  <h3 className="text-xs font-bold mb-2" style={{ color: 'var(--text-muted)' }}>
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
            </>
          )}
        </div>
      </div>
    </div>
  );
}
