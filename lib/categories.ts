// 클라이언트 컴포넌트에서도 안전하게 사용할 수 있는 카테고리 조회 유틸.
// (data/songs.json을 import하지 않아 클라이언트 번들 비대화를 방지합니다.)

import categoriesData from "@/data/categories.json";
import type { Category } from "./types";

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
      emoji: "🎵",
    }
  );
}
