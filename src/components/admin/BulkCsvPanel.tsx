import { useMemo, useState } from 'react';
import { Download, FileJson, FileSpreadsheet, Upload } from 'lucide-react';
import type { Song, VtuberProfile } from '../../types/songbook';
import { downloadTextFile, exportSongsToCsv, parseSpreadsheetSongs } from '../../utils/csv';

interface BulkCsvPanelProps {
  profile: VtuberProfile;
  songs: Song[];
  onImportSongs: (newSongs: Song[], mode: 'append' | 'replace') => void;
  onNotify: (msg: string) => void;
}

const SAMPLE_CSV = `제목,가수,언어,장르,분위기,상태,키,별칭,메모,유튜브,추천
첫눈,EXO,KR,K-POP|발라드,겨울|새벽감성,ready,원키,엑소|The First Snow,겨울 시즌 필수곡,,Y
블루버드,이키모노가카리,JP,애니송|J-POP,청량|떼창,ready,원키,나루토|Blue Bird,신나는 애니 오프닝,,N`;

export function BulkCsvPanel({
  profile,
  songs,
  onImportSongs,
  onNotify,
}: BulkCsvPanelProps) {
  const [rawText, setRawText] = useState('');
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [importMode, setImportMode] = useState<'append' | 'replace'>('append');

  const parsed = useMemo(() => parseSpreadsheetSongs(rawText), [rawText]);

  const existingPairs = useMemo(
    () => new Set(songs.map((s) => `${s.title.trim().toLowerCase()}::${s.artist.trim().toLowerCase()}`)),
    [songs],
  );

  const importableSongs = useMemo(() => {
    if (!skipDuplicates || importMode === 'replace') return parsed.songs;
    return parsed.songs.filter(
      (s) => !existingPairs.has(`${s.title.trim().toLowerCase()}::${s.artist.trim().toLowerCase()}`),
    );
  }, [existingPairs, importMode, parsed.songs, skipDuplicates]);

  const duplicateCount = parsed.songs.length - importableSongs.length;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();

    if (file.name.toLowerCase().endsWith('.json')) {
      try {
        const json = JSON.parse(text);
        if (!Array.isArray(json)) {
          onNotify('songs.json 형식(배열 [])이 아닙니다.');
          return;
        }
        onImportSongs(json as Song[], 'replace');
        onNotify(`JSON 파일에서 ${json.length}곡을 불러왔습니다.`);
      } catch {
        onNotify('JSON 파일 파싱에 실패했습니다. 문법을 확인해 주세요.');
      }
    } else {
      setRawText(text);
      onNotify(`${file.name} 내용을 불러왔습니다. 아래 미리보기 확인 후 가져오기를 눌러주세요.`);
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      {/* Export / Backup Section */}
      <section
        className="rounded-2xl border p-5 space-y-4"
        style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-subtle)' }}
      >
        <div>
          <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
            파일 내보내기 · 백업 (토큰 없이 수동 배포용)
          </h2>
          <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
            다운로드한 <code className="font-semibold">songs.json</code> /{' '}
            <code className="font-semibold">profile.json</code>을 GitHub 저장소의{' '}
            <code>public/data/</code> 폴더에 드래그 앤 드롭으로 올리면 자동 배포됩니다.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => {
              downloadTextFile('songs.json', `${JSON.stringify(songs, null, 2)}\n`, 'application/json');
              onNotify('songs.json 다운로드 완료!');
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-bold cursor-pointer"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-on)' }}
          >
            <FileJson className="w-4 h-4" />
            <span>songs.json 다운로드 ({songs.length}곡)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              downloadTextFile('profile.json', `${JSON.stringify(profile, null, 2)}\n`, 'application/json');
              onNotify('profile.json 다운로드 완료!');
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold border cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            <Download className="w-4 h-4" />
            <span>profile.json 다운로드</span>
          </button>

          <button
            type="button"
            onClick={() => {
              downloadTextFile('songs_backup.csv', exportSongsToCsv(songs), 'text/csv;charset=utf-8');
              onNotify('엑셀 호환 CSV 백업 다운로드 완료!');
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold border cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>엑셀(CSV) 백업 다운로드</span>
          </button>
        </div>
      </section>

      {/* Bulk Import from Excel / Google Sheets / CSV / JSON */}
      <section
        className="rounded-2xl border p-5 space-y-4"
        style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              엑셀 · 구글 시트 복붙 대량 가져오기
            </h2>
            <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              엑셀이나 구글 시트에서 <strong>제목, 가수, 언어, 장르, 분위기, 상태, 키, 별칭, 메모, 유튜브, 추천</strong> 열을 복사해 그대로 붙여넣으세요. (복수 태그는 <code>|</code>로 구분)
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setRawText(SAMPLE_CSV)}
              className="px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--chip-bg)', color: 'var(--text-secondary)' }}
            >
              샘플 예시 넣기
            </button>
            <label
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>CSV / JSON 파일 열기</span>
              <input
                type="file"
                accept=".csv,.tsv,.txt,.json"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>

        <textarea
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          rows={7}
          placeholder="여기에 엑셀/구글 시트 내용을 Ctrl+V로 붙여넣으세요..."
          className="w-full p-3.5 rounded-xl text-xs font-mono border leading-relaxed"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="importMode"
                checked={importMode === 'append'}
                onChange={() => setImportMode('append')}
                className="accent-[var(--accent)]"
              />
              <span>기존 목록에 추가</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="importMode"
                checked={importMode === 'replace'}
                onChange={() => setImportMode('replace')}
                className="accent-[var(--accent)]"
              />
              <span>전체 덮어쓰기</span>
            </label>
            {importMode === 'append' && (
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={skipDuplicates}
                  onChange={(e) => setSkipDuplicates(e.target.checked)}
                  className="accent-[var(--accent)]"
                />
                <span>중복 곡 자동 제외</span>
              </label>
            )}
          </div>

          <button
            type="button"
            disabled={importableSongs.length === 0}
            onClick={() => {
              onImportSongs(importableSongs, importMode);
              setRawText('');
              onNotify(`${importableSongs.length}곡을 성공적으로 가져왔습니다!`);
            }}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs font-bold disabled:opacity-45 cursor-pointer"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-on)' }}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{importableSongs.length}곡 가져오기 실행</span>
          </button>
        </div>

        {/* Live Parse Summary */}
        {rawText.trim() && (
          <div
            className="rounded-xl p-3.5 border text-xs space-y-2"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
          >
            <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>
              파싱 미리보기: 반영 예정 {importableSongs.length}곡
              {duplicateCount > 0 ? ` · 중복 제외 ${duplicateCount}곡` : ''}
              {parsed.skipped > 0 ? ` · 제목/가수 누락 제외 ${parsed.skipped}곡` : ''}
            </div>
            {importableSongs.slice(0, 5).map((s) => (
              <div key={s.id} className="flex items-center justify-between gap-2" style={{ color: 'var(--text-secondary)' }}>
                <span className="truncate">
                  <strong>{s.title}</strong> — {s.artist}
                </span>
                <span className="shrink-0 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {s.language} · {s.genres.join(', ')}
                </span>
              </div>
            ))}
            {importableSongs.length > 5 && (
              <div style={{ color: 'var(--text-muted)' }}>외 {importableSongs.length - 5}곡 더 있음...</div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
