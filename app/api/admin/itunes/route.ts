import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { searchITunes, upscaleCoverUrl } from "@/lib/itunes";

export async function GET(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const query = (searchParams.get("q") ?? "").trim();
  if (!query) {
    return NextResponse.json({ results: [] });
  }

  try {
    const raw = await searchITunes(query, 8);
    const results = raw.map((item) => ({
      trackId: item.trackId,
      title: item.trackName,
      artist: item.artistName,
      album: item.collectionName ?? "",
      genreHint: item.primaryGenreName ?? "",
      coverUrl: upscaleCoverUrl(item.artworkUrl100, 600),
    }));
    return NextResponse.json({ results });
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message || "iTunes 검색에 실패했습니다." },
      { status: 502 }
    );
  }
}
