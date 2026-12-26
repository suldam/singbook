import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Copy, Info, Shuffle, X } from 'lucide-react';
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

const CONFETTI_PARTICLES = [
  { tx: '-88px', ty: '-64px', rot: '-160deg', color: '#F49AC1', size: 8 },
  { tx: '-54px', ty: '-92px', rot: '140deg', color: '#C9B6FF', size: 7 },
  { tx: '-18px', ty: '-104px', rot: '-210deg', color: '#FFD6EA', size: 6 },
  { tx: '24px', ty: '-98px', rot: '190deg', color: '#9DD4FF', size: 8 },
  { tx: '62px', ty: '-84px', rot: '-145deg', color: '#F49AC1', size: 7 },
  { tx: '92px', ty: '-52px', rot: '220deg', color: '#FDE68A', size: 6 },
  { tx: '-76px', ty: '18px', rot: '130deg', color: '#C9B6FF', size: 6 },
  { tx: '82px', ty: '14px', rot: '-175deg', color: '#F49AC1', size: 7 },
];

export function RandomPickerModal({
  open,
  pool,
  poolLabel,
  mode,
  onClose,
  onCopySong,
  onInspectSong,
}: RandomPickerModalProps) {
  const [picked, setPicked] = useState<Song | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [copiedNow, setCopiedNow] = useState(false);
  const [burstKey, setBurstKey] = useState(0);
  const timerRef = useRef<number | null>(null);

  const stopTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const spin = useCallback(() => {
    if (pool.length === 0) return;
    stopTimer();
    setCopiedNow(false);

    if (pool.length === 1) {
      setPicked(pool[0]);
      setSpinning(false);
      setBurstKey((prev) => prev + 1);
      return;
    }

    setSpinning(true);
    let step = 0;
    const totalSteps = 12;

    const tick = () => {
      const randomSong = pool[Math.floor(Math.random() * pool.length)];
      setPicked(randomSong);
      step += 1;

      if (step < totalSteps) {
        const delay = 40 + step * step * 1.9;
        timerRef.current = window.setTimeout(tick, delay);
      } else {
        setSpinning(false);
        setBurstKey((prev) => prev + 1);
      }
    };

    tick();
  }, [pool, stopTimer]);

  useEffect(() => {
    if (open) {
      spin();
    } else {
      stopTimer();
    }
    return stopTimer;
  }, [open, spin, stopTimer]);

  if (!open) return null;

  const ambientCover = picked ? getSongCoverImage(picked, false) : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-2xl overflow-hidden animate-modal-in"
        style={{
          backgroundColor: 'var(--bg-panel)',
          boxShadow: 'var(--shadow-soft)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Ambient Album-Cover Color Glow */}
        {ambientCover && (
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-72 overflow-hidden opacity-28 transition-opacity duration-300"
            aria-hidden="true"
          >
            <img
              src={ambientCover}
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

        <div
          className="relative z-10 px-5 pt-4 pb-3.5 flex items-center justify-between border-b"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center gap-3">
            <span
              key={spinning ? 'spin' : `win-${burstKey}`}
              className={`w-10 h-10 rounded-full overflow-hidden shrink-0 flex items-center justify-center ${
                !spinning && burstKey > 0 ? 'animate-porongi-squish' : ''
              }`}
              style={{ background: 'radial-gradient(circle at 35% 30%, #fff8fc, #ead9f6)' }}
            >
              <PorongiSticker mood={spinning ? 'bonk' : 'party'} className="w-9 h-9" />
            </span>
            <div>
              <div className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                {spinning ? '포롱이가 곡을 고르는 중...' : '오늘의 랜덤 추천곡'}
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

        <div className="relative z-10 p-6 text-center">
          {picked ? (
            <>
              {/* Album Cover Stage with Celebration Confetti Burst on Winner */}
              <div className="relative w-44 h-44 mx-auto flex items-center justify-center">
                {!spinning && burstKey > 0 && (
                  <div
                    key={burstKey}
                    className="pointer-events-none absolute inset-0 flex items-center justify-center"
                    aria-hidden="true"
                  >
                    {CONFETTI_PARTICLES.map((p, idx) => (
                      <span
                        key={idx}
                        className="absolute rounded-[2px] animate-confetti-pop"
                        style={
                          {
                            width: `${p.size}px`,
                            height: `${p.size * 0.65}px`,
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

                <div
                  className={`w-40 h-40 transition-[transform,opacity,box-shadow] duration-200 rounded-xl ${
                    spinning ? 'scale-[0.94] opacity-80' : 'scale-100 opacity-100'
                  }`}
                  style={{
                    boxShadow: spinning
                      ? '0 8px 24px rgba(0,0,0,0.4)'
                      : '0 18px 42px rgba(0,0,0,0.5), 0 0 32px rgba(var(--accent-rgb), 0.25)',
                  }}
                >
                  <CoverThumbnail song={picked} size="lg" />
                </div>
              </div>

              <h3
                className="mt-5 text-xl font-extrabold leading-snug tracking-[-0.02em] break-words"
                style={{ color: 'var(--text-primary)' }}
              >
                {picked.title}
              </h3>
              <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
                {picked.artist}
              </p>

              <div className="mt-3 flex items-center justify-center flex-wrap gap-1.5">
                <StatusBadge status={picked.status} isLight={mode === 'light'} />
                {picked.price && (
                  <span
                    className="text-[11px] font-medium px-2.5 py-0.5 rounded-full tabular-nums"
                    style={{ backgroundColor: 'var(--chip-bg)', color: 'var(--text-secondary)' }}
                  >
                    🧀 {picked.price.toLocaleString()}원
                  </span>
                )}
              </div>

              {picked.note && !spinning && (
                <p
                  className="mt-4 text-xs px-4 py-3 rounded-xl leading-relaxed animate-hero-reveal"
                  style={{
                    backgroundColor: 'var(--bg-panel-alt)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {picked.note}
                </p>
              )}

              <div className="mt-6 flex flex-col gap-2.5">
                <button
                  type="button"
                  disabled={spinning}
                  onClick={() => {
                    onCopySong(picked);
                    setCopiedNow(true);
                  }}
                  className="w-full py-3 px-4 rounded-full text-sm font-bold flex items-center justify-center gap-2 transition-transform enabled:active:scale-[0.96] disabled:opacity-45 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--accent)',
                    color: 'var(--accent-on)',
                    boxShadow: spinning ? undefined : 'var(--shadow-glow)',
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
                    <Shuffle className={`w-3.5 h-3.5 ${spinning ? 'animate-spin' : ''}`} />
                    <span>다시 뽑기</span>
                  </button>

                  <button
                    type="button"
                    disabled={spinning}
                    onClick={() => {
                      onInspectSong(picked);
                      onClose();
                    }}
                    className="py-2.5 px-3 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-[background-color,transform] enabled:active:scale-[0.96] hover:bg-[var(--chip-hover)]"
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
