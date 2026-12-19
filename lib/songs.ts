// 서버 전용 노래 데이터 접근 레이어.
// data/songs.json 및 data/categories.json을 디스크에서 읽어와
// 관리자 페이지(/admin)에서 곡을 추가/삭제하면 서버 재시작 없이 즉시 반영됩니다.

import { readFileSync } from "node:fs";
import path from "node:path";
import type { Song, Songbook, Category } from "./types";

const SONGS_PATH = path.join(process.cwd(), "data", "songs.json");
const CATEGORIES_PATH = path.join(process.cwd(), "data", "categories.json");

const DEFAULT_COLOR = "#F0876D";
const DEFAULT_EMOJI = "🎵";
const SKIP_TAGS = ["미숙", "숙련", "연습중"];

function readSongsFile(): Songbook {
  const raw = readFileSync(SONGS_PATH, "utf-8");
  return JSON.parse(raw) as Songbook;
}

function readCategoriesFile(): { categories: Category[] } {
  const raw = readFileSync(CATEGORIES_PATH, "utf-8");
  return JSON.parse(raw) as { categories: Category[] };
}

/** 설정된 카테고리 목록 (data/categories.json) */
export function getCategories(): Category[] {
  return readCategoriesFile().categories;
}

/** categories.json 기반 + 곡에만 존재하는 장르까지 합쳐 반환 */
export function getMergedCategories(
  songs?: Song[],
  categories?: Category[]
): Category[] {
  const list = categories ?? getCategories();
  const allSongs = songs ?? getAllSongs();
  const catMap = new Map<string, Category>();
  for (const c of list) catMap.set(c.name, c);
  for (const s of allSongs) {
    if (s.genre && !catMap.has(s.genre) && !SKIP_TAGS.includes(s.genre)) {
      catMap.set(s.genre, {
        name: s.genre,
        color: DEFAULT_COLOR,
        emoji: DEFAULT_EMOJI,
      });
    }
  }
  return Array.from(catMap.values());
}

/** 카테고리 이름 → 설정 조회 (없으면 기본값) */
export function getCategory(name: string): Category {
  return (
    getCategories().find((c) => c.name === name) ?? {
      name,
      color: DEFAULT_COLOR,
      emoji: DEFAULT_EMOJI,
    }
  );
}

/** 모든 곡 반환 */
export function getAllSongs(): Song[] {
  return readSongsFile().songs;
}

/** 등록된 모든 장르를 중복 없이 반환 (등장 순서 유지) */
export function getGenres(): string[] {
  const seen = new Set<string>();
  const genres: string[] = [];
  for (const song of getAllSongs()) {
    if (!seen.has(song.genre)) {
      seen.add(song.genre);
      genres.push(song.genre);
    }
  }
  return genres;
}

/** 특정 장르의 곡만 반환 (undefined면 전체) */
export function getSongsByGenre(genre?: string): Song[] {
  const songs = getAllSongs();
  if (!genre || genre === "전체") return songs;
  return songs.filter((s) => s.genre === genre);
}

/** 특정 장르(또는 전체)에서 무작위로 1곡 선택 */
export function pickRandomSong(genre?: string): Song {
  const pool = getSongsByGenre(genre);
  if (pool.length === 0) {
    throw new Error("해당 카테고리에 등록된 노래가 없습니다.");
  }
  return pool[Math.floor(Math.random() * pool.length)];
}
