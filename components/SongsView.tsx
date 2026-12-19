"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import type { Category, Song } from "@/lib/types";
import { getCategory } from "@/lib/categories";
import { formatPrice } from "@/lib/format";
import SongCard from "./SongCard";
import StarRating from "./StarRating";
import { isValidSortKey, type SortKey } from "./SortSelect";

interface Props {
  songs: Song[];
  categories?: Category[];
}

const PAGE_SIZE = 30;

function SongCover({ song }: { song: Song }) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [song.coverUrl]);

  if (!song.coverUrl || !song.coverUrl.trim() || imgError) {
    return (
      <div className="flex aspect-square w-full flex-col items-center justify-center bg-gradient-to-br from-peach-100 via-cream-100 to-lavender-100 text-6xl">
        <span aria-hidden="true">🎵</span>
        <span className="mt-2 text-sm font-medium text-ink-700/60">
          커버 이미지가 없어요
        </span>
      </div>
    );
  }

  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={song.coverUrl}
      alt={`${song.title} 앨범 표지`}
      onError={() => setImgError(true)}
      className="aspect-square w-full object-cover"
    />
  );
}

export default function SongsView({ songs, categories = [] }: Props) {
  const params = useSearchParams();
  const activeGenre = params.get("genre") ?? "";
  const difficultyStr = params.get("difficulty") ?? "";
  const parsedDifficulty = difficultyStr ? Number(difficultyStr) : null;
  const activeDifficulty =
    parsedDifficulty !== null &&
    Number.isInteger(parsedDifficulty) &&
    parsedDifficulty >= 1 &&
    parsedDifficulty <= 5
      ? parsedDifficulty
      : null;
  const query = (params.get("q") ?? "").trim().toLowerCase();
  const rawSort = params.get("sort") ?? "newest";
  const sort: SortKey = isValidSortKey(rawSort) ? rawSort : "newest";

  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [selected, setSelected] = useState<Song | null>(null);

  const categoryMap = useMemo(() => {
    const map = new Map<string, Category>();
    for (const c of categories) map.set(c.name, c);
    return map;
  }, [categories]);

  // 필터/검색어/정렬이 바뀌면 보여줄 개수를 초기화
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [activeGenre, activeDifficulty, query, sort]);

  // ESC 키로 모달 닫기 + 모달 열림 시 배경 스크롤 잠금
  useEffect(() => {
    if (!selected) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [selected]);

  const filtered = useMemo(() => {
    const list = songs.filter((s) => {
      if (activeGenre && s.genre !== activeGenre) return false;
      if (activeDifficulty !== null && (s.difficulty ?? 3) !== activeDifficulty)
        return false;
      if (query) {
        const haystack = `${s.title} ${s.artist} ${s.originalArtist ?? ""}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    switch (sort) {
      case "oldest":
        return list.slice().reverse();
      case "title-asc":
        return list
          .slice()
          .sort((a, b) => a.title.localeCompare(b.title, "ko"));
      case "diff-desc":
        return list
          .slice()
          .sort((a, b) => (b.difficulty ?? 3) - (a.difficulty ?? 3));
      case "diff-asc":
        return list
          .slice()
          .sort((a, b) => (a.difficulty ?? 3) - (b.difficulty ?? 3));
      case "price-desc":
        return list.slice().sort((a, b) => (b.price ?? 0) - (a.price ?? 0));
      case "price-asc":
        return list.slice().sort((a, b) => (a.price ?? 0) - (b.price ?? 0));
      case "newest":
      default:
        return list;
    }
  }, [songs, activeGenre, activeDifficulty, query, sort]);

  const visibleSongs = useMemo(
    () => filtered.slice(0, visibleCount),
    [filtered, visibleCount]
  );
  const remaining = filtered.length - visibleSongs.length;

  const selectedCategory = selected
    ? categoryMap.get(selected.genre) ?? getCategory(selected.genre)
    : null;
  const selectedPrice = selected ? formatPrice(selected.price) : null;

  if (filtered.length === 0) {
    return (
      <div className="glass flex flex-col items-center justify-center rounded-4xl py-24 text-center">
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
    <>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
        {visibleSongs.map((song, i) => (
          <SongCard
            key={`${song.id}-${i}`}
            song={song}
            category={categoryMap.get(song.genre) ?? getCategory(song.genre)}
            onSelect={setSelected}
          />
        ))}
      </div>

      {remaining > 0 && (
        <div className="mt-6 flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}
            className="btn-ghost px-8 py-3 font-semibold shadow-card"
          >
            더 보기 ({Math.min(remaining, PAGE_SIZE)}곡 / 남은 {remaining}곡)
          </button>
          <p className="text-xs text-gray-400">
            {visibleSongs.length} / {filtered.length}곡 표시 중
          </p>
        </div>
      )}

      {/* 공용 상세 모달 (337개 개별 모달 제거) */}
      {selected && selectedCategory && (
        <div
          className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-ink-900/45 p-4 backdrop-blur-sm"
          onClick={() => setSelected(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`${selected.title} 상세 정보`}
        >
          <div
            className="glass-strong animate-float-in relative w-full max-w-sm rounded-5xl p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="absolute -right-2 -top-2 flex h-9 w-9 items-center justify-center rounded-full bg-white text-gray-500 shadow-glass transition hover:scale-110 hover:text-peach-500"
              aria-label="닫기"
            >
              ✕
            </button>
            <div className="overflow-hidden rounded-4xl shadow-pop">
              <SongCover song={selected} />
            </div>
            <div className="mt-4 text-center">
              <div className="flex items-center justify-center gap-2">
                <span
                  className="chip font-bold text-white"
                  style={{ backgroundColor: selectedCategory.color }}
                >
                  {selected.genre}
                </span>
                <span className="text-lg">
                  <StarRating value={selected.difficulty} size="md" />
                </span>
              </div>
              <h3 className="mt-3 text-xl font-extrabold text-ink-800">
                {selected.title}
              </h3>
              <p className="mt-1 text-gray-500">{selected.artist}</p>
              {selected.originalArtist && (
                <p className="mt-1 text-sm text-gray-400">
                  원곡: {selected.originalArtist}
                </p>
              )}
              {selectedPrice && (
                <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-peach-gradient px-4 py-1.5 text-base font-extrabold text-white shadow-soft">
                  🧀 {selectedPrice}
                </p>
              )}
              {selected.note && (
                <p className="mt-3 break-all rounded-2xl bg-white/70 p-3 text-sm text-ink-700">
                  💬 {selected.note}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
