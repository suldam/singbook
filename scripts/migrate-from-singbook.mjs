import fs from 'node:fs';
import path from 'node:path';

const sourcePath = 'C:\\Users\\jhbgj\\Documents\\GitHub\\singbook\\data\\songs.json';
const targetPath = path.resolve(process.cwd(), 'public', 'data', 'songs.json');

const raw = JSON.parse(fs.readFileSync(sourcePath, 'utf8'));
const oldSongs = Array.isArray(raw) ? raw : raw.songs ?? [];

function inferLanguage(song) {
  const genre = (song.genre ?? '').toUpperCase();
  const text = `${song.title ?? ''} ${song.artist ?? ''}`;
  if (genre === 'J-POP' || /[ぁ-ゔァ-ヴー]/.test(text)) return 'JP';
  if (genre === 'POP' && !/[가-힣]/.test(text)) return 'EN';
  return 'KR';
}

function extractMrAndNote(rawNote) {
  const text = (rawNote ?? '').trim();
  if (!text) return { mrUrl: undefined, note: undefined };

  const urlMatch = text.match(/https?:\/\/(?:youtu\.be\/|(?:www\.)?youtube\.com\/)\S+/i);
  const mrUrl = urlMatch ? urlMatch[0].replace(/[),.;]+$/, '') : undefined;

  const cleaned = text
    .replace(/🎵?\s*가라오케\s*:\s*https?:\/\/\S+/gi, '')
    .replace(/https?:\/\/\S+/g, '')
    .trim();

  return {
    mrUrl,
    note: cleaned || undefined,
  };
}

function extractAliases(title, artist, originalArtist) {
  const aliases = new Set();
  const parenMatch = title.match(/\(([^)]+)\)/);
  if (parenMatch?.[1]) aliases.add(parenMatch[1].trim());
  if (originalArtist?.trim() && originalArtist.trim() !== artist.trim()) {
    aliases.add(originalArtist.trim());
  }
  return aliases.size > 0 ? [...aliases] : undefined;
}

const usedIds = new Set();
const migrated = oldSongs.map((old, index) => {
  const title = String(old.title ?? '').trim();
  const artist = String(old.artist ?? '').trim();
  let id = String(old.id ?? `song-${index + 1}`).trim();
  while (usedIds.has(id)) {
    id = `${id}-${index + 1}`;
  }
  usedIds.add(id);

  const genre = String(old.genre ?? '기타').trim() || '기타';
  const language = inferLanguage(old);
  const price = typeof old.price === 'number' && old.price > 0 ? old.price : 2000;
  const difficulty = typeof old.difficulty === 'number' ? old.difficulty : undefined;
  const { mrUrl, note } = extractMrAndNote(old.note);
  const aliases = extractAliases(title, artist, old.originalArtist);
  const status = price >= 5000 || genre === '애교곡' ? 'special' : 'ready';

  return {
    id,
    title,
    artist,
    ...(aliases ? { aliases } : {}),
    language,
    genres: [genre],
    status,
    key: '원키',
    price,
    ...(difficulty ? { difficulty } : {}),
    isRecommended: genre === '애교곡' || price >= 10000,
    isNew: false,
    ...(note ? { note } : {}),
    ...(mrUrl ? { mrUrl } : {}),
    ...(old.coverUrl?.trim() ? { coverUrl: old.coverUrl.trim() } : {}),
  };
});

fs.writeFileSync(targetPath, `${JSON.stringify(migrated, null, 2)}\n`, 'utf8');
console.log(`✅ 마이그레이션 완료: 총 ${migrated.length}곡 저장됨`);
console.log(`   - MR 링크 추출: ${migrated.filter((s) => s.mrUrl).length}곡`);
console.log(`   - 커버 이미지 있음: ${migrated.filter((s) => s.coverUrl).length}곡`);
console.log(`   - 스페셜(5,000원+ / 애교곡): ${migrated.filter((s) => s.status === 'special').length}곡`);
