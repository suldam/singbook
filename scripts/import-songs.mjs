// 노래.json → 우리 포맷(data/songs.json + data/categories.json) 변환 스크립트
//
// 사용법: node scripts/import-songs.mjs
// (또는 프로젝트 루트의 노래.json 파일을 읽어 변환)
//
// 매핑 규칙:
//   title          → title
//   artist.name    → artist
//   categories[0]  → genre (단, '미숙' 같은 숙련도 태그는 제외)
//   difficulty     → difficulty
//   price          → price (치즈)
//   albumArt       → coverUrl
//   karaokeUrl     → note 에 보존

import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

// 카테고리명 정규화 + 이모지 매핑
const CATEGORY_NORMALIZE = {
  kpop: { name: "K-POP", emoji: "🌸" },
  jpop: { name: "J-POP", emoji: "🗾" },
  pop: { name: "POP", emoji: "🌍" },
  "랩/힙합": { name: "랩/힙합", emoji: "🎤" },
  발라드: { name: "발라드", emoji: "🌷" },
  ost: { name: "OST", emoji: "🎬" },
  인디: { name: "인디", emoji: "🎸" },
};
const DEFAULT_EMOJI = "🎵";

// 숙련도/상태 태그 — 장르에서 제외
const SKIP_TAGS = ["미숙", "숙련", "연습중"];

function normalizeCatName(raw) {
  const lower = raw.toLowerCase();
  for (const key of Object.keys(CATEGORY_NORMALIZE)) {
    if (lower === key.toLowerCase()) return CATEGORY_NORMALIZE[key];
  }
  return { name: raw, emoji: DEFAULT_EMOJI };
}

function slugify(text) {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/(^-|-$)+/g, "");
}

async function main() {
  const srcRaw = await readFile(
    path.join(process.cwd(), "노래.json"),
    "utf-8"
  );
  const src = JSON.parse(srcRaw);
  const srcSongs = src.songs ?? src;

  // 카테고리 수집 (색상 포함, 등장순)
  const catMap = new Map(); // 정규화된 이름 -> { name, color, emoji }

  const outSongs = [];
  const seenIds = new Set();

  for (const s of srcSongs) {
    // 일반 카테고리만(숙련도 태그 제외), 첫 번째를 장르로
    const cats = (s.categories || []).filter(
      (c) => !SKIP_TAGS.includes(c.name)
    );

    let rawCat;
    if (cats.length > 0) {
      rawCat = cats[0];
    } else {
      // 폴백: 카테고리가 없거나 숙련도 태그만 있으면 추론
      const artist = (s.artist?.name ?? "").toLowerCase();
      const title = (s.title ?? "").toLowerCase();
      if (
        /블랙핑크|blackpink|twice|아이브|ive|레드벨벳|redvelvet|샤이니|엑소|exo|비티에스|bts|세븐틴|seventeen|아이유|태연|지코|싸이|볼빨|오반|크러쉬|woodz|나비|송하예|최예나|406/.test(
          artist + title
        )
      ) {
        rawCat = { name: "kpop", color: "#ff85c2" };
      } else {
        continue; // 추론 불가면 건너뜀
      }
    }

    const norm = normalizeCatName(rawCat.name);

    // 카테고리 맵에 등록 (색상은 원본 사용)
    if (!catMap.has(norm.name)) {
      catMap.set(norm.name, {
        name: norm.name,
        color: rawCat.color || "#F0876D",
        emoji: norm.emoji,
      });
    }

    // id 생성 (slug, 충돌 시 숫자 붙임)
    let id = slugify(`${s.title}-${s.artist?.name ?? ""}`);
    if (!id) id = `song-${outSongs.length + 1}`;
    let n = 2;
    while (seenIds.has(id)) id = `${slugify(s.title)}-${n++}`;
    seenIds.add(id);

    const note = s.karaokeUrl ? `🎵 가라오케: ${s.karaokeUrl}` : "";

    outSongs.push({
      id,
      title: s.title,
      artist: s.artist?.name ?? "알 수 없음",
      genre: norm.name,
      difficulty: s.difficulty ?? 3,
      price: s.price ?? 0,
      coverUrl: s.albumArt || "",
      originalArtist: "",
      note,
    });
  }

  const categories = Array.from(catMap.values());

  const songsOut = { songs: outSongs };
  const catsOut = { categories };

  await writeFile(
    path.join(process.cwd(), "data", "songs.json"),
    JSON.stringify(songsOut, null, 2) + "\n",
    "utf-8"
  );
  await writeFile(
    path.join(process.cwd(), "data", "categories.json"),
    JSON.stringify(catsOut, null, 2) + "\n",
    "utf-8"
  );

  console.log(`✅ 변환 완료`);
  console.log(`   곡: ${outSongs.length}곡`);
  console.log(`   카테고리: ${categories.length}개`);
  console.log(
    `   카테고리 목록:`,
    categories.map((c) => `${c.emoji} ${c.name}(${c.color})`).join(", ")
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
