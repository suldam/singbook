"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";

export const SORT_OPTIONS = [
  { value: "newest", label: "최근 등록순" },
  { value: "oldest", label: "오래된순" },
  { value: "title-asc", label: "제목 가나다순" },
  { value: "diff-desc", label: "난이도 높은순" },
  { value: "diff-asc", label: "난이도 낮은순" },
  { value: "price-desc", label: "치즈 높은순" },
  { value: "price-asc", label: "치즈 낮은순" },
] as const;

export type SortKey = (typeof SORT_OPTIONS)[number]["value"];

export function isValidSortKey(value: string): value is SortKey {
  return SORT_OPTIONS.some((opt) => opt.value === value);
}

export default function SortSelect() {
  const router = useRouter();
  const params = useSearchParams();
  const rawSort = params.get("sort") ?? "newest";
  const currentSort: SortKey = isValidSortKey(rawSort) ? rawSort : "newest";

  const onChange = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      const value = e.target.value;
      const sp = new URLSearchParams(params.toString());
      if (value && value !== "newest") sp.set("sort", value);
      else sp.delete("sort");
      const qs = sp.toString();
      router.replace(qs ? `/?${qs}` : "/", { scroll: false });
    },
    [params, router]
  );

  return (
    <label className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/70 bg-white/80 px-3.5 py-2 text-xs font-semibold text-ink-700 shadow-card transition focus-within:border-peach-300 focus-within:bg-white sm:text-sm">
      <span className="text-gray-400" aria-hidden="true">
        ↕
      </span>
      <span className="sr-only">정렬 기준</span>
      <select
        value={currentSort}
        onChange={onChange}
        className="cursor-pointer bg-transparent pr-1 text-ink-800 outline-none"
      >
        {SORT_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </label>
  );
}
