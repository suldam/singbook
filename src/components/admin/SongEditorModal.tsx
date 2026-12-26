import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Loader2,
  Plus,
  Search,
  Star,
  X,
  Youtube,
} from 'lucide-react';
import type { Song, SongLanguage, SongStatus } from '../../types/songbook';
import { LANGUAGE_LABELS, STATUS_META } from '../../types/songbook';
import { extractYouTubeMeta } from '../../utils/coverArt';
import { searchMusicMetadata, type MusicSearchCandidate } from '../../utils/musicSearch';
import { slugifyId } from '../../utils/search';

interface SongEditorModalProps {
  initialSong: Song | null;
  existingSongs: Song[];
  onSave: (song: Song) => void;
  onClose: () => void;
}

const KEY_PRESETS = ['원키', '+1', '+2', '+3', '+4', '-1', '-2', '-3'];
const PRICE_PRESETS = [2000, 5000, 10000];
const DEFAULT_GENRES = ['K-POP', 'J-POP', '랩/힙합', '발라드', '인디', 'R&B', 'POP', 'OST', '재즈', '애교곡'];
const DEFAULT_MOODS = ['새벽감성', '힐링', '떼창', '텐션업', '귀여움', '청량', '감성', '몽환', '시크', '고음주의'];

export function SongEditorModal({
  initialSong,
  existingSongs,
  onSave,
  onClose,
}: SongEditorModalProps) {
  const isEdit = Boolean(initialSong);
  const today = new Date().toISOString().slice(0, 10);

  const [title, setTitle] = useState(initialSong?.title ?? '');
  const [artist, setArtist] = useState(initialSong?.artist ?? '');
  const [status, setStatus] = useState<SongStatus>(initialSong?.status ?? 'ready');
  const [priceText, setPriceText] = useState(
    initialSong?.price !== undefined ? String(initialSong.price) : '2000',
  );
  const [difficulty, setDifficulty] = useState<number>(initialSong?.difficulty ?? 0);
  const [keyVal, setKeyVal] = useState(initialSong?.key ?? '원키');
  const [isRecommended, setIsRecommended] = useState(Boolean(initialSong?.isRecommended));
  const [note, setNote] = useState(initialSong?.note ?? '');
  const [mrUrl, setMrUrl] = useState(initialSong?.mrUrl ?? '');
  const [coverUrl, setCoverUrl] = useState(initialSong?.coverUrl ?? '');

  // Advanced optional fields (collapsed by default so registration stays super clean!)
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [language, setLanguage] = useState<SongLanguage>(initialSong?.language ?? 'KR');
  const [genresText, setGenresText] = useState((initialSong?.genres ?? ['K-POP']).join(', '));
  const [moodsText, setMoodsText] = useState((initialSong?.moods ?? []).join(', '));
  const [aliasesText, setAliasesText] = useState((initialSong?.aliases ?? []).join(', '));
  const [youtubeUrl, setYoutubeUrl] = useState(initialSong?.youtubeUrl ?? '');
  const [addedAt, setAddedAt] = useState(initialSong?.addedAt ?? today);
  const [isNew, setIsNew] = useState(initialSong ? Boolean(initialSong.isNew) : true);
  const [error, setError] = useState<string | null>(null);

  // Quick cover picker drawer inside modal
  const [coverSearchOpen, setCoverSearchOpen] = useState(false);
  const [coverSearching, setCoverSearching] = useState(false);
  const [coverCandidates, setCoverCandidates] = useState<MusicSearchCandidate[]>([]);

  const ytPreview = useMemo(() => extractYouTubeMeta(youtubeUrl), [youtubeUrl]);

  const isDuplicate = useMemo(() => {
    const t = title.trim().toLowerCase();
    const a = artist.trim().toLowerCase();
    if (!t || !a) return false;
    return existingSongs.some(
      (s) =>
        s.id !== initialSong?.id &&
        s.title.trim().toLowerCase() === t &&
        s.artist.trim().toLowerCase() === a,
    );
  }, [artist, existingSongs, initialSong?.id, title]);

  const handleFindCover = async () => {
    const q = `${title} ${artist}`.trim();
    if (!q) return;
    setCoverSearchOpen(true);
    setCoverSearching(true);
    try {
      const hits = await searchMusicMetadata(q, 'ALL', 4);
      setCoverCandidates(hits);
    } finally {
      setCoverSearching(false);
    }
  };

  const toggleCommaItem = (current: string, setter: (v: string) => void, item: string) => {
    const items = current
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const exists = items.includes(item);
    const next = exists ? items.filter((i) => i !== item) : [...items, item];
    setter(next.join(', '));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !artist.trim()) {
      setError('곡 제목과 가수 이름은 필수입니다.');
      return;
    }

    const genres = genresText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const moods = moodsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const aliases = aliasesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const parsedPrice = priceText.trim() !== '' ? Number(priceText) : undefined;
    const validPrice =
      parsedPrice !== undefined && Number.isFinite(parsedPrice) && parsedPrice >= 0
        ? Math.floor(parsedPrice)
        : undefined;

    onSave({
      id: initialSong?.id ?? slugifyId(artist.trim(), title.trim()),
      title: title.trim(),
      artist: artist.trim(),
      language,
      genres: genres.length > 0 ? genres : ['기타'],
      ...(moods.length > 0 ? { moods } : {}),
      ...(aliases.length > 0 ? { aliases } : {}),
      status,
      ...(keyVal.trim() ? { key: keyVal.trim() } : {}),
      ...(validPrice !== undefined ? { price: validPrice } : {}),
      ...(difficulty > 0 ? { difficulty } : {}),
      isRecommended,
      isNew,
      ...(note.trim() ? { note: note.trim() } : {}),
      ...(mrUrl.trim() ? { mrUrl: mrUrl.trim() } : {}),
      ...(youtubeUrl.trim() ? { youtubeUrl: youtubeUrl.trim() } : {}),
      ...(coverUrl.trim() ? { coverUrl: coverUrl.trim() } : {}),
      ...(addedAt.trim() ? { addedAt: addedAt.trim() } : {}),
    });
  };

  const selectedGenres = genresText.split(',').map((s) => s.trim());
  const selectedMoods = moodsText.split(',').map((s) => s.trim());

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[88vh] rounded-2xl overflow-hidden flex flex-col animate-modal-in"
        style={{
          backgroundColor: 'var(--bg-panel)',
          boxShadow: 'var(--shadow-soft)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="px-5 py-4 border-b flex items-center justify-between shrink-0"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <span className="font-bold text-base" style={{ color: 'var(--text-primary)' }}>
            {isEdit ? '노래 정보 수정' : '노래 직접 추가'}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer hover:bg-[var(--chip-hover)]"
            style={{ color: 'var(--text-secondary)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto overscroll-contain p-5 space-y-4">
          {error && (
            <div className="p-3 rounded-xl text-xs font-semibold bg-rose-500/15 text-rose-300">
              {error}
            </div>
          )}

          {isDuplicate && (
            <div className="p-3 rounded-xl text-xs font-semibold bg-amber-500/15 text-amber-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>이미 같은 제목과 가수의 곡이 등록되어 있어요!</span>
            </div>
          )}

          {/* Core 1: Cover + Title + Artist */}
          <div className="flex gap-3.5 items-start">
            <div className="flex flex-col items-center gap-1.5 shrink-0">
              <div
                className="w-20 h-20 rounded-lg overflow-hidden flex items-center justify-center text-[11px] text-center p-1"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  boxShadow: 'inset 0 0 0 1px var(--img-ring)',
                  color: 'var(--text-muted)',
                }}
              >
                {coverUrl.trim() ? (
                  <img
                    src={coverUrl.trim()}
                    alt="커버"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : ytPreview ? (
                  <img
                    src={ytPreview.thumbnailUrl}
                    alt="썸네일"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span>커버 없음</span>
                )}
              </div>
              <button
                type="button"
                disabled={!title.trim() && !artist.trim()}
                onClick={() => void handleFindCover()}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-semibold cursor-pointer disabled:opacity-40"
                style={{ backgroundColor: 'var(--chip-bg)', color: 'var(--text-secondary)' }}
              >
                <Search className="w-3 h-3" />
                <span>커버 찾기</span>
              </button>
            </div>

            <div className="flex-1 space-y-2.5 min-w-0">
              <label className="block space-y-1">
                <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  곡 제목 *
                </span>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="예: 밤편지"
                  className="w-full px-3.5 py-2.5 rounded-lg text-sm border"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  가수 *
                </span>
                <input
                  type="text"
                  required
                  value={artist}
                  onChange={(e) => setArtist(e.target.value)}
                  placeholder="예: 아이유 (IU)"
                  className="w-full px-3.5 py-2.5 rounded-lg text-sm border"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
              </label>
            </div>
          </div>

          {/* Inline Cover Picker when clicked */}
          {coverSearchOpen && (
            <div className="rounded-xl p-3 space-y-2" style={{ backgroundColor: 'var(--bg-panel-alt)' }}>
              <div className="flex items-center justify-between text-xs font-semibold">
                <span style={{ color: 'var(--text-secondary)' }}>마음에 드는 앨범 커버를 클릭하세요</span>
                <button
                  type="button"
                  onClick={() => setCoverSearchOpen(false)}
                  className="text-[11px] cursor-pointer"
                  style={{ color: 'var(--text-muted)' }}
                >
                  닫기
                </button>
              </div>
              {coverSearching ? (
                <div className="py-4 flex justify-center">
                  <Loader2 className="w-4 h-4 animate-spin" style={{ color: 'var(--accent)' }} />
                </div>
              ) : coverCandidates.length > 0 ? (
                <div className="grid grid-cols-4 gap-2">
                  {coverCandidates.map((item) => (
                    <button
                      key={item.trackId}
                      type="button"
                      onClick={() => {
                        setCoverUrl(item.coverUrl);
                        setCoverSearchOpen(false);
                      }}
                      className="rounded-lg overflow-hidden aspect-square cursor-pointer hover:scale-[1.03] transition-transform"
                      style={{ boxShadow: 'inset 0 0 0 1px var(--img-ring)' }}
                      title={`${item.title} - ${item.artist}`}
                    >
                      <img
                        src={item.coverUrl}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  일치하는 커버를 찾지 못했어요.
                </p>
              )}
            </div>
          )}

          {/* Core 2: Cheese Price + Singing Key (Admin-only) + Status */}
          <div className="space-y-3">
            {/* Cheese Price */}
            <div className="space-y-1.5">
              <span className="text-xs font-semibold block" style={{ color: 'var(--text-secondary)' }}>
                치즈 🧀
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {PRICE_PRESETS.map((p) => {
                  const active = Number(priceText) === p;
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => {
                        setPriceText(String(p));
                        if (p >= 5000) setStatus('special');
                        else if (status === 'special') setStatus('ready');
                      }}
                      className="px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer tabular-nums transition-colors"
                      style={{
                        backgroundColor: active ? 'var(--accent)' : 'var(--chip-bg)',
                        color: active ? 'var(--accent-on)' : 'var(--text-secondary)',
                      }}
                    >
                      {p.toLocaleString()}🧀
                    </button>
                  );
                })}
                <div className="relative flex-1 min-w-[120px]">
                  <input
                    type="number"
                    min={0}
                    step={100}
                    value={priceText}
                    onChange={(e) => setPriceText(e.target.value)}
                    placeholder="직접 입력 (예: 2000)"
                    aria-label="치즈 가격 직접 입력"
                    className="w-full pl-3 pr-7 py-1.5 rounded-full text-xs font-bold tabular-nums border"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  />
                  <span
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] pointer-events-none"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    🧀
                  </span>
                </div>
              </div>
            </div>

            {/* Difficulty (1~5 stars) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  난이도 (1~5)
                </span>
                {difficulty > 0 && (
                  <button
                    type="button"
                    onClick={() => setDifficulty(0)}
                    className="text-[11px] cursor-pointer hover:underline"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    미설정으로
                  </button>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((lv) => {
                  const active = difficulty >= lv;
                  return (
                    <button
                      key={lv}
                      type="button"
                      onClick={() => setDifficulty(difficulty === lv ? 0 : lv)}
                      className="flex-1 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors"
                      style={{
                        backgroundColor: active ? 'rgba(var(--accent-rgb), 0.16)' : 'var(--chip-bg)',
                        color: active ? 'var(--accent)' : 'var(--text-muted)',
                      }}
                    >
                      {'★'.repeat(lv)}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Admin-only Singing Key */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  가창 키 <span className="text-[11px] font-normal opacity-75">(관리자 페이지 전용)</span>
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {KEY_PRESETS.map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setKeyVal(k)}
                    className="px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer"
                    style={{
                      backgroundColor: keyVal === k ? 'var(--text-primary)' : 'var(--chip-bg)',
                      color: keyVal === k ? 'var(--bg-panel)' : 'var(--text-secondary)',
                    }}
                  >
                    {k}
                  </button>
                ))}
                <input
                  type="text"
                  value={keyVal}
                  onChange={(e) => setKeyVal(e.target.value)}
                  placeholder="직접 입력 (예: -2키)"
                  aria-label="가창 키 직접 입력"
                  className="w-24 px-2.5 py-1 rounded-full text-xs font-semibold border"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-semibold block" style={{ color: 'var(--text-secondary)' }}>
                어떻게 부를 수 있나요?
              </span>
              <div className="grid grid-cols-4 gap-1.5">
                {(['ready', 'one_verse', 'practicing', 'special'] as SongStatus[]).map((st) => {
                  const active = status === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatus(st)}
                      className="py-2 rounded-lg text-xs font-bold cursor-pointer transition-colors"
                      style={{
                        backgroundColor: active ? 'var(--accent)' : 'var(--chip-bg)',
                        color: active ? 'var(--accent-on)' : 'var(--text-secondary)',
                      }}
                    >
                      {STATUS_META[st].shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsRecommended((prev) => !prev)}
              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors"
              style={{
                backgroundColor: isRecommended ? 'rgba(var(--accent-rgb), 0.14)' : 'var(--bg-panel-alt)',
                color: isRecommended ? 'var(--accent)' : 'var(--text-secondary)',
              }}
            >
              <span className="inline-flex items-center gap-2">
                <Star className={`w-4 h-4 ${isRecommended ? 'fill-current' : ''}`} />
                <span>입덕 추천곡으로 강조하기</span>
              </span>
              <span>{isRecommended ? 'ON' : 'OFF'}</span>
            </button>
          </div>

          {/* Core 3: YouTube MR URL & Optional 1-line note */}
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                <Youtube className="w-3.5 h-3.5 text-rose-400" />
                <span>유튜브 MR URL (선택)</span>
              </span>
              {(title.trim() || artist.trim()) && (
                <a
                  href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${artist} ${title} MR`.trim())}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold hover:underline"
                  style={{ color: 'var(--accent)' }}
                >
                  <span>유튜브에서 MR 찾기</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
            <input
              type="url"
              value={mrUrl}
              onChange={(e) => setMrUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
              className="w-full px-3.5 py-2.5 rounded-lg text-sm border"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              한줄 코멘트 (선택)
            </span>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="예: 새벽 방송 단골곡이에요 · 후렴 떼창 필수!"
              className="w-full px-3.5 py-2.5 rounded-lg text-sm border"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            />
          </label>

          {/* Collapsible Advanced Settings (keeps default modal clean & effortless!) */}
          <div className="border-t pt-3" style={{ borderColor: 'var(--border-subtle)' }}>
            <button
              type="button"
              onClick={() => setShowAdvanced((prev) => !prev)}
              className="w-full flex items-center justify-between py-1 text-xs font-bold cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              <span>세부 설정 더보기 (언어 · 장르 · 태그 · 검색 별칭 · 유튜브 링크)</span>
              {showAdvanced ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>

            {showAdvanced && (
              <div className="mt-3 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                      언어
                    </span>
                    <select
                      value={language}
                      onChange={(e) => setLanguage(e.target.value as SongLanguage)}
                      className="w-full px-3 py-2 rounded-lg text-xs border"
                      style={{
                        backgroundColor: 'var(--bg-elevated)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      {(['KR', 'JP', 'EN', 'ETC'] as SongLanguage[]).map((lang) => (
                        <option key={lang} value={lang} style={{ backgroundColor: 'var(--bg-panel)' }}>
                          {LANGUAGE_LABELS[lang]}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block space-y-1">
                    <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                      추가일
                    </span>
                    <input
                      type="date"
                      value={addedAt}
                      onChange={(e) => setAddedAt(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg text-xs border"
                      style={{
                        backgroundColor: 'var(--bg-elevated)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    />
                  </label>
                </div>

                {/* Genres */}
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold block" style={{ color: 'var(--text-secondary)' }}>
                    장르
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {DEFAULT_GENRES.map((g) => {
                      const active = selectedGenres.includes(g);
                      return (
                        <button
                          key={g}
                          type="button"
                          onClick={() => toggleCommaItem(genresText, setGenresText, g)}
                          className="px-2.5 py-0.5 rounded-full text-[11px] font-medium cursor-pointer"
                          style={{
                            backgroundColor: active ? 'var(--accent)' : 'var(--chip-bg)',
                            color: active ? 'var(--accent-on)' : 'var(--text-muted)',
                          }}
                        >
                          {g}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Moods */}
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold block" style={{ color: 'var(--text-secondary)' }}>
                    분위기 태그
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {DEFAULT_MOODS.map((m) => {
                      const active = selectedMoods.includes(m);
                      return (
                        <button
                          key={m}
                          type="button"
                          onClick={() => toggleCommaItem(moodsText, setMoodsText, m)}
                          className="px-2.5 py-0.5 rounded-full text-[11px] font-medium cursor-pointer"
                          style={{
                            backgroundColor: active ? 'var(--accent)' : 'var(--chip-bg)',
                            color: active ? 'var(--accent-on)' : 'var(--text-muted)',
                          }}
                        >
                          #{m}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <label className="block space-y-1">
                  <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    검색 별칭 (쉼표 구분 — 한국어/일본어/애니 제목)
                  </span>
                  <input
                    type="text"
                    value={aliasesText}
                    onChange={(e) => setAliasesText(e.target.value)}
                    placeholder="예: 좋은 날, 아이유, Good Day"
                    className="w-full px-3 py-2 rounded-lg text-xs border"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    유튜브 커버/클립 링크
                  </span>
                  <input
                    type="url"
                    value={youtubeUrl}
                    onChange={(e) => setYoutubeUrl(e.target.value)}
                    placeholder="https://youtu.be/..."
                    className="w-full px-3 py-2 rounded-lg text-xs border"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    커버 이미지 URL 직접 입력
                  </span>
                  <input
                    type="text"
                    value={coverUrl}
                    onChange={(e) => setCoverUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-2 rounded-lg text-xs border"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </label>

                <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isNew}
                    onChange={(e) => setIsNew(e.target.checked)}
                    className="accent-[var(--accent)] w-4 h-4"
                  />
                  <span>신곡(NEW) 표시</span>
                </label>
              </div>
            )}
          </div>

          {/* Footer Buttons */}
          <div className="pt-3 flex items-center justify-end gap-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-full text-sm font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--chip-bg)', color: 'var(--text-secondary)' }}
            >
              취소
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-sm font-bold cursor-pointer transition-transform enabled:active:scale-[0.96]"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-on)',
              }}
            >
              {isEdit ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              <span>{isEdit ? '저장' : '추가하기'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
