// 노래 데이터 타입 정의
// data/songs.json의 각 곡 항목 구조와 일치합니다.

export interface Song {
  /** 고유 식별자 (slug 형태 권장) */
  id: string;
  /** 노래 제목 */
  title: string;
  /** 아티스트 (버튜버 본인 또는 원곡자) */
  artist: string;
  /** 장르 카테고리 (발라드, 댄스, 애니, J-POP, 보카로, R&B, OST 등 자유롭게 추가 가능) */
  genre: string;
  /** 난이도 (1~5 별점). 없으면 3(보통)으로 간주 */
  difficulty?: number;
  /** 금액(원). 0이거나 없으면 무료/미표시 */
  price?: number;
  /** iTunes CDN의 고해상 앨범 커버 URL (600x600) 또는 /covers/xxx.jpg 같은 로컬 경로 */
  coverUrl: string;
  /** 커버곡인 경우 원곡자 (선택) */
  originalArtist?: string;
  /** 자유 메모 (선택) */
  note?: string;
}

export interface Songbook {
  songs: Song[];
}

/** 카테고리(장르) 설정 — data/categories.json에서 관리 */
export interface Category {
  /** 카테고리 이름 (곡의 genre와 매칭) */
  name: string;
  /** 컬러 코드 (필/배지/점 색상) */
  color: string;
  /** 이모지 (선택) */
  emoji?: string;
}

/** iTunes Search API의 단일 검색 결과 (우리가 사용하는 필드만) */
export interface ITunesResult {
  trackId: number;
  trackName: string;
  artistName: string;
  collectionName?: string;
  artworkUrl100: string;
  primaryGenreName?: string;
}
