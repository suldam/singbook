"use client";

import { useState } from "react";
import type { Song } from "@/lib/types";
import { getCategory } from "@/lib/songs";
import StarRating from "./StarRating";
import { formatPrice } from "@/lib/format";

interface Props {
  song: Song;
  index?: number;
}

export default function SongCard({ song, index = 0 }: Props) {
  const [expanded, setExpanded] = useState(false);
  const price = formatPrice(song.price);
  const cat = getCategory(song.genre);
  const badgeStyle = { backgroundColor: cat.color };

  return (
    <>
      <button
        type="button"
        onClick={() => setExpanded(true)}
        style={{ animationDelay: `${Math.min(index, 10) * 40}ms` }}
        className="group flex flex-col overflow-hidden rounded-4xl glass text-left transition-all duration-300 hover:-translate-y-1.5 hover:shadow-pop active:scale-95 animate-float-in"
      >
        <div className="relative aspect-square w-full overflow-hidden bg-cream-200">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={song.coverUrl}
            alt={`${song.title} 앨범 표지`}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
          />
          {/* 하단 그라데이션 */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent opacity-60" />
          {/* 장르 배지 + 난이도 */}
          <div className="absolute left-2.5 top-2.5 flex items-center gap-1.5">
            <span
              className="rounded-full px-2.5 py-1 text-xs font-bold text-white shadow-sm backdrop-blur"
              style={badgeStyle}
            >
              {song.genre}
            </span>
            <span className="flex items-center rounded-full bg-white/90 px-2 py-1 shadow-sm backdrop-blur">
              <StarRating value={song.difficulty} />
            </span>
          </div>
          {/* 치즈(금액) 배지 */}
          {price && (
            <span className="absolute bottom-2.5 right-2.5 flex items-center gap-0.5 rounded-full bg-ink-900/70 px-2.5 py-1 text-xs font-bold text-white shadow-sm backdrop-blur">
              🧀 {price}
            </span>
          )}
        </div>
        <div className="flex flex-col gap-0.5 p-3.5">
          <h3 className="line-clamp-1 font-bold text-ink-800">{song.title}</h3>
          <p className="line-clamp-1 text-sm text-gray-500">{song.artist}</p>
        </div>
      </button>

      {/* 확대 모달 */}
      {expanded && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink-900/40 p-4 backdrop-blur-md animate-fade-in"
          onClick={() => setExpanded(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="relative w-full max-w-sm animate-float-in rounded-5xl glass-strong p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setExpanded(false)}
              className="absolute -right-2 -top-2 flex h-9 w-9 items-center justify-center rounded-full bg-white text-gray-500 shadow-glass transition hover:scale-110 hover:text-peach-500"
              aria-label="닫기"
            >
              ✕
            </button>
            <div className="overflow-hidden rounded-4xl shadow-pop">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={song.coverUrl}
                alt={`${song.title} 앨범 표지`}
                className="aspect-square w-full object-cover"
              />
            </div>
            <div className="mt-4 text-center">
              <div className="flex items-center justify-center gap-2">
                <span
                  className="chip font-bold text-white"
                  style={badgeStyle}
                >
                  {song.genre}
                </span>
                <span className="text-lg">
                  <StarRating value={song.difficulty} size="md" />
                </span>
              </div>
              <h3 className="mt-3 text-xl font-extrabold text-ink-800">
                {song.title}
              </h3>
              <p className="mt-1 text-gray-500">{song.artist}</p>
              {song.originalArtist && (
                <p className="mt-1 text-sm text-gray-400">
                  원곡: {song.originalArtist}
                </p>
              )}
              {price && (
                <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-peach-gradient px-4 py-1.5 text-base font-extrabold text-white shadow-soft">
                  🧀 {price}
                </p>
              )}
              {song.note && (
                <p className="mt-3 rounded-2xl bg-white/60 p-3 text-sm text-ink-700">
                  💬 {song.note}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
