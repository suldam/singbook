"use client";

import { useSearchParams } from "next/navigation";
import { useMemo } from "react";
import type { Song } from "@/lib/types";
import Roulette from "./Roulette";

interface Props {
  songs: Song[];
}

export default function RouletteView({ songs }: Props) {
  const params = useSearchParams();
  const genre = params.get("genre") ?? "";
  const difficultyStr = params.get("difficulty") ?? "";
  const difficulty = difficultyStr ? Number(difficultyStr) : null;

  const pool = useMemo(() => {
    return songs.filter((s) => {
      if (genre && s.genre !== genre) return false;
      if (difficulty !== null && (s.difficulty ?? 3) !== difficulty) return false;
      return true;
    });
  }, [songs, genre, difficulty]);

  return <Roulette songs={pool} />;
}
