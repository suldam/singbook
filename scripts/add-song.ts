// 곡 추가 CLI 스크립트
//
// 사용법:
//   npm run add-song                       # 대화형 (검색어/장르 입력)
//   npm run add-song "봄날"                # 검색어 인자로 전달
//   npm run add-song "봄날 방탄소년단" 발라드
//
// 동작:
//   1. iTunes Search API에서 곡 검색
//   2. 결과 목록을 터미널에 출력 → 사용자가 번호로 선택
//   3. 장르 입력
//   4. data/songs.json에 추가 (고해상 커버 URL로 변환 저장)

import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { searchITunes, upscaleCoverUrl } from "../lib/itunes";
import { slugify, uniqueId } from "../lib/slug";
import { askDifficulty, askPrice } from "../lib/cli-input";
import type { Song, Songbook } from "../lib/types";

const SONGS_JSON_PATH = path.join(process.cwd(), "data", "songs.json");

function question(rl: ReturnType<typeof createInterface>, prompt: string) {
  return rl.question(prompt);
}

async function main() {
  const rl = createInterface({ input, output });

  try {
    // 1. 검색어 입력
    let term = process.argv[2];
    if (!term) {
      term = await question(rl, "🔍 검색할 곡명/아티스트: ");
    }
    term = term.trim();
    if (!term) {
      console.log("검색어를 입력해주세요.");
      process.exit(1);
    }

    console.log(`\niTunes에서 "${term}" 검색 중...\n`);

    // 2. iTunes 검색
    let results;
    try {
      results = await searchITunes(term, 8);
    } catch (err) {
      console.error("iTunes 검색 실패:", (err as Error).message);
      process.exit(1);
    }

    if (results.length === 0) {
      console.log("검색 결과가 없습니다. 다른 검색어로 다시 시도해주세요.");
      process.exit(0);
    }

    // 3. 결과 출력
    console.log("─".repeat(60));
    results.forEach((r, i) => {
      const num = `[${i + 1}]`.padEnd(5);
      console.log(`${num}${r.trackName} — ${r.artistName}`);
      const sub = `     ${r.collectionName ?? ""} / ${r.primaryGenreName ?? ""}`;
      console.log(sub.trimEnd());
    });
    console.log("─".repeat(60));

    const choiceRaw = await question(
      rl,
      "\n번호를 선택하세요 (취소: q): "
    );
    const choice = choiceRaw.trim().toLowerCase();
    if (choice === "q" || choice === "quit") {
      console.log("취소되었습니다.");
      process.exit(0);
    }

    const idx = Number(choice) - 1;
    if (Number.isNaN(idx) || idx < 0 || idx >= results.length) {
      console.log("잘못된 번호입니다.");
      process.exit(1);
    }

    const picked = results[idx];

    // 4. 장르 입력 (인자로 받을 수도 있음)
    let genre = process.argv[3];
    if (!genre) {
      const suggestion = picked.primaryGenreName ?? "발라드";
      genre = await question(rl, `\n장르 입력 (예: 발라드/댄스/J-POP) [기본: ${suggestion}]: `);
      genre = genre.trim() || suggestion;
    }

    // 5. 난이도 입력
    const difficulty = await askDifficulty(rl, 3);

    // 6. 금액 입력
    const price = await askPrice(rl);

    // 7. 추가 메모 (선택)
    const note = (await question(rl, "메모 (선택, Enter로 건너뜀): ")).trim();

    // 6. 기존 데이터 읽기
    const raw = await readFile(SONGS_JSON_PATH, "utf-8");
    const book = JSON.parse(raw) as Songbook;

    // 7. 새 곡 객체 생성
    const newSong: Song = {
      id: uniqueId(
        slugify(`${picked.trackName}-${picked.artistName}`),
        book.songs.map((s) => s.id)
      ),
      title: picked.trackName,
      artist: picked.artistName,
      genre,
      difficulty,
      price,
      coverUrl: upscaleCoverUrl(picked.artworkUrl100, 600),
      originalArtist: "",
      note: note || "",
    };

    book.songs.push(newSong);

    // 8. 저장 (2-space 들여쓰기, 끝에 줄바꿈)
    await writeFile(
      SONGS_JSON_PATH,
      JSON.stringify(book, null, 2) + "\n",
      "utf-8"
    );

    console.log("\n✅ 추가 완료!");
    console.log(`   ${newSong.title} — ${newSong.artist} [${newSong.genre}]`);
    console.log(`   커버: ${newSong.coverUrl}`);
    console.log(`   이제 "git commit" 후 push하면 사이트에 반영됩니다.`);
  } finally {
    rl.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
