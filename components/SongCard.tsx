"use client";

import { useState } from "react";
import type { Category, Song } from "@/lib/types";
import { getCategory } from "@/lib/categories";
import StarRating from "./StarRating";
import { formatPrice } from "@/lib/format";

interface Props {
  song: Song;
  category?: Category;
  onSelect: (song: Song) => void;
}

export default function SongCard({ song, category, onSelect }: Props) {
  const [imgError, setImgError] = useState(false);
  const price = formatPrice(song.price);
  const cat = category ?? getCategory(song.genre);
  const badgeStyle = { backgroundColor: cat.color };
  const hasValidCover = Boolean(song.coverUrl && song.coverUrl.trim() && !imgError);

  return (
    <button
      type="button"
      onClick={() => onSelect(song)}
      className="card-surface group flex flex-col overflow-hidden rounded-4xl text-left transition-transform duration-200 hover:-translate-y-1 hover:shadow-pop active:scale-[0.98]"
    >
      <div className="relative aspect-square w-full overflow-hidden bg-cream-200">
        {hasValidCover ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={song.coverUrl}
            alt={`${song.title} 앨범 표지`}
            loading="lazy"
            decoding="async"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-peach-100 via-cream-100 to-lavender-100 text-4xl">
            <span aria-hidden="true">🎵</span>
            <span className="mt-1 text-xs font-medium text-ink-700/60">
              커버 준비중
            </span>
          </div>
        )}
        {/* 하단 그라데이션 */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent" />
        {/* 장르 배지 + 난이도 (카드 내부 backdrop-blur 제거로 GPU 부하 감소) */}
        <div className="absolute left-2.5 top-2.5 flex items-center gap-1.5">
          <span
            className="rounded-full px-2.5 py-1 text-xs font-bold text-white shadow-sm"
            style={badgeStyle}
          >
            {song.genre}
          </span>
          <span className="flex items-center rounded-full bg-white/95 px-2 py-1 shadow-sm">
            <StarRating value={song.difficulty} />
          </span>
        </div>
        {/* 치즈(금액) 배지 */}
        {price && (
          <span className="absolute bottom-2.5 right-2.5 flex items-center gap-0.5 rounded-full bg-ink-900/80 px-2.5 py-1 text-xs font-bold text-white shadow-sm">
            🧀 {price}
          </span>
        )}
      </div>
      <div className="flex flex-col gap-0.5 p-3.5">
        <h3 className="line-clamp-1 font-bold text-ink-800">{song.title}</h3>
        <p className="line-clamp-1 text-sm text-gray-500">{song.artist}</p>
      </div>
    </button>
  );
}
