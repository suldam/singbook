"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { Song } from "@/lib/types";

interface Props {
  /** 추첨 풀 (현재 선택된 카테고리의 곡들) */
  songs: Song[];
}

type SpinState = "idle" | "spinning" | "result";

function SlotCover({ song }: { song: Song }) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [song.coverUrl]);

  if (!song.coverUrl || !song.coverUrl.trim() || imgError) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-peach-100 via-cream-100 to-lavender-100 p-4 text-center">
        <span className="text-5xl" aria-hidden="true">
          🎵
        </span>
        <span className="mt-2 line-clamp-2 text-sm font-bold text-ink-800">
          {song.title}
        </span>
      </div>
    );
  }

  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={song.coverUrl}
      alt={song.title}
      onError={() => setImgError(true)}
      className="h-full w-full object-cover"
    />
  );
}

export default function Roulette({ songs }: Props) {
  const [state, setState] = useState<SpinState>("idle");
  const [result, setResult] = useState<Song | null>(null);
  const [slot, setSlot] = useState<Song | null>(null);
  const [tick, setTick] = useState(0);
  const lastSlotIdx = useRef<number>(-1);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearTimers = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  // 언마운트 시 타이머 정리
  useEffect(() => clearTimers, [clearTimers]);

  // 카테고리/난이도 필터 변경 시 진행 중인 룰렛 안전하게 초기화
  useEffect(() => {
    clearTimers();
    lastSlotIdx.current = -1;
    setState("idle");
    setResult(null);
    setSlot(null);
  }, [songs, clearTimers]);

  const pickDifferentIndex = useCallback(
    (prevIdx: number): number => {
      if (songs.length <= 1) return 0;
      const offset = 1 + Math.floor(Math.random() * (songs.length - 1));
      if (prevIdx < 0 || prevIdx >= songs.length) {
        return Math.floor(Math.random() * songs.length);
      }
      return (prevIdx + offset) % songs.length;
    },
    [songs.length]
  );

  const spin = useCallback(() => {
    if (songs.length === 0) return;
    clearTimers();

    setState("spinning");
    setResult(null);

    const winnerIdx = Math.floor(Math.random() * songs.length);
    const winner = songs[winnerIdx];

    // 회전 시 노출될 곡을 미리 골라 이미지 프리로드 (최대 14장)
    const steps = songs.length === 1 ? 1 : 14;
    const sequence: Song[] = [];
    let prevIdx = lastSlotIdx.current;
    for (let i = 0; i < steps - 1; i++) {
      const nextIdx = pickDifferentIndex(prevIdx);
      prevIdx = nextIdx;
      const candidate = songs[nextIdx];
      sequence.push(candidate);
      if (candidate.coverUrl) {
        const img = new Image();
        img.src = candidate.coverUrl;
      }
    }
    sequence.push(winner);
    if (winner.coverUrl) {
      const img = new Image();
      img.src = winner.coverUrl;
    }

    // 애니메이션이 밀리지 않도록 최소 간격 100ms부터 점점 느려짐
    let t = 0;
    sequence.forEach((picked, idx) => {
      const interval =
        idx === 0 ? 0 : 100 + Math.pow(idx / steps, 2) * 280;
      t += interval;
      const tm = setTimeout(() => {
        setSlot(picked);
        setTick((n) => n + 1);
        if (idx === sequence.length - 1) {
          lastSlotIdx.current = winnerIdx;
          setResult(winner);
          setState("result");
        }
      }, t);
      timers.current.push(tm);
    });
  }, [songs, pickDifferentIndex, clearTimers]);

  if (songs.length === 0) {
    return (
      <div className="glass flex w-full max-w-md flex-col items-center justify-center rounded-4xl py-20 text-center">
        <div className="text-6xl">🫥</div>
        <p className="mt-4 font-semibold text-ink-700">
          이 카테고리에는 뽑을 노래가 없어요
        </p>
      </div>
    );
  }

  return (
    <div className="flex w-full max-w-md flex-col items-center gap-8">
      {/* 슬롯 창 */}
      <div className="relative w-full max-w-xs">
        <div className="glass-strong relative aspect-square w-full overflow-hidden rounded-5xl p-3">
          <div className="relative h-full w-full overflow-hidden rounded-4xl bg-cream-200">
            {slot ? (
              <motion.div
                key={`${slot.id}-${tick}`}
                initial={{ y: "28%", opacity: 0.35, scale: 0.96 }}
                animate={{ y: "0%", opacity: 1, scale: 1 }}
                transition={{
                  duration: state === "spinning" ? 0.09 : 0.35,
                  ease: state === "spinning" ? "linear" : "easeOut",
                }}
                className="absolute inset-0"
              >
                <SlotCover song={slot} />
              </motion.div>
            ) : (
              <div className="flex h-full w-full items-center justify-center text-7xl">
                🎵
              </div>
            )}
          </div>
        </div>

        {/* 상태 텍스트 */}
        <div className="mt-4 text-center text-sm font-medium text-gray-500">
          {state === "spinning" ? (
            <span className="inline-flex items-center gap-1">
              뽑는 중
              <span className="inline-flex">
                <span className="animate-bounce [animation-delay:-0.2s]">.</span>
                <span className="animate-bounce [animation-delay:-0.1s]">.</span>
                <span className="animate-bounce">.</span>
              </span>
            </span>
          ) : state === "result" ? (
            <span className="font-bold text-peach-500">🎉 오늘의 곡!</span>
          ) : (
            `총 ${songs.length}곡 중에서 뽑아요`
          )}
        </div>
      </div>

      {/* 결과 카드 */}
      <AnimatePresence>
        {result && state === "result" && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 280, damping: 22 }}
            className="glass-strong w-full max-w-sm rounded-4xl p-5 text-center"
          >
            <span className="chip bg-lavender-100 font-bold text-lavender-400">
              {result.genre}
            </span>
            <h3 className="mt-3 text-2xl font-extrabold text-ink-800">
              {result.title}
            </h3>
            <p className="mt-1 text-gray-500">{result.artist}</p>
            {result.originalArtist && (
              <p className="mt-1 text-sm text-gray-400">
                원곡: {result.originalArtist}
              </p>
            )}
            {result.note && (
              <p className="mt-3 break-all rounded-2xl bg-white/70 p-3 text-sm text-ink-700">
                💬 {result.note}
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* 뽑기 버튼 */}
      <button
        type="button"
        onClick={spin}
        disabled={state === "spinning"}
        className="btn-peach text-lg disabled:cursor-not-allowed disabled:opacity-60"
      >
        {state === "result" ? "🔄 다시 뽑기" : "🎡 뽑기!"}
      </button>
    </div>
  );
}
