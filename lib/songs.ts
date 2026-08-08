// 노래 데이터 접근 레이어
// 정적 JSON(data/songs.json)을 읽어와 필터링/랜덤 선택 등을 수행합니다.
// 이 함수들은 서버 컴포넌트에서 호출되며, 빌드 시점에 평가됩니다.

import songsData from "@/data/songs.json";
import categoriesData from "@/data/categories.json";
import type { Song, Songbook, Category } from "./types";

const data = songsData as Songbook;
const cats = categoriesData as { categories: Category[] };

/** 설정된 카테고리 목록 (data/categories.json) */
export function getCategories(): Category[] {
  return cats.categories;
}

/** 카테고리 이름 → 설정 조회 (없으면 기본값) */
export function getCategory(name: string): Category {
  return (
    cats.categories.find((c) => c.name === name) ?? {
      name,
      color: "#F0876D",
      emoji: "🏷️",
    }
  );
}

/** 모든 곡 반환 */
export function getAllSongs(): Song[] {
  return data.songs;
}

/** 등록된 모든 장르를 중복 없이 반환 (등장 순서 유지) */
export function getGenres(): string[] {
  const seen = new Set<string>();
  const genres: string[] = [];
  for (const song of data.songs) {
    if (!seen.has(song.genre)) {
      seen.add(song.genre);
      genres.push(song.genre);
    }
  }
  return genres;
}

/** 특정 장르의 곡만 반환 (undefined면 전체) */
export function getSongsByGenre(genre?: string): Song[] {
  if (!genre || genre === "전체") return data.songs;
  return data.songs.filter((s) => s.genre === genre);
}

/** 특정 장르(또는 전체)에서 무작위로 1곡 선택 */
export function pickRandomSong(genre?: string): Song {
  const pool = getSongsByGenre(genre);
  if (pool.length === 0) {
    throw new Error("해당 카테고리에 등록된 노래가 없습니다.");
  }
  return pool[Math.floor(Math.random() * pool.length)];
}
