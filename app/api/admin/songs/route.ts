import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { slugify, uniqueId } from "@/lib/slug";
import type { Category, Song, Songbook } from "@/lib/types";

const SONGS_PATH = path.join(process.cwd(), "data", "songs.json");
const CATEGORIES_PATH = path.join(process.cwd(), "data", "categories.json");

const NEW_CATEGORY_COLORS = [
  "#FF9E8A",
  "#A5AEE0",
  "#8FD9B6",
  "#FEB639",
  "#FF85C2",
  "#69D8D1",
];

async function readSongs(): Promise<Songbook> {
  const raw = await readFile(SONGS_PATH, "utf-8");
  return JSON.parse(raw) as Songbook;
}

async function readCategories(): Promise<{ categories: Category[] }> {
  const raw = await readFile(CATEGORIES_PATH, "utf-8");
  return JSON.parse(raw) as { categories: Category[] };
}

function isWriteError(err: unknown): boolean {
  const code = (err as { code?: string })?.code;
  return code === "EROFS" || code === "EACCES" || code === "EPERM";
}

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
  }

  const [book, cats] = await Promise.all([readSongs(), readCategories()]);
  return NextResponse.json({
    songs: book.songs,
    categories: cats.categories,
  });
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "잘못된 요청 형식입니다." },
      { status: 400 }
    );
  }

  const title = typeof body.title === "string" ? body.title.trim() : "";
  const artist = typeof body.artist === "string" ? body.artist.trim() : "";
  const genre = typeof body.genre === "string" ? body.genre.trim() : "";
  const coverUrl =
    typeof body.coverUrl === "string" ? body.coverUrl.trim() : "";
  const originalArtist =
    typeof body.originalArtist === "string" ? body.originalArtist.trim() : "";
  const note = typeof body.note === "string" ? body.note.trim() : "";

  const rawDifficulty = Number(body.difficulty ?? 3);
  const difficulty =
    Number.isInteger(rawDifficulty) && rawDifficulty >= 1 && rawDifficulty <= 5
      ? rawDifficulty
      : 3;

  const rawPrice = Number(body.price ?? 0);
  const price =
    Number.isFinite(rawPrice) && rawPrice >= 0 ? Math.round(rawPrice) : 0;

  if (!title || !artist || !genre) {
    return NextResponse.json(
      { error: "곡 제목, 아티스트, 장르는 필수입니다." },
      { status: 400 }
    );
  }

  if (
    coverUrl &&
    !coverUrl.startsWith("https://") &&
    !coverUrl.startsWith("http://") &&
    !coverUrl.startsWith("/")
  ) {
    return NextResponse.json(
      { error: "커버 URL은 https://, http:// 또는 /covers/... 형식이어야 합니다." },
      { status: 400 }
    );
  }

  try {
    const [book, cats] = await Promise.all([readSongs(), readCategories()]);
    const baseId = slugify(`${title}-${artist}`) || `song-${Date.now()}`;
    const id = uniqueId(
      baseId,
      book.songs.map((s) => s.id)
    );

    const newSong: Song = {
      id,
      title,
      artist,
      genre,
      difficulty,
      price,
      coverUrl,
      originalArtist,
      note,
    };

    // 새 곡이 상단에 보이도록 맨 앞에 추가
    book.songs.unshift(newSong);
    await writeFile(SONGS_PATH, JSON.stringify(book, null, 2) + "\n", "utf-8");

    // 새 장르라면 categories.json에도 자동 등록
    let addedCategory: Category | null = null;
    if (!cats.categories.some((c) => c.name === genre)) {
      addedCategory = {
        name: genre,
        color:
          NEW_CATEGORY_COLORS[cats.categories.length % NEW_CATEGORY_COLORS.length],
        emoji: "🎵",
      };
      cats.categories.push(addedCategory);
      await writeFile(
        CATEGORIES_PATH,
        JSON.stringify(cats, null, 2) + "\n",
        "utf-8"
      );
    }

    return NextResponse.json(
      { song: newSong, categories: cats.categories, addedCategory },
      { status: 201 }
    );
  } catch (err) {
    if (isWriteError(err)) {
      return NextResponse.json(
        {
          error:
            "이 서버 환경은 파일 쓰기가 제한되어 있어요(읽기 전용). 로컬 개발 서버에서 등록한 뒤 push 해주세요.",
        },
        { status: 500 }
      );
    }
    return NextResponse.json(
      { error: "노래 저장 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = (searchParams.get("id") ?? "").trim();
  if (!id) {
    return NextResponse.json({ error: "삭제할 곡 id가 필요합니다." }, { status: 400 });
  }

  try {
    const book = await readSongs();
    const index = book.songs.findIndex((s) => s.id === id);
    if (index === -1) {
      return NextResponse.json({ error: "곡을 찾을 수 없습니다." }, { status: 404 });
    }
    const [removed] = book.songs.splice(index, 1);
    await writeFile(SONGS_PATH, JSON.stringify(book, null, 2) + "\n", "utf-8");
    return NextResponse.json({ removed });
  } catch (err) {
    if (isWriteError(err)) {
      return NextResponse.json(
        {
          error:
            "이 서버 환경은 파일 쓰기가 제한되어 있어요(읽기 전용). 로컬 개발 서버에서 삭제한 뒤 push 해주세요.",
        },
        { status: 500 }
      );
    }
    return NextResponse.json(
      { error: "노래 삭제 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
