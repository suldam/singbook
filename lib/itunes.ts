// iTunes Search API 호출 유틸리티
// 주의: 이 모듈은 CLI 스크립트(scripts/add-song.ts)에서만 사용됩니다.
// 브라우저에서 직접 호출하면 CORS 에러가 발생하므로 절대 클라이언트에서 import하지 마세요.

import type { ITunesResult } from "./types";

const ITUNES_SEARCH_ENDPOINT = "https://itunes.apple.com/search";

/**
 * iTunes Search API로 음악을 검색합니다.
 * 인증/API 키 불필요, 무료. (분당 약 20회 제한 - CLI 수동 실행이므로 영향 없음)
 *
 * @param term   검색어 (제목, 아티스트 등)
 * @param limit  최대 결과 수 (기본 5)
 * @returns 검색 결과 배열
 */
export async function searchITunes(
  term: string,
  limit = 5
): Promise<ITunesResult[]> {
  const params = new URLSearchParams({
    term,
    country: "KR",
    media: "music",
    entity: "song",
    limit: String(limit),
  });

  const url = `${ITUNES_SEARCH_ENDPOINT}?${params.toString()}`;

  const res = await fetch(url, {
    headers: {
      // iTunes는 User-Agent를 권장합니다.
      "User-Agent": "seoldam-songbook-cli/0.1 (node)",
    },
  });

  if (!res.ok) {
    throw new Error(`iTunes API 요청 실패: ${res.status} ${res.statusText}`);
  }

  const data = (await res.json()) as { results?: ITunesResult[] };

  return data.results ?? [];
}

/**
 * iTunes 저해상도 커버 URL(예: 100x100bb)을 고해상도(600x600bb)로 변환합니다.
 * iTunes URL 패턴: .../image/thumb/.../100x100bb.jpg
 * 숫자 부분을 교체하면 원하는 해상도를 얻을 수 있습니다.
 */
export function upscaleCoverUrl(url: string, size = 600): string {
  return url.replace(/\/\d+x\d+bb\.(jpg|png|jpeg)/, `/${size}x${size}bb.$1`);
}
