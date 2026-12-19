"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";
import type { Song, Category } from "@/lib/types";

interface Props {
  categories: Category[];
  songs: Song[];
}

const DEFAULT_COLOR = "#F0876D";
const DEFAULT_EMOJI = "🎵";

// 숙련도 라벨(미숙 등)은 카테고리와 섞이지 않도록 무시
const SKIP_TAGS = ["미숙", "숙련", "연습중"];

export default function CategorySidebar({ categories, songs }: Props) {
  const router = useRouter();
  const params = useSearchParams();
  const activeGenre = params.get("genre") ?? "";
  const activeDifficulty = params.get("difficulty") ?? "";

  const update = useCallback(
    (key: "genre" | "difficulty", value: string) => {
      const sp = new URLSearchParams(params.toString());
      const v = value === "전체" || value === "" ? "" : value;
      if (v) sp.set(key, v);
      else sp.delete(key);
      const qs = sp.toString();
      router.replace(qs ? `/?${qs}` : "/", { scroll: false });
    },
    [params, router]
  );

  // categories.json 기반 + 곡에 실제 있는 장르 보강(설정에 없는 장르도 누락 방지)
  const { items, total, countFor } = useMemo(() => {
    const catMap = new Map<string, Category>();
    for (const c of categories) catMap.set(c.name, c);
    // 곡에 설정된 장르 중 categories.json에 없는 것도 추가
    for (const s of songs) {
      if (s.genre && !catMap.has(s.genre) && !SKIP_TAGS.includes(s.genre)) {
        catMap.set(s.genre, {
          name: s.genre,
          color: DEFAULT_COLOR,
          emoji: DEFAULT_EMOJI,
        });
      }
    }
    const list = Array.from(catMap.values());
    const total = songs.length;
    const countFor = (g: string) =>
      g === "전체" ? total : songs.filter((s) => s.genre === g).length;
    return { items: list, total, countFor };
  }, [categories, songs]);

  const countDiff = (d: string) =>
    d === "전체"
      ? total
      : songs.filter((s) => (s.difficulty ?? 3) === Number(d)).length;

  const levels = ["1", "2", "3", "4", "5"];

  return (
    <>
      {/* 데스크톱: 좌측 세로 사이드바 */}
      <aside className="hidden w-60 shrink-0 lg:block">
        <div className="sticky top-24 space-y-4 rounded-5xl glass p-4">
          <div>
            <p className="mb-2 px-4 pt-1 text-xs font-bold uppercase tracking-wider text-gray-400">
              카테고리
            </p>
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => update("genre", "전체")}
                className={`group relative flex w-full items-center gap-2.5 rounded-2xl px-4 py-2.5 text-left transition-all duration-200 ${
                  !activeGenre
                    ? "bg-white/80 text-ink-800 shadow-glass"
                    : "text-ink-700 hover:bg-white/50"
                }`}
              >
                <span className="text-base">✨</span>
                <span className="flex-1 font-semibold">전체</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    !activeGenre
                      ? "bg-peach-gradient text-white"
                      : "bg-white/70 text-gray-500"
                  }`}
                >
                  {total}
                </span>
              </button>
              {items.map((c) => {
                const isActive = c.name === activeGenre;
                return (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => update("genre", c.name)}
                    className={`group relative flex w-full items-center gap-2.5 rounded-2xl px-4 py-2.5 text-left transition-all duration-200 ${
                      isActive
                        ? "bg-white/80 text-ink-800 shadow-glass"
                        : "text-ink-700 hover:bg-white/50"
                    }`}
                  >
                    {/* 컬러 점 */}
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: c.color }}
                    />
                    <span className="flex-1 font-semibold">{c.name}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        isActive
                          ? "bg-peach-gradient text-white"
                          : "bg-white/70 text-gray-500"
                      }`}
                    >
                      {countFor(c.name)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-white/40 pt-3">
            <p className="mb-2 px-4 text-xs font-bold uppercase tracking-wider text-gray-400">
              난이도
            </p>
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => update("difficulty", "전체")}
                className={`flex w-full items-center gap-2.5 rounded-2xl px-4 py-2.5 text-left transition-all duration-200 ${
                  !activeDifficulty
                    ? "bg-white/80 text-ink-800 shadow-glass"
                    : "text-ink-700 hover:bg-white/50"
                }`}
              >
                <span className="text-base">✨</span>
                <span className="flex-1 font-semibold">전체</span>
                <span className="rounded-full bg-white/70 px-2 py-0.5 text-xs font-medium text-gray-500">
                  {countDiff("전체")}
                </span>
              </button>
              {levels.map((d) => {
                const isActive = activeDifficulty === d;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => update("difficulty", d)}
                    className={`flex w-full items-center gap-2.5 rounded-2xl px-4 py-2.5 text-left transition-all duration-200 ${
                      isActive
                        ? "bg-white/80 text-ink-800 shadow-glass"
                        : "text-ink-700 hover:bg-white/50"
                    }`}
                  >
                    <span className="text-sm">
                      <span className="text-butter-300">
                        {"★".repeat(Number(d))}
                      </span>
                      <span className="text-gray-300">
                        {"★".repeat(5 - Number(d))}
                      </span>
                    </span>
                    <span className="flex-1" />
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        isActive
                          ? "bg-peach-gradient text-white"
                          : "bg-white/70 text-gray-500"
                      }`}
                    >
                      {countDiff(d)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </aside>

      {/* 모바일/태블릿: 상단 가로 스크롤 칩 */}
      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-2 lg:hidden">
        <button
          type="button"
          onClick={() => update("genre", "전체")}
          className={`flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition-all active:scale-95 ${
            !activeGenre
              ? "bg-peach-gradient text-white shadow-soft"
              : "bg-white/60 text-ink-700 backdrop-blur"
          }`}
        >
          <span>✨</span>
          <span>전체</span>
          <span
            className={`rounded-full px-1.5 text-xs ${
              !activeGenre ? "bg-white/30" : "bg-peach-100 text-peach-500"
            }`}
          >
            {total}
          </span>
        </button>
        {items.map((c) => {
          const isActive = c.name === activeGenre;
          return (
            <button
              key={c.name}
              type="button"
              onClick={() => update("genre", c.name)}
              className={`flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition-all active:scale-95 ${
                isActive ? "shadow-soft" : "bg-white/60 text-ink-700 backdrop-blur"
              }`}
              style={isActive ? { backgroundColor: c.color, color: "#fff" } : undefined}
            >
              {!isActive && (
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: c.color }}
                />
              )}
              <span>{c.name}</span>
              <span
                className={`rounded-full px-1.5 text-xs ${
                  isActive ? "bg-white/30" : "bg-peach-100 text-peach-500"
                }`}
              >
                {countFor(c.name)}
              </span>
            </button>
          );
        })}
        <span className="flex shrink-0 items-center px-2 text-gray-300">|</span>
        {levels.map((d) => {
          const isActive = activeDifficulty === d;
          return (
            <button
              key={d}
              type="button"
              onClick={() => update("difficulty", isActive ? "전체" : d)}
              className={`shrink-0 rounded-full px-3 py-2 text-sm transition-all active:scale-95 ${
                isActive
                  ? "bg-peach-gradient text-white shadow-soft"
                  : "bg-white/60 text-ink-700 backdrop-blur"
              }`}
            >
              {"★".repeat(Number(d))}
            </button>
          );
        })}
      </div>
    </>
  );
}
