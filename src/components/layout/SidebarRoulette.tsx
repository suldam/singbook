import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Copy, Info, Shuffle, Sparkles } from 'lucide-react';
import type { Song, ThemeMode } from '../../types/songbook';
import { CoverThumbnail } from '../common/CoverThumbnail';

interface SidebarRouletteProps {
  pool: Song[];
  poolLabel: string;
  mode: ThemeMode;
  onCopySong: (song: Song) => void;
  onInspectSong: (song: Song) => void;
}

type DrumPhase = 'idle' | 'ready' | 'spinning' | 'landed';

const ROW_HEIGHT = 54;
const WINNER_INDEX = 22;
const REEL_LENGTH = 26;
const SPIN_DURATION_MS = 2400;

const MINI_CONFETTI = [
  { tx: '-74px', ty: '-36px', rot: '-180deg', color: '#DF5A94', size: 6 },
  { tx: '-42px', ty: '-48px', rot: '150deg', color: '#A78BFA', size: 5 },
  { tx: '-8px', ty: '-52px', rot: '-140deg', color: '#FCD34D', size: 6 },
  { tx: '30px', ty: '-48px', rot: '170deg', color: '#93C5FD', size: 5 },
  { tx: '68px', ty: '-34px', rot: '-200deg', color: '#DF5A94', size: 6 },
  { tx: '-64px', ty: '28px', rot: '160deg', color: '#F9A8D4', size: 5 },
  { tx: '64px', ty: '30px', rot: '-150deg', color: '#A78BFA', size: 5 },
  { tx: '0px', ty: '42px', rot: '120deg', color: '#FDE68A', size: 5 },
];

function buildDrumReel(pool: Song[]): Song[] {
  if (pool.length === 0) return [];
  const reel: Song[] = [];
  let prevId: string | null = null;
  for (let i = 0; i < REEL_LENGTH; i += 1) {
    let pick = pool[Math.floor(Math.random() * pool.length)];
    if (pool.length > 1 && pick.id === prevId) {
      const altIdx =
        (pool.indexOf(pick) + 1 + Math.floor(Math.random() * (pool.length - 1))) % pool.length;
      pick = pool[altIdx];
    }
    reel.push(pick);
    prevId = pick.id;
  }
  return reel;
}

