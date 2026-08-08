"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

interface Props {
  /** 현재 검색어 (URL query에서 읽은 값) */
  initialValue?: string;
}

/**
 * 노래 제목/아티스트 검색창.
 * URL ?q= 로 상태를 관리하여 카테고리/난이도 필터와 조합 가능.
 * 타이핑 시 디바운스(300ms) 후 URL을 갱신.
 */
export default function SearchBar({ initialValue = "" }: Props) {
  const router = useRouter();
  const params = useSearchParams();
  const [value, setValue] = useState(initialValue);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // URL의 q가 외부에서 바뀌면 입력창도 동기화
  useEffect(() => {
    setValue(params.get("q") ?? "");
  }, [params]);

  const commit = useCallback(
    (q: string) => {
      const sp = new URLSearchParams(params.toString());
      const v = q.trim();
      if (v) sp.set("q", v);
      else sp.delete("q");
      const qs = sp.toString();
      router.replace(qs ? `/?${qs}` : "/");
    },
    [params, router]
  );

  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    setValue(v);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => commit(v), 300);
  };

  const onClear = () => {
    setValue("");
    commit("");
  };

  return (
    <div className="relative w-full">
      <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
        🔍
      </span>
      <input
        type="text"
        value={value}
        onChange={onChange}
        placeholder="노래 제목 또는 아티스트 검색..."
        className="w-full rounded-full border border-white/50 bg-white/60 py-3 pl-11 pr-10 text-sm font-medium text-ink-800 shadow-card backdrop-blur outline-none transition-all placeholder:text-gray-400 focus:border-peach-300 focus:bg-white/80 focus:shadow-soft"
      />
      {value && (
        <button
          type="button"
          onClick={onClear}
          aria-label="검색어 지우기"
          className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-gray-400 shadow-sm transition hover:scale-110 hover:text-peach-500"
        >
          ✕
        </button>
      )}
    </div>
  );
}
