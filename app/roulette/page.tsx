import { Suspense } from "react";
import { getAllSongs, getMergedCategories } from "@/lib/songs";
import RouletteView from "@/components/RouletteView";
import GenreSelector from "@/components/GenreSelector";

export const dynamic = "force-dynamic";

export default function RoulettePage() {
  const songs = getAllSongs();
  const categories = getMergedCategories(songs);

  return (
    <div className="flex flex-col items-center gap-8 py-6">
      <div className="flex flex-col items-center gap-2 text-center">
        <h1 className="bg-gradient-to-r from-peach-500 to-lavender-400 bg-clip-text text-3xl font-extrabold text-transparent sm:text-4xl">
          🎡 랜덤 뽑기
        </h1>
        <p className="text-sm text-gray-500">
          카테고리를 고르고 버튼을 누르면 오늘 부를 노래를 뽑아드려요
        </p>
      </div>

      <Suspense
        fallback={
          <div className="h-10 w-48 animate-pulse rounded-full bg-white/50" />
        }
      >
        <GenreSelector categories={categories} />
      </Suspense>

      <Suspense fallback={null}>
        <RouletteView songs={songs} />
      </Suspense>
    </div>
  );
}
