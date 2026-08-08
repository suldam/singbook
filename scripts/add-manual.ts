// 수동 곡 등록 CLI 스크립트
//
// iTunes에 없는 곡(자작곡, 커버, 비공개 곡 등)을 직접 등록할 때 사용합니다.
//
// 사용법:
//   npm run add-manual              # 대화형
//
// 커버 이미지:
//   public/covers/ 폴더에 이미지를 미리 넣어두고, 경로를 /covers/파일명.jpg 로 입력합니다.
//   예: public/covers/my-cover.jpg → 입력: /covers/my-cover.jpg

import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { slugify, uniqueId } from "../lib/slug";
import { askDifficulty, askPrice } from "../lib/cli-input";
import type { Song, Songbook } from "../lib/types";

const SONGS_JSON_PATH = path.join(process.cwd(), "data", "songs.json");

async function main() {
  const rl = createInterface({ input, output });

  try {
    console.log("\n📝 수동 곡 등록 (iTunes 없이 직접 입력)\n");

    const title = (await rl.question("곡 제목: ")).trim();
    if (!title) {
      console.log("제목은 필수입니다.");
      process.exit(1);
    }

    const artist = (await rl.question("아티스트: ")).trim();
    if (!artist) {
      console.log("아티스트는 필수입니다.");
      process.exit(1);
    }

    const genre = (await rl.question('장르 (예: 발라드/오리지널/커버): ')).trim();
    if (!genre) {
      console.log("장르는 필수입니다.");
      process.exit(1);
    }

    const difficulty = await askDifficulty(rl, 3);

    const price = await askPrice(rl);

    console.log(
      "\nℹ 커버 이미지: public/covers/ 폴더에 파일을 넣고 경로를 입력하세요."
    );
    const coverUrl = (
      await rl.question('커버 경로 (예: /covers/my-song.jpg): ')
    ).trim();
    if (!coverUrl) {
      console.log("⚠ 커버 경로를 입력하지 않았습니다. 빈 값으로 저장합니다.");
    }

    const originalArtist = (
      await rl.question("원곡자 (커버곡인 경우, 선택): ")
    ).trim();

    const note = (await rl.question("메모 (선택): ")).trim();

    // 기존 데이터 읽기
    const raw = await readFile(SONGS_JSON_PATH, "utf-8");
    const book = JSON.parse(raw) as Songbook;

    const newSong: Song = {
      id: uniqueId(
        slugify(`${title}-${artist}`),
        book.songs.map((s) => s.id)
      ),
      title,
      artist,
      genre,
      difficulty,
      price,
      coverUrl: coverUrl || "",
      originalArtist: originalArtist || "",
      note: note || "",
    };

    book.songs.push(newSong);

    await writeFile(
      SONGS_JSON_PATH,
      JSON.stringify(book, null, 2) + "\n",
      "utf-8"
    );

    console.log("\n✅ 등록 완료!");
    console.log(`   ${newSong.title} — ${newSong.artist} [${newSong.genre}]`);
    console.log(`   난이도: ${"⭐".repeat(difficulty)}${"☆".repeat(5 - difficulty)}`);
    if (newSong.coverUrl) {
      console.log(`   커버: ${newSong.coverUrl}`);
    } else {
      console.log("   커버: (없음 — 나중에 songs.json에서 coverUrl을 채워주세요)");
    }
    console.log('   이제 "git commit" 후 push하면 사이트에 반영됩니다.');
  } finally {
    rl.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
