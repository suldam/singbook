import { Suspense } from "react";
import { getAllSongs, getMergedCategories } from "@/lib/songs";
import CategorySidebar from "@/components/CategorySidebar";
import SongsView from "@/components/SongsView";
import SearchBar from "@/components/SearchBar";
import SortSelect from "@/components/SortSelect";
import HomeworkBanner from "@/components/HomeworkBanner";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const songs = getAllSongs();
  const categories = getMergedCategories(songs);

  return (
    <div className="flex flex-col gap-5">
      <HomeworkBanner />

      <div className="flex flex-col gap-4 lg:flex-row lg:gap-8">
        <Suspense fallback={null}>
          <CategorySidebar categories={categories} songs={songs} />
        </Suspense>

        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-col gap-1">
              <h1 className="bg-gradient-to-r from-peach-500 to-lavender-400 bg-clip-text text-2xl font-extrabold text-transparent sm:text-3xl">
                🎶 노래책
              </h1>
              <p className="text-sm text-gray-500">
                총 {songs.length}곡이 등록되어 있어요
              </p>
            </div>
            <Suspense
              fallback={
                <div className="h-9 w-28 animate-pulse rounded-full bg-white/50" />
              }
            >
              <SortSelect />
            </Suspense>
          </div>

          <Suspense
            fallback={
              <div className="h-12 w-full animate-pulse rounded-full bg-white/50" />
            }
          >
            <SearchBar />
          </Suspense>

          <Suspense fallback={null}>
            <SongsView songs={songs} categories={categories} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
