import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Copy, Info, Shuffle, Sparkles, X } from 'lucide-react';
import type { Song, ThemeMode } from '../../types/songbook';
import { getSongCoverImage } from '../../utils/coverArt';
import { CoverThumbnail } from '../common/CoverThumbnail';
import { PorongiSticker } from '../common/PorongiSticker';
import { StatusBadge } from '../common/StatusBadge';

interface RandomPickerModalProps {
  open: boolean;
  pool: Song[];
  poolLabel: string;
  mode: ThemeMode;
  onClose: () => void;
  onCopySong: (song: Song) => void;
  onInspectSong: (song: Song) => void;
}

type ReelPhase = 'ready' | 'spinning' | 'landed';

const CARD_WIDTH = 148;
const CARD_GAP = 16;
const CARD_STEP = CARD_WIDTH + CARD_GAP; // 164px per slot
const WINNER_INDEX = 20;
const REEL_LENGTH = 24;
const SPIN_DURATION_MS = 2350;

const CONFETTI_PARTICLES = [
  { tx: '-118px', ty: '-72px', rot: '-210deg', color: '#DF5A94', size: 9, round: false },
  { tx: '-88px', ty: '-104px', rot: '165deg', color: '#A78BFA', size: 7, round: true },
  { tx: '-48px', ty: '-118px', rot: '-185deg', color: '#F9A8D4', size: 8, round: false },
  { tx: '-10px', ty: '-124px', rot: '220deg', color: '#FCD34D', size: 7, round: true },
  { tx: '28px', ty: '-120px', rot: '-155deg', color: '#93C5FD', size: 8, round: false },
  { tx: '68px', ty: '-102px', rot: '195deg', color: '#DF5A94', size: 7, round: true },
  { tx: '104px', ty: '-76px', rot: '-230deg', color: '#C4B5FD', size: 9, round: false },
  { tx: '124px', ty: '-24px', rot: '150deg', color: '#FDE68A', size: 7, round: true },
  { tx: '-124px', ty: '-16px', rot: '-140deg', color: '#93C5FD', size: 7, round: true },
  { tx: '-98px', ty: '42px', rot: '175deg', color: '#F9A8D4', size: 8, round: false },
  { tx: '-56px', ty: '72px', rot: '-190deg', color: '#A78BFA', size: 6, round: true },
  { tx: '64px', ty: '70px', rot: '205deg', color: '#DF5A94', size: 7, round: false },
  { tx: '106px', ty: '36px', rot: '-165deg', color: '#FCD34D', size: 8, round: true },
  { tx: '0px', ty: '84px', rot: '120deg', color: '#F9A8D4', size: 6, round: true },
];

function buildRouletteReel(pool: Song[]): Song[] {
  if (pool.length === 0) return [];
  const reel: Song[] = [];
  let prevId: string | null = null;
  for (let i = 0; i < REEL_LENGTH; i += 1) {
    let pick = pool[Math.floor(Math.random() * pool.length)];
    if (pool.length > 1 && pick.id === prevId) {
      const altIdx = (pool.indexOf(pick) + 1 + Math.floor(Math.random() * (pool.length - 1))) % pool.length;
      pick = pool[altIdx];
    }
    reel.push(pick);
    prevId = pick.id;
  }
  return reel;
}

