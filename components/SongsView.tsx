"use client";

import { useSearchParams } from "next/navigation";
import { useMemo } from "react";
import type { Song } from "@/lib/types";
import SongCard from "./SongCard";

interface Props {
  songs: Song[];
}

export default function SongsView({ songs }: Props) {
  const params = useSearchParams();
  const activeGenre = params.get("genre") ?? "";
  const difficultyStr = params.get("difficulty") ?? "";
  const activeDifficulty = difficultyStr ? Number(difficultyStr) : null;
  const query = (params.get("q") ?? "").trim().toLowerCase();

  const filtered = useMemo(() => {
    return songs.filter((s) => {
      if (activeGenre && s.genre !== activeGenre) return false;
      if (activeDifficulty !== null && (s.difficulty ?? 3) !== activeDifficulty)
        return false;
      if (query) {
        const haystack = `${s.title} ${s.artist}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
  }, [songs, activeGenre, activeDifficulty, query]);

  if (filtered.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-4xl glass py-24 text-center">
        <div className="text-6xl">{query ? "🔎" : "🫥"}</div>
        <p className="mt-4 font-semibold text-ink-700">
          {query
            ? `「${query}」와(과) 일치하는 노래가 없어요`
            : "이 카테고리에는 아직 노래가 없어요"}
        </p>
        <p className="mt-1 text-sm text-gray-400">
          {query ? "다른 검색어나 필터를 시도해보세요" : "다른 카테고리를 선택해보세요"}
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
      {filtered.map((song, i) => (
        <SongCard key={song.id} song={song} index={i} />
      ))}
    </div>
  );
}
