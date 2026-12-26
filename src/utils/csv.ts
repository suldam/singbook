import type { Song, SongLanguage, SongStatus } from '../types/songbook';
import { slugifyId } from './search';

const VALID_LANGS: SongLanguage[] = ['KR', 'JP', 'EN', 'ETC'];
const VALID_STATUSES: SongStatus[] = ['ready', 'one_verse', 'practicing', 'special'];

function parseDelimitedRows(text: string, delimiter: ',' | '\t'): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(field.trim());
      if (row.some((cell) => cell !== '')) rows.push(row);
      row = [];
      field = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      row.push(field.trim());
      if (row.some((cell) => cell !== '')) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  row.push(field.trim());
  if (row.some((cell) => cell !== '')) rows.push(row);
  return rows;
}

function normalizeLanguage(raw?: string): SongLanguage {
  const val = (raw ?? '').trim().toUpperCase();
  if (VALID_LANGS.includes(val as SongLanguage)) return val as SongLanguage;
  if (val.includes('한') || val.includes('KOR') || val === 'K-POP') return 'KR';
  if (val.includes('일') || val.includes('JPN') || val === 'J-POP') return 'JP';
  if (val.includes('영') || val.includes('ENG') || val === 'POP') return 'EN';
  return 'KR';
}

function normalizeStatus(raw?: string): SongStatus {
  const val = (raw ?? '').trim().toLowerCase();
  if (VALID_STATUSES.includes(val as SongStatus)) return val as SongStatus;
  if (val.includes('1절')) return 'one_verse';
  if (val.includes('연습')) return 'practicing';
  if (val.includes('스페셜') || val.includes('특별')) return 'special';
  return 'ready';
}

function splitList(raw?: string): string[] {
  if (!raw) return [];
  return raw
    .split(/[|;/]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export interface CsvImportResult {
  songs: Song[];
  skipped: number;
}

export function parseSpreadsheetSongs(rawInput: string): CsvImportResult {
  const trimmed = rawInput.replace(/^\uFEFF/, '').trim();
  if (!trimmed) return { songs: [], skipped: 0 };

  const firstLine = trimmed.split(/\r?\n/)[0] ?? '';
  const delimiter: ',' | '\t' = firstLine.includes('\t') ? '\t' : ',';
  const rows = parseDelimitedRows(trimmed, delimiter);
  if (rows.length === 0) return { songs: [], skipped: 0 };

  // Detect header row
  const headerCandidates = rows[0].map((c) => c.toLowerCase().replace(/\s+/g, ''));
  const looksLikeHeader = headerCandidates.some((h) =>
    ['title', '제목', '곡명', '노래제목', 'artist', '가수', '아티스트', '원곡자'].includes(h),
  );

  const findCol = (names: string[], fallbackIdx: number): number => {
    if (!looksLikeHeader) return fallbackIdx;
    return headerCandidates.findIndex((h) => names.includes(h));
  };

  const titleCol = findCol(['title', '제목', '곡명', '노래제목'], 0);
  const artistCol = findCol(['artist', '가수', '아티스트', '원곡자'], 1);
  const langCol = findCol(['language', 'lang', '언어'], 2);
  const genreCol = findCol(['genres', 'genre', '장르'], 3);
  const moodCol = findCol(['moods', 'mood', '분위기', '태그'], 4);
  const statusCol = findCol(['status', '상태'], 5);
  const keyCol = findCol(['key', '키'], 6);
  const aliasCol = findCol(['aliases', 'alias', '별칭', '검색어'], 7);
  const noteCol = findCol(['note', '메모', '코멘트'], 8);
  const mrCol = findCol(['mrurl', 'mr', '반주', '유튜브mr'], -1);
  const ytCol = findCol(['youtubeurl', 'youtube', '유튜브', '링크'], 9);
  const recCol = findCol(['isrecommended', 'recommended', '추천'], 10);

  const dataRows = looksLikeHeader ? rows.slice(1) : rows;
  const today = new Date().toISOString().slice(0, 10);

  const songs: Song[] = [];
  let skipped = 0;

  for (const row of dataRows) {
    const get = (idx: number) => (idx >= 0 && idx < row.length ? row[idx] : '');
    const title = get(titleCol).trim();
    const artist = get(artistCol).trim();

    if (!title || !artist) {
      skipped += 1;
      continue;
    }

    const genres = splitList(get(genreCol));
    const moods = splitList(get(moodCol));
    const aliases = splitList(get(aliasCol));
    const recVal = get(recCol).toLowerCase();

    songs.push({
      id: slugifyId(artist, title),
      title,
      artist,
      aliases: aliases.length > 0 ? aliases : undefined,
      language: normalizeLanguage(get(langCol)),
      genres: genres.length > 0 ? genres : ['기타'],
      moods: moods.length > 0 ? moods : undefined,
      status: normalizeStatus(get(statusCol)),
      key: get(keyCol) || '원키',
      isRecommended: ['true', '1', 'y', 'yes', 'o', '추천'].includes(recVal),
      isNew: true,
      note: get(noteCol) || undefined,
      mrUrl: get(mrCol) || undefined,
      youtubeUrl: get(ytCol) || undefined,
      addedAt: today,
    });
  }

  return { songs, skipped };
}

function escapeCsvCell(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function exportSongsToCsv(songs: Song[]): string {
  const headers = [
    '제목',
    '가수',
    '언어',
    '장르',
    '분위기',
    '상태',
    '키',
    '별칭',
    '메모',
    '유튜브',
    '추천',
    '추가일',
    'MR',
  ];

  const lines = [headers.join(',')];
  for (const s of songs) {
    const cells = [
      s.title,
      s.artist,
      s.language,
      s.genres.join('|'),
      (s.moods ?? []).join('|'),
      s.status,
      s.key ?? '',
      (s.aliases ?? []).join('|'),
      s.note ?? '',
      s.youtubeUrl ?? '',
      s.isRecommended ? 'Y' : '',
      s.addedAt ?? '',
      s.mrUrl ?? '',
    ];
    lines.push(cells.map(escapeCsvCell).join(','));
  }

  // UTF-8 BOM for seamless Korean support in Microsoft Excel
  return `\uFEFF${lines.join('\r\n')}`;
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