export function RandomPickerModal({
  open,
  pool,
  poolLabel,
  mode,
  onClose,
  onCopySong,
  onInspectSong,
}: RandomPickerModalProps) {
  const [reel, setReel] = useState<Song[]>([]);
  const [phase, setPhase] = useState<ReelPhase>('ready');
  const [spinId, setSpinId] = useState(0);
  const [copiedNow, setCopiedNow] = useState(false);

  const raf1Ref = useRef<number | null>(null);
  const raf2Ref = useRef<number | null>(null);
  const landTimerRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (raf1Ref.current !== null) {
      window.cancelAnimationFrame(raf1Ref.current);
      raf1Ref.current = null;
    }
    if (raf2Ref.current !== null) {
      window.cancelAnimationFrame(raf2Ref.current);
      raf2Ref.current = null;
    }
    if (landTimerRef.current !== null) {
      window.clearTimeout(landTimerRef.current);
      landTimerRef.current = null;
    }
  }, []);

  const spin = useCallback(() => {
    if (pool.length === 0) return;
    clearTimers();
    setCopiedNow(false);

    const nextReel = buildRouletteReel(pool);
    setReel(nextReel);
    setSpinId((prev) => prev + 1);

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (pool.length === 1 || reducedMotion) {
      setPhase('landed');
      return;
    }

    // Snap cleanly to index 0, then trigger GPU-composited smooth deceleration roll on next paint
    setPhase('ready');
    raf1Ref.current = window.requestAnimationFrame(() => {
      raf2Ref.current = window.requestAnimationFrame(() => {
        setPhase('spinning');
        landTimerRef.current = window.setTimeout(() => {
          setPhase('landed');
        }, SPIN_DURATION_MS);
      });
    });
  }, [clearTimers, pool]);

  useEffect(() => {
    if (open) {
      spin();
    } else {
      clearTimers();
    }
    return clearTimers;
  }, [open, spin, clearTimers]);

  if (!open) return null;

  const winner = reel[WINNER_INDEX] ?? reel[0] ?? null;
  const isSpinning = phase !== 'landed';
  const ambientCover = phase === 'landed' && winner ? getSongCoverImage(winner, false) : null;

  // With `left-1/2` anchoring slot 0's left edge at container center,
  // shifting left by (CARD_WIDTH/2 + targetSlot * CARD_STEP) centers targetSlot to the exact subpixel.
  const targetSlot = phase === 'ready' ? 0 : WINNER_INDEX;
  const translatePx = -(CARD_WIDTH / 2 + targetSlot * CARD_STEP);
  const stripTransform = `translate3d(${translatePx}px, 0, 0)`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg rounded-3xl overflow-hidden animate-modal-in"
        style={{
          backgroundColor: 'var(--bg-panel)',
          boxShadow: 'var(--shadow-soft)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Soft Ambient Album-Cover Aura on Reveal */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-72 overflow-hidden transition-opacity duration-500"
          style={{ opacity: ambientCover ? (mode === 'light' ? 0.2 : 0.34) : 0 }}
          aria-hidden="true"
        >
          {ambientCover && (
            <img
              src={ambientCover}
              alt=""
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover blur-3xl scale-125 saturate-150"
            />
          )}
          <div
            className="absolute inset-0"
            style={{
              background: 'linear-gradient(180deg, transparent 0%, var(--bg-panel) 100%)',
            }}
          />
        </div>

        {/* Header */}
        <div
          className="relative z-10 px-5 pt-4 pb-3.5 flex items-center justify-between border-b"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center gap-3">
            <span
              key={isSpinning ? `spin-${spinId}` : `win-${spinId}`}
              className={`w-10 h-10 rounded-full overflow-hidden shrink-0 flex items-center justify-center ${
                isSpinning ? 'animate-spin-wobble' : 'animate-porongi-squish'
              }`}
              style={{
                background: 'radial-gradient(circle at 35% 30%, #fff8fc, #ead9f6)',
                boxShadow: 'inset 0 0 0 1px var(--img-ring)',
              }}
            >
              <PorongiSticker mood={isSpinning ? 'bonk' : 'party'} className="w-9 h-9" />
            </span>
            <div>
              <div className="text-sm font-extrabold flex items-center gap-1.5" style={{ color: 'var(--text-primary)' }}>
                <span>{isSpinning ? '포롱이 룰렛 돌리는 중...' : '오늘의 랜덤 당첨곡!'}</span>
                {!isSpinning && (
                  <Sparkles className="w-4 h-4 animate-sparkle-float" style={{ color: 'var(--accent)' }} />
                )}
              </div>
              <p className="text-xs mt-0.5 tabular-nums" style={{ color: 'var(--text-muted)' }}>
                {poolLabel} · {pool.length}곡 중 추첨
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-colors hover:bg-[var(--chip-hover)]"
            style={{ color: 'var(--text-secondary)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Main Stage */}
        <div className="relative z-10 pt-5 pb-6 text-center">
          {winner ? (
            <>
              {/* Center Spotlight Pointer Arrow */}
              <div className="flex justify-center mb-2" aria-hidden="true">
                <span
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold tracking-wider transition-all duration-300"
                  style={{
                    backgroundColor: !isSpinning ? 'var(--accent)' : 'rgba(var(--accent-rgb), 0.16)',
                    color: !isSpinning ? 'var(--accent-on)' : 'var(--accent)',
                    transform: !isSpinning ? 'scale(1.06)' : 'scale(1)',
                  }}
                >
                  {isSpinning ? 'PICKING ▼' : '★ WINNER ★'}
                </span>
              </div>

              {/* Horizontal Spotlight Roulette Reel Stage */}
              <div className="relative h-[184px] flex items-center overflow-hidden select-none">
                {/* Soft edge fade masks so cards appear smoothly from left & right */}
                <div
                  className="pointer-events-none absolute inset-y-0 left-0 w-24 z-20"
                  style={{
                    background: 'linear-gradient(90deg, var(--bg-panel) 0%, transparent 100%)',
                  }}
                  aria-hidden="true"
                />
                <div
                  className="pointer-events-none absolute inset-y-0 right-0 w-24 z-20"
                  style={{
                    background: 'linear-gradient(270deg, var(--bg-panel) 0%, transparent 100%)',
                  }}
                  aria-hidden="true"
                />

                {/* Center Fixed Frame Glow + Winner Halo Shockwave + Confetti */}
                <div
                  className="pointer-events-none absolute inset-0 flex items-center justify-center z-10"
                  aria-hidden="true"
                >
                  {/* Expanding Halo Ring on Land */}
                  {!isSpinning && (
                    <span
                      key={`halo-${spinId}`}
                      className="absolute w-[158px] h-[158px] rounded-[22px] border-[3px] animate-winner-halo"
                      style={{ borderColor: 'var(--accent)' }}
                    />
                  )}

                  {/* Active Spotlight Bracket Frame */}
                  <div
                    className="w-[158px] h-[158px] rounded-[20px] transition-all duration-300"
                    style={{
                      border: `2.5px solid ${!isSpinning ? 'var(--accent)' : 'rgba(var(--accent-rgb), 0.48)'}`,
                      boxShadow: !isSpinning
                        ? '0 0 0 4px rgba(var(--accent-rgb), 0.16), 0 18px 38px rgba(var(--accent-rgb), 0.28)'
                        : '0 0 0 3px rgba(var(--accent-rgb), 0.08)',
                    }}
                  />

                  {/* Pastel Confetti Burst on Winner Reveal */}
                  {!isSpinning && (
                    <div key={`confetti-${spinId}`} className="absolute inset-0 flex items-center justify-center">
                      {CONFETTI_PARTICLES.map((p, idx) => (
                        <span
                          key={idx}
                          className="absolute animate-confetti-pop"
                          style={
                            {
                              width: `${p.size}px`,
                              height: p.round ? `${p.size}px` : `${p.size * 0.58}px`,
                              borderRadius: p.round ? '999px' : '2px',
                              backgroundColor: p.color,
                              '--tx': p.tx,
                              '--ty': p.ty,
                              '--rot': p.rot,
                            } as React.CSSProperties
                          }
                        />
                      ))}
                    </div>
                  )}
                </div>

                {/* Moving Horizontal Strip (60fps GPU translate3d anchored at container horizontal center) */}
                <div
                  key={`strip-${spinId}`}
                  className="absolute left-1/2 flex items-center will-change-transform"
                  style={{
                    gap: `${CARD_GAP}px`,
                    transform: stripTransform,
                    transition:
                      phase === 'spinning'
                        ? `transform ${SPIN_DURATION_MS}ms cubic-bezier(0.08, 0.92, 0.16, 1)`
                        : 'none',
                  }}
                >
                  {reel.map((song, idx) => {
                    const isWinnerSlot = idx === WINNER_INDEX;
                    const landedWinner = phase === 'landed' && isWinnerSlot;
                    const dimmedSide = phase === 'landed' && !isWinnerSlot;

                    return (
                      <div
                        key={`${spinId}-${idx}`}
                        className={`relative shrink-0 rounded-2xl overflow-hidden transition-[opacity,transform,filter] duration-300 ${
                          landedWinner ? 'animate-winner-pop' : ''
                        }`}
                        style={{
                          width: `${CARD_WIDTH}px`,
                          height: `${CARD_WIDTH}px`,
                          opacity: dimmedSide ? 0.32 : 1,
                          transform: dimmedSide ? 'scale(0.86)' : 'scale(1)',
                          filter: dimmedSide ? 'blur(1px) saturate(0.7)' : 'none',
                          boxShadow: landedWinner
                            ? '0 14px 30px rgba(0, 0, 0, 0.25)'
                            : '0 6px 16px rgba(0, 0, 0, 0.14)',
                        }}
                      >
                        <CoverThumbnail song={song} size="lg" />

                        {/* Holographic Glass Sheen Sweep across Winning Cover */}
                        {landedWinner && (
                          <span
                            className="pointer-events-none absolute inset-y-0 w-16 animate-card-sheen"
                            style={{
                              background:
                                'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.72) 50%, transparent 100%)',
                            }}
                            aria-hidden="true"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Song Title, Artist & Badges Reveal */}
              <div className="px-6 mt-3 min-h-[116px] flex flex-col items-center justify-center">
                {isSpinning ? (
                  <div className="flex flex-col items-center gap-2.5 py-3">
                    <div className="flex items-end justify-center gap-1 h-5" aria-hidden="true">
                      <span className="w-1 h-4 rounded-full bg-[var(--accent)] eq-bar-1" />
                      <span className="w-1 h-5 rounded-full bg-[var(--accent-2)] eq-bar-2" />
                      <span className="w-1 h-3.5 rounded-full bg-[var(--accent)] eq-bar-3" />
                      <span className="w-1 h-4.5 rounded-full bg-[var(--accent-2)] eq-bar-4" />
                    </div>
                    <p className="text-sm font-bold" style={{ color: 'var(--text-secondary)' }}>
                      두근두근… 어떤 곡이 걸릴까요?
                    </p>
                  </div>
                ) : (
                  <div key={`info-${spinId}`} className="w-full animate-winner-reveal">
                    <h3
                      className="text-xl font-extrabold leading-snug tracking-[-0.02em] break-words"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {winner.title}
                    </h3>
                    <p className="mt-1 text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                      {winner.artist}
                    </p>

                    <div className="mt-3 flex items-center justify-center flex-wrap gap-1.5">
                      <StatusBadge status={winner.status} isLight={mode === 'light'} />
                      {winner.difficulty ? (
                        <span
                          className="text-[11px] font-bold px-2.5 py-0.5 rounded-full"
                          style={{
                            backgroundColor: 'rgba(var(--accent-rgb), 0.14)',
                            color: 'var(--accent)',
                          }}
                        >
                          {'★'.repeat(Math.min(5, Math.max(1, winner.difficulty)))}
                        </span>
                      ) : null}
                      {winner.price ? (
                        <span
                          className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full tabular-nums"
                          style={{ backgroundColor: 'var(--chip-bg)', color: 'var(--text-secondary)' }}
                        >
                          {winner.price.toLocaleString()}🧀
                        </span>
                      ) : null}
                    </div>

                    {winner.note && (
                      <p
                        className="mt-3.5 text-xs px-4 py-2.5 rounded-xl leading-relaxed"
                        style={{
                          backgroundColor: 'var(--bg-panel-alt)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        {winner.note}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="px-6 mt-5 flex flex-col gap-2.5">
                <button
                  type="button"
                  disabled={isSpinning}
                  onClick={() => {
                    onCopySong(winner);
                    setCopiedNow(true);
                  }}
                  className="w-full py-3 px-4 rounded-full text-sm font-bold flex items-center justify-center gap-2 transition-transform enabled:active:scale-[0.96] disabled:opacity-45 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--accent)',
                    color: 'var(--accent-on)',
                    boxShadow: isSpinning ? undefined : 'var(--shadow-glow)',
                  }}
                >
                  {copiedNow ? (
                    <>
                      <Check className="w-4 h-4 stroke-[2.5]" />
                      <span>신청 문구 복사 완료</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>이 곡 신청 문구 복사하기</span>
                    </>
                  )}
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={spin}
                    className="py-2.5 px-3 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-[background-color,transform] enabled:active:scale-[0.96] hover:bg-[var(--chip-hover)]"
                    style={{
                      backgroundColor: 'var(--chip-bg)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <Shuffle className={`w-3.5 h-3.5 ${isSpinning ? 'animate-spin' : ''}`} />
                    <span>다시 뽑기</span>
                  </button>

                  <button
                    type="button"
                    disabled={isSpinning}
                    onClick={() => {
                      onInspectSong(winner);
                      onClose();
                    }}
                    className="py-2.5 px-3 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-[background-color,transform] enabled:active:scale-[0.96] hover:bg-[var(--chip-hover)] disabled:opacity-45"
                    style={{
                      backgroundColor: 'var(--chip-bg)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <Info className="w-3.5 h-3.5" />
                    <span>상세 보기</span>
                  </button>
                </div>
              </div>
            </>
          ) : (
            <p className="py-8 text-sm" style={{ color: 'var(--text-muted)' }}>
              추첨할 수 있는 곡이 없습니다.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