export function SidebarRoulette({
  pool,
  poolLabel,
  mode,
  onCopySong,
  onInspectSong,
}: SidebarRouletteProps) {
  const [reel, setReel] = useState<Song[]>(() => buildDrumReel(pool));
  const [phase, setPhase] = useState<DrumPhase>('idle');
  const [spinId, setSpinId] = useState(0);
  const [copiedNow, setCopiedNow] = useState(false);

  const raf1Ref = useRef<number | null>(null);
  const raf2Ref = useRef<number | null>(null);
  const landTimerRef = useRef<number | null>(null);
  const copiedTimerRef = useRef<number | null>(null);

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

  // Refresh idle preview reel cleanly if pool changes (e.g. switching genre) while not spinning
  useEffect(() => {
    if (phase === 'idle') {
      setReel(buildDrumReel(pool));
    }
  }, [pool, phase]);

  useEffect(() => {
    return () => {
      clearTimers();
      if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
    };
  }, [clearTimers]);

  const handleSpin = useCallback(() => {
    if (pool.length === 0) return;
    clearTimers();
    setCopiedNow(false);

    const nextReel = buildDrumReel(pool);
    setReel(nextReel);
    setSpinId((prev) => prev + 1);

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (pool.length === 1 || reducedMotion) {
      setPhase('landed');
      return;
    }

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

  const isSpinning = phase === 'ready' || phase === 'spinning';
  const isLanded = phase === 'landed';
  const activeSlot = phase === 'idle' ? 2 : phase === 'ready' ? 0 : WINNER_INDEX;
  const currentSong = reel[activeSlot] ?? reel[0] ?? null;
  const translateY = -(ROW_HEIGHT / 2 + activeSlot * ROW_HEIGHT);

  const handleCopyWinner = () => {
    if (!currentSong) return;
    onCopySong(currentSong);
    setCopiedNow(true);
    if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
    copiedTimerRef.current = window.setTimeout(() => setCopiedNow(false), 1800);
  };

  return (
    <section
      aria-label="랜덤 노래 룰렛"
      className="rounded-xl p-3.5 space-y-2.5 shrink-0"
      style={{
        backgroundColor: 'var(--bg-panel)',
        boxShadow: mode === 'light' ? '0 1px 2px rgba(0,0,0,0.04)' : undefined,
      }}
    >
      {/* Roulette Header (Clean Typography, No Sticker Icon) */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[13px] font-extrabold flex items-center gap-1.5 leading-tight" style={{ color: 'var(--text-primary)' }}>
            <span>랜덤 룰렛</span>
            {isLanded && (
              <Sparkles className="w-3.5 h-3.5 animate-sparkle-float shrink-0" style={{ color: 'var(--accent)' }} />
            )}
          </div>
          <div className="text-[11px] truncate tabular-nums mt-0.5" style={{ color: 'var(--text-muted)' }}>
            {poolLabel} · {pool.length}곡
          </div>
        </div>

        <span
          className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full shrink-0 transition-colors"
          style={{
            backgroundColor: isLanded
              ? 'var(--accent)'
              : isSpinning
                ? 'rgba(var(--accent-rgb), 0.18)'
                : 'var(--chip-bg)',
            color: isLanded
              ? 'var(--accent-on)'
              : isSpinning
                ? 'var(--accent)'
                : 'var(--text-muted)',
          }}
        >
          {isSpinning ? 'SPIN' : isLanded ? 'PICK!' : 'READY'}
        </span>
      </div>

      {/* Tall Vertical Slot-Machine Drum Window (Shows 4-5 rows for rich roulette feel) */}
      <div
        role="button"
        tabIndex={0}
        onClick={handleSpin}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleSpin();
          }
        }}
        title="클릭해서 랜덤 룰렛 돌리기"
        className="relative h-[216px] rounded-xl overflow-hidden cursor-pointer border select-none"
        style={{
          backgroundColor: 'var(--bg-panel-alt)',
          borderColor: isLanded
            ? 'rgba(var(--accent-rgb), 0.5)'
            : isSpinning
              ? 'rgba(var(--accent-rgb), 0.35)'
              : 'var(--border-subtle)',
        }}
      >
        {/* Top & Bottom Cylindrical Drum Fade Masks */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-14 z-20"
          style={{
            background: 'linear-gradient(180deg, var(--bg-panel-alt) 12%, transparent 100%)',
          }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-14 z-20"
          style={{
            background: 'linear-gradient(0deg, var(--bg-panel-alt) 12%, transparent 100%)',
          }}
          aria-hidden="true"
        />

        {/* Center Selection Window Band + Side Pointer Ticks */}
        <div
          className="pointer-events-none absolute inset-x-1.5 top-1/2 -translate-y-1/2 h-[54px] rounded-lg z-10 transition-all duration-300"
          style={{
            backgroundColor: isLanded
              ? 'rgba(var(--accent-rgb), 0.14)'
              : 'rgba(var(--accent-rgb), 0.08)',
            border: `1.5px solid ${
              isLanded ? 'var(--accent)' : 'rgba(var(--accent-rgb), 0.38)'
            }`,
            boxShadow: isLanded ? '0 0 18px rgba(var(--accent-rgb), 0.2)' : undefined,
          }}
          aria-hidden="true"
        >
          {/* Left Pointer Arrow */}
          <span
            className={`absolute -left-1 top-1/2 -translate-y-1/2 text-[10px] leading-none ${
              isSpinning ? 'animate-ticker-tick' : ''
            }`}
            style={{ color: 'var(--accent)' }}
          >
            ▸
          </span>
          {/* Right Pointer Arrow */}
          <span
            className={`absolute -right-1 top-1/2 -translate-y-1/2 text-[10px] leading-none ${
              isSpinning ? 'animate-ticker-tick' : ''
            }`}
            style={{ color: 'var(--accent)' }}
          >
            ◂
          </span>

          {/* Diagonal Glass Sheen Sweep on Winner Land */}
          {isLanded && (
            <span
              key={`sheen-${spinId}`}
              className="absolute inset-y-0 w-14 animate-card-sheen"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.68) 50%, transparent 100%)',
              }}
            />
          )}
        </div>

        {/* Miniature Pastel Confetti Burst on Winner Land */}
        {isLanded && (
          <div
            key={`confetti-${spinId}`}
            className="pointer-events-none absolute inset-0 flex items-center justify-center z-30"
            aria-hidden="true"
          >
            {MINI_CONFETTI.map((p, idx) => (
              <span
                key={idx}
                className="absolute rounded-full animate-confetti-pop"
                style={
                  {
                    width: `${p.size}px`,
                    height: `${p.size}px`,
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

        {/* 60fps Vertical Moving Reel (Mystery `?` slots when idle before first spin) */}
        {phase === 'idle' ? (
          <div className="h-full flex flex-col justify-center">
            {[-1, 0, 1].map((offset) => {
              const isCenter = offset === 0;
              return (
                <div
                  key={offset}
                  className="flex items-center gap-2.5 px-3 shrink-0"
                  style={{
                    height: `${ROW_HEIGHT}px`,
                    opacity: isCenter ? 1 : 0.35,
                  }}
                >
                  <div
                    className="w-9 h-9 rounded-[7px] shrink-0 flex items-center justify-center font-display text-base font-extrabold"
                    style={{
                      backgroundColor: isCenter
                        ? 'rgba(var(--accent-rgb), 0.16)'
                        : 'var(--chip-bg)',
                      color: isCenter ? 'var(--accent)' : 'var(--text-muted)',
                    }}
                  >
                    ?
                  </div>
                  <div className="min-w-0 flex-1">
                    <div
                      className="text-[13px] font-extrabold tracking-widest leading-tight"
                      style={{
                        color: isCenter ? 'var(--accent)' : 'var(--text-muted)',
                      }}
                    >
                      {isCenter ? '? ? ?' : '· · ·'}
                    </div>
                    <div
                      className="text-[11px] truncate leading-tight mt-0.5"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {isCenter ? '룰렛을 돌려 랜덤 곡 뽑기' : '???'}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : reel.length > 0 ? (
          <div
            key={`drum-${spinId}`}
            className="absolute inset-x-0 top-1/2 flex flex-col will-change-transform"
            style={{
              transform: `translate3d(0, ${translateY}px, 0)`,
              transition:
                phase === 'spinning'
                  ? `transform ${SPIN_DURATION_MS}ms cubic-bezier(0.06, 0.92, 0.14, 1)`
                  : 'none',
            }}
          >
            {reel.map((song, idx) => {
              const dist = Math.abs(idx - activeSlot);
              const isSelected = dist === 0 && !isSpinning;
              const rowOpacity = isSpinning
                ? 0.92
                : dist === 0
                  ? 1
                  : dist === 1
                    ? 0.55
                    : 0.25;

              return (
                <div
                  key={`${spinId}-${idx}`}
                  className="flex items-center gap-2.5 px-3 shrink-0"
                  style={{
                    height: `${ROW_HEIGHT}px`,
                    opacity: rowOpacity,
                    transition: 'opacity 250ms ease',
                  }}
                >
                  <div className="w-9 h-9 rounded-[7px] overflow-hidden shrink-0">
                    <CoverThumbnail song={song} size="sm" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div
                      className="text-[13px] font-bold truncate leading-tight"
                      style={{
                        color: isSelected && isLanded ? 'var(--accent)' : 'var(--text-primary)',
                      }}
                    >
                      {song.title}
                    </div>
                    <div className="text-[11px] truncate leading-tight mt-0.5" style={{ color: 'var(--text-muted)' }}>
                      {song.artist}
                      {song.price ? ` · ${song.price.toLocaleString()}🧀` : ''}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="h-full flex items-center justify-center text-xs" style={{ color: 'var(--text-muted)' }}>
            추첨할 곡이 없어요
          </div>
        )}
      </div>

      {/* Controls: Spin Button + Quick Copy & Inspect when Landed */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={pool.length === 0}
          onClick={handleSpin}
          className="flex-1 py-2 px-3 rounded-full text-xs font-extrabold flex items-center justify-center gap-1.5 transition-transform enabled:active:scale-[0.96] disabled:opacity-40 cursor-pointer"
          style={{
            backgroundColor: 'var(--accent)',
            color: 'var(--accent-on)',
            boxShadow: isSpinning ? undefined : '0 4px 14px rgba(var(--accent-rgb), 0.25)',
          }}
        >
          <Shuffle className={`w-3.5 h-3.5 ${isSpinning ? 'animate-spin' : ''}`} />
          <span>{isSpinning ? '돌아가는 중...' : isLanded ? '다시 돌리기' : '룰렛 돌리기'}</span>
        </button>

        {isLanded && currentSong && (
          <>
            <button
              type="button"
              onClick={handleCopyWinner}
              title={`『${currentSong.title}』 신청 복사`}
              aria-label="당첨곡 신청 문구 복사"
              className="h-8 px-2.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors hover:bg-[var(--chip-hover)] shrink-0"
              style={{
                backgroundColor: copiedNow ? 'rgba(var(--accent-rgb), 0.16)' : 'var(--chip-bg)',
                color: copiedNow ? 'var(--accent)' : 'var(--text-primary)',
              }}
            >
              {copiedNow ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3 h-3" />}
              <span>{copiedNow ? '복사됨' : '복사'}</span>
            </button>
            <button
              type="button"
              onClick={() => onInspectSong(currentSong)}
              title="당첨곡 상세 보기"
              aria-label="당첨곡 상세 보기"
              className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-colors hover:bg-[var(--chip-hover)] shrink-0"
              style={{ backgroundColor: 'var(--chip-bg)', color: 'var(--text-secondary)' }}
            >
              <Info className="w-3.5 h-3.5" />
            </button>
          </>
        )}
      </div>
    </section>
  );
}
