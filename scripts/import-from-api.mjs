// meloming API → 우리 포맷 변환 스크립트
//
// 사용법: node scripts/import-from-api.mjs
//
// https://api.meloming.com/v1/songs/channel/suldam 에서 전체 곡을 가져와
// data/songs.json + data/categories.json 으로 변환합니다.
//
// 매핑 규칙:
//   title          → title
//   artist.name    → artist
//   categories[0]  → genre (단, '미숙' 같은 숙련도 태그는 제외)
//   difficulty     → difficulty
//   price          → price (치즈)
//   albumArt       → coverUrl
//   karaokeUrl     → note 에 보존

import { writeFile } from "node:fs/promises";
import path from "node:path";

const API_BASE =
  "https://api.meloming.com/v1/songs/channel/suldam";
const PAGE_SIZE = 100;

// 카테고리명 정규화
const CATEGORY_NORMALIZE = {
  kpop: { name: "K-POP", emoji: "🌸" },
  "k-pop": { name: "K-POP", emoji: "🌸" },
  jpop: { name: "J-POP", emoji: "🗾" },
  "j-pop": { name: "J-POP", emoji: "🗾" },
  pop: { name: "POP", emoji: "🌍" },
  "랩/힙합": { name: "랩/힙합", emoji: "🎤" },
  발라드: { name: "발라드", emoji: "🌷" },
  ost: { name: "OST", emoji: "🎬" },
  인디: { name: "인디", emoji: "🎸" },
  "r&b": { name: "R&B", emoji: "🎷" },
  재즈: { name: "재즈", emoji: "🎺" },
  애교곡: { name: "애교곡", emoji: "🎀" },
};
const DEFAULT_EMOJI = "🎵";

// 숙련도/상태 태그 — 장르에서 제외
const SKIP_TAGS = ["미숙", "숙련", "연습중"];

// 카테고리가 없는 곡의 폴백 추론용 아티스트 키워드
// 키는 CATEGORY_NORMALIZE 의 키와 일치해야 함
const FALLBACK_PATTERNS = {
  kpop:
    /블랙핑크|blackpink|twice|아이브|ive|레드벨벳|redvelvet|샤이니|엑소|exo|비티에스|bts|세븐틴|seventeen|아이유|태연|지코|싸이|볼빨|오반|크러쉬|woodz|나비|송하예|최예나|406|에스파|aespa|스트레이|stray|아이들|여자친구|itzy|있지/i,
  "랩/힙합": /릴러|big ?naughty|창모|더보이즈|슈퍼비|서사춘기/i,
};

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

async function fetchAllSongs() {
  const all = [];
  let page = 1;
  let total = Infinity;
  while (all.length < total) {
    const url = `${API_BASE}?page=${page}&limit=${PAGE_SIZE}&sortBy=newest`;
    process.stdout.write(`  페이지 ${page} 가져오는 중... `);
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`API 요청 실패 (page ${page}): ${res.status}`);
    }
    const data = await res.json();
    total = data.total ?? 0;
    const songs = data.songs ?? [];
    all.push(...songs);
    console.log(`${songs.length}곡 (누적 ${all.length}/${total})`);
    if (songs.length < PAGE_SIZE) break; // 마지막 페이지
    page += 1;
  }
  return all;
}

async function main() {
  console.log("🎵 meloming API에서 곡 데이터 가져오기 시작\n");
  const srcSongs = await fetchAllSongs();
  console.log(`\n총 ${srcSongs.length}곡 수신 완료. 변환 중...\n`);

  // 카테고리 수집 (색상 포함, 등장순)
  const catMap = new Map(); // 정규화된 이름 -> { name, color, emoji }

  const outSongs = [];
  const seenIds = new Set();
  let fallbackUsed = 0;

  for (const s of srcSongs) {
    // 일반 카테고리만(숙련도 태그 제외), 첫 번째를 장르로
    const cats = (s.categories || []).filter(
      (c) => !SKIP_TAGS.includes(c.name)
    );

    let rawCat;
    if (cats.length > 0) {
      rawCat = cats[0];
    } else {
      // 폴백: 아티스트/제목 기반 추론
      const text = `${s.artist?.name ?? ""} ${s.title ?? ""}`.toLowerCase();
      let found = null;
      for (const [genre, pattern] of Object.entries(FALLBACK_PATTERNS)) {
        if (pattern.test(text)) {
          found = genre;
          break;
        }
      }
      if (found) {
        // 정규화된 이름을 원본 카테고리명으로 사용 → 아래 normalizeCatName 통일
        rawCat = {
          name: found,
          color: "#ff85c2",
        };
        fallbackUsed += 1;
      } else {
        // 추론 불가 — '기타'로 분류
        rawCat = { name: "기타", color: "#94a3b8" };
        fallbackUsed += 1;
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
    const baseId = slugify(`${s.title}-${s.artist?.name ?? ""}`);
    let id = baseId || `song-${outSongs.length + 1}`;
    let n = 2;
    while (seenIds.has(id)) {
      id = `${baseId}-${n++}`;
    }
    seenIds.add(id);

    const note = s.karaokeUrl ? `🎵 가라오케: ${s.karaokeUrl}` : "";

    // 치즈 가격: price 우선, 없으면 currencyPrices.CHZZK_CHEESE 사용
    const price = s.price ?? s.currencyPrices?.CHZZK_CHEESE ?? 0;

    outSongs.push({
      id,
      title: s.title,
      artist: s.artist?.name ?? "알 수 없음",
      genre: norm.name,
      difficulty: s.difficulty ?? 3,
      price,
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

  console.log(`\n✅ 변환 완료`);
  console.log(`   곡: ${outSongs.length}곡`);
  console.log(`   카테고리: ${categories.length}개`);
  console.log(
    `   카테고리별 곡 수:`,
    categories
      .map((c) => {
        const cnt = outSongs.filter((s) => s.genre === c.name).length;
        return `${c.emoji} ${c.name}=${cnt}`;
      })
      .join(", ")
  );
  console.log(`   폴백 추론 사용: ${fallbackUsed}곡`);
  console.log(`   커버 없는 곡: ${outSongs.filter((s) => !s.coverUrl).length}곡`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
