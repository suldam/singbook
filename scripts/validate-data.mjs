import fs from 'node:fs';
import path from 'node:path';

const dataDir = path.resolve(process.cwd(), 'public', 'data');
const songsPath = path.join(dataDir, 'songs.json');
const profilePath = path.join(dataDir, 'profile.json');

const VALID_LANGUAGES = new Set(['KR', 'JP', 'EN', 'ETC']);
const VALID_STATUSES = new Set(['ready', 'one_verse', 'practicing', 'special']);

let hasError = false;

function fail(msg) {
  console.error(`❌ ${msg}`);
  hasError = true;
}

function warn(msg) {
  console.warn(`⚠️  ${msg}`);
}

try {
  const profile = JSON.parse(fs.readFileSync(profilePath, 'utf8'));
  if (!profile.name || !Array.isArray(profile.playlists) || !Array.isArray(profile.requestFormats)) {
    fail('profile.json 필수 필드(name, playlists, requestFormats)가 누락되었습니다.');
  } else {
    console.log(`✅ profile.json 유효함 (버튜버: ${profile.name}, 플레이리스트 ${profile.playlists.length}개)`);
  }
} catch (err) {
  fail(`profile.json 파싱 실패: ${err.message}`);
}

try {
  const songs = JSON.parse(fs.readFileSync(songsPath, 'utf8'));
  if (!Array.isArray(songs)) {
    fail('songs.json은 배열([]) 형식이어야 합니다.');
  } else {
    const idSet = new Set();
    const pairSet = new Set();

    songs.forEach((song, idx) => {
      const label = `#${idx + 1} (${song.title ?? '제목없음'})`;
      if (!song.id) fail(`${label}: id가 비어 있습니다.`);
      if (!song.title) fail(`${label}: title이 비어 있습니다.`);
      if (!song.artist) fail(`${label}: artist가 비어 있습니다.`);
      if (!VALID_LANGUAGES.has(song.language)) fail(`${label}: language(${song.language})가 올바르지 않습니다.`);
      if (!VALID_STATUSES.has(song.status)) fail(`${label}: status(${song.status})가 올바르지 않습니다.`);
      if (!Array.isArray(song.genres) || song.genres.length === 0) fail(`${label}: genres는 1개 이상 필요합니다.`);

      if (song.id) {
        if (idSet.has(song.id)) fail(`${label}: 중복된 id "${song.id}"`);
        idSet.add(song.id);
      }
      if (song.title && song.artist) {
        const key = `${song.title.trim().toLowerCase()}::${song.artist.trim().toLowerCase()}`;
        if (pairSet.has(key)) warn(`${label}: 동일한 제목+가수 조합이 중복되어 있습니다.`);
        pairSet.add(key);
      }
    });

    if (!hasError) {
      console.log(`✅ songs.json 유효함 (총 ${songs.length}곡 검증 통과)`);
    }
  }
} catch (err) {
  fail(`songs.json 파싱 실패: ${err.message}`);
}

if (hasError) {
  process.exit(1);
}
