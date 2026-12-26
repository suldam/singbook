import fs from 'node:fs';
import path from 'node:path';

const songsPath = path.resolve(process.cwd(), 'public', 'data', 'songs.json');
const songs = JSON.parse(fs.readFileSync(songsPath, 'utf8'));

async function searchItunes(term, country) {
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=music&entity=song&country=${country}&limit=3`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const data = await res.json();
  const first = data?.results?.[0];
  if (!first?.artworkUrl100) return null;
  return first.artworkUrl100.replace(/\d+x\d+bb(\.\w+)$/i, '600x600bb$1');
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let filled = 0;
for (const song of songs) {
  if (song.coverUrl && song.coverUrl.trim()) continue;
  // Apple iTunes Search API indexes Korean/Japanese/Global catalogs on US & JP stores
  const primary = song.language === 'JP' ? 'JP' : 'US';
  const secondary = primary === 'JP' ? 'US' : 'JP';
  const cleanTitle = song.title.replace(/\(.*?\)/g, '').trim();
  const cleanArtist = song.artist.replace(/\(.*?\)/g, '').trim();

  let cover = await searchItunes(`${cleanTitle} ${cleanArtist}`, primary);
  if (!cover && song.aliases?.length) {
    await sleep(180);
    cover = await searchItunes(`${song.aliases[0]} ${cleanArtist}`, primary);
  }
  if (!cover) {
    await sleep(180);
    cover = await searchItunes(cleanTitle, primary);
  }
  if (!cover) {
    await sleep(180);
    cover = await searchItunes(`${cleanTitle} ${cleanArtist}`, secondary);
  }

  if (cover) {
    song.coverUrl = cover;
    filled += 1;
    console.log(`✅ ${song.title} -> ${cover}`);
  } else {
    console.log(`⚠️  ${song.title} (커버 미발견 — 기본 바이닐 슬리브 사용)`);
  }
  await sleep(200);
}

fs.writeFileSync(songsPath, `${JSON.stringify(songs, null, 2)}\n`, 'utf8');
console.log(`\n추가 ${filled}곡 완료! (현재 커버 등록 총 ${songs.filter((s) => s.coverUrl).length}/${songs.length}곡)`);
