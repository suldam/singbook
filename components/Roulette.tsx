"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { Song } from "@/lib/types";

interface Props {
  /** 추첨 풀 (현재 선택된 카테고리의 곡들) */
  songs: Song[];
}

type SpinState = "idle" | "spinning" | "result";

export default function Roulette({ songs }: Props) {
  const [state, setState] = useState<SpinState>("idle");
  const [result, setResult] = useState<Song | null>(null);
  /** 슬롯에 표시되는 (빠르게 바뀌는) 곡 */
  const [slot, setSlot] = useState<Song | null>(null);
  /** 슬롯 교체 횟수 — AnimatePresence key용 */
  const [tick, setTick] = useState(0);
  const lastSlotId = useRef<string | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const pool = useMemo(() => songs, [songs]);

  const clearTimers = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  const pickDifferent = useCallback(
    (current: Song | null): Song => {
      if (pool.length === 0) return current as Song;
      if (pool.length === 1) return pool[0];
      let next = pool[Math.floor(Math.random() * pool.length)];
      while (next === current) {
        next = pool[Math.floor(Math.random() * pool.length)];
      }
      return next;
    },
    [pool]
  );

  const spin = useCallback(() => {
    if (pool.length === 0) return;
    clearTimers();

    setState("spinning");
    setResult(null);

    const winner = pool[Math.floor(Math.random() * pool.length)];

    // 빠르게 슬롯 교체 → 점점 느리게 → 멈춤 (easing)
    const steps = 14;
    let t = 0;
    const ticks: number[] = [];
    for (let i = 0; i < steps; i++) {
      const interval = 60 + Math.pow(i / steps, 2) * 320;
      t += interval;
      ticks.push(t);
    }

    ticks.forEach((delay, idx) => {
      const tm = setTimeout(() => {
        if (idx === ticks.length - 1) {
          setSlot(winner);
          setTick((n) => n + 1);
          setResult(winner);
          setState("result");
        } else {
          const next = pickDifferent(
            lastSlotId.current
              ? pool.find((s) => s.id === lastSlotId.current) ?? null
              : null
          );
          lastSlotId.current = next.id;
          setSlot(next);
          setTick((n) => n + 1);
        }
      }, delay);
      timers.current.push(tm);
    });
  }, [pool, pickDifferent, clearTimers]);

  if (pool.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-4xl glass py-20 text-center">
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
        <div className="relative aspect-square w-full overflow-hidden rounded-5xl glass-strong p-3">
          <div className="relative h-full w-full overflow-hidden rounded-4xl bg-cream-200">
            <AnimatePresence mode="wait">
              {slot && (
                <motion.div
                  key={`${slot.id}-${tick}`}
                  initial={{ y: "100%", opacity: 0 }}
                  animate={{ y: "0%", opacity: 1 }}
                  exit={{ y: "-100%", opacity: 0 }}
                  transition={{
                    duration: state === "spinning" ? 0.16 : 0.45,
                    ease: state === "spinning" ? "linear" : "easeOut",
                  }}
                  className="absolute inset-0"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={slot.coverUrl}
                    alt={slot.title}
                    className="h-full w-full object-cover"
                  />
                </motion.div>
              )}
            </AnimatePresence>

            {!slot && (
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
            "버튼을 눌러 뽑아보세요"
          )}
        </div>
      </div>

      {/* 결과 카드 */}
      <AnimatePresence>
        {result && state === "result" && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: "spring", stiffness: 280, damping: 22 }}
            className="w-full max-w-sm rounded-4xl glass-strong p-5 text-center"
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
              <p className="mt-3 rounded-2xl bg-white/60 p-3 text-sm text-ink-700">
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
