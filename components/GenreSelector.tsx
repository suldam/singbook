"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import type { Category } from "@/lib/types";

interface Props {
  categories: Category[];
}

const DEFAULT_COLOR = "#A5AEE0";

export default function GenreSelector({ categories }: Props) {
  const router = useRouter();
  const params = useSearchParams();
  const activeGenre = params.get("genre") ?? "";
  const activeDifficulty = params.get("difficulty") ?? "";
  const levels = ["1", "2", "3", "4", "5"];

  const update = useCallback(
    (key: "genre" | "difficulty", value: string) => {
      const sp = new URLSearchParams(params.toString());
      const v = value === "전체" || value === "" ? "" : value;
      if (v) sp.set(key, v);
      else sp.delete(key);
      const qs = sp.toString();
      router.replace(qs ? `/roulette?${qs}` : "/roulette");
    },
    [params, router]
  );

  return (
    <div className="flex flex-col items-center gap-3">
      {/* 카테고리 칩 */}
      <div className="flex flex-wrap justify-center gap-2">
        <button
          type="button"
          onClick={() => update("genre", "전체")}
          className={`chip transition-all duration-300 active:scale-95 ${
            !activeGenre
              ? "bg-lavender-gradient text-white shadow-soft"
              : "bg-white/60 text-ink-700 backdrop-blur hover:bg-white/80"
          }`}
        >
          ✨ 전체
        </button>
        {categories.map((c) => {
          const isActive = c.name === activeGenre;
          return (
            <button
              key={c.name}
              type="button"
              onClick={() => update("genre", c.name)}
              className={`chip transition-all duration-300 active:scale-95 ${
                isActive ? "shadow-soft" : "bg-white/60 text-ink-700 backdrop-blur hover:bg-white/80"
              }`}
              style={isActive ? { backgroundColor: c.color, color: "#fff" } : undefined}
            >
              {!isActive && (
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: c.color }}
                />
              )}
              {c.name}
            </button>
          );
        })}
      </div>

      {/* 난이도 선택 */}
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        <span className="text-xs font-semibold text-gray-400">난이도</span>
        <button
          type="button"
          onClick={() => update("difficulty", "전체")}
          className={`chip px-3 py-1 text-xs transition-all active:scale-95 ${
            !activeDifficulty
              ? "bg-lavender-gradient text-white shadow-soft"
              : "bg-white/60 text-ink-700 backdrop-blur"
          }`}
        >
          전체
        </button>
        {levels.map((d) => {
          const isActive = activeDifficulty === d;
          return (
            <button
              key={d}
              type="button"
              onClick={() => update("difficulty", isActive ? "전체" : d)}
              className={`chip px-3 py-1 text-xs transition-all active:scale-95 ${
                isActive
                  ? "bg-lavender-gradient text-white shadow-soft"
                  : "bg-white/60 text-ink-700 backdrop-blur"
              }`}
            >
              <span className="text-butter-300">{"★".repeat(Number(d))}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
