import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ExternalLink, Loader2, PenLine, Plus, Search, X, Youtube } from 'lucide-react';
import type { Song, SongStatus } from '../../types/songbook';
import { STATUS_META } from '../../types/songbook';
import { extractYouTubeMeta } from '../../utils/coverArt';
import { searchMusicMetadata, type MusicSearchCandidate } from '../../utils/musicSearch';
import { slugifyId } from '../../utils/search';

interface QuickAddSongBarProps {
  existingSongs: Song[];
  onQuickAdd: (song: Song) => void;
  onOpenManualModal: () => void;
}

interface PendingAddDraft {
  candidate: MusicSearchCandidate;
  title: string;
  artist: string;
  mrUrl: string;
  status: SongStatus;
  key: string;
  price: number;
  difficulty: number;
}

const QUICK_KEYS = ['원키', '+1', '+2', '+3', '-1', '-2'];
const QUICK_PRICES = [2000, 5000, 10000];

export function QuickAddSongBar({
  existingSongs,
  onQuickAdd,
  onOpenManualModal,
}: QuickAddSongBarProps) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<MusicSearchCandidate[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  // Lightweight MR confirmation modal when clicking "+ 추가"
  const [pending, setPending] = useState<PendingAddDraft | null>(null);
  const mrInputRef = useRef<HTMLInputElement | null>(null);

  // Ultra-simple inline manual quick add
  const [manualOpen, setManualOpen] = useState(false);
  const [manualTitle, setManualTitle] = useState('');
  const [manualArtist, setManualArtist] = useState('');
  const [manualMrUrl, setManualMrUrl] = useState('');

  const reqIdRef = useRef(0);

  const existingKeys = useMemo(() => {
    const set = new Set<string>();
    for (const s of existingSongs) {
      set.add(`${s.title.trim().toLowerCase()}::${s.artist.trim().toLowerCase()}`);
      for (const alias of s.aliases ?? []) {
        set.add(`${alias.trim().toLowerCase()}::${s.artist.trim().toLowerCase()}`);
      }
    }
    return set;
  }, [existingSongs]);

  const pendingTrackId = pending?.candidate.trackId ?? null;

  useEffect(() => {
    if (pendingTrackId !== null) {
      const raf = window.requestAnimationFrame(() => mrInputRef.current?.focus());
      return () => window.cancelAnimationFrame(raf);
    }
  }, [pendingTrackId]);

  const runSearch = async (term: string) => {
    const trimmed = term.trim();
    if (!trimmed) {
      setResults([]);
      setError(null);
      setHasSearched(false);
      return;
    }

    const myReqId = ++reqIdRef.current;
    setLoading(true);
    setError(null);

    try {
      const hits = await searchMusicMetadata(trimmed, 'ALL', 6);
      if (myReqId !== reqIdRef.current) return;
      setResults(hits);
      setHasSearched(true);
    } catch (err) {
      if (myReqId !== reqIdRef.current) return;
      setError(err instanceof Error ? err.message : '검색에 실패했어요. 잠시 후 다시 시도해 주세요.');
      setResults([]);
    } finally {
      if (myReqId === reqIdRef.current) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setError(null);
      setHasSearched(false);
      return;
    }

    const timer = window.setTimeout(() => {
      void runSearch(trimmed);
    }, 360);

    return () => window.clearTimeout(timer);
  }, [query]);

  const openConfirmModal = (item: MusicSearchCandidate) => {
    setPending({
      candidate: item,
      title: item.title,
      artist: item.artist,
      mrUrl: '',
      status: 'ready',
      key: '원키',
      price: 2000,
      difficulty: 3,
    });
  };

  const handleConfirmAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pending || !pending.title.trim() || !pending.artist.trim()) return;

    const { candidate, title, artist, mrUrl, status, key, price, difficulty } = pending;
    const today = new Date().toISOString().slice(0, 10);
    const searchTokens = query.trim();
    const aliases = new Set<string>();

    if (searchTokens && searchTokens.toLowerCase() !== title.trim().toLowerCase()) {
      aliases.add(searchTokens);
    }
    if (candidate.title.toLowerCase() !== title.trim().toLowerCase()) {
      aliases.add(candidate.title);
    }
    if (candidate.artist.toLowerCase() !== artist.trim().toLowerCase()) {
      aliases.add(candidate.artist);
    }
    if (candidate.album && candidate.album !== title.trim()) {
      aliases.add(candidate.album);
    }

    const aliasList = [...aliases];

    const newSong: Song = {
      id: slugifyId(artist.trim(), title.trim()),
      title: title.trim(),
      artist: artist.trim(),
      ...(aliasList.length > 0 ? { aliases: aliasList } : {}),
      language: candidate.language,
      genres: [candidate.genre || '기타'],
      status: price >= 5000 ? 'special' : status,
      key: key || '원키',
      price,
      ...(difficulty > 0 ? { difficulty } : {}),
      isRecommended: false,
      isNew: true,
      ...(mrUrl.trim() ? { mrUrl: mrUrl.trim() } : {}),
      coverUrl: candidate.coverUrl,
      addedAt: today,
    };

    onQuickAdd(newSong);
    setPending(null);
  };

  const handleManualQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualTitle.trim() || !manualArtist.trim()) return;

    const combined = `${manualTitle} ${manualArtist}`;
    const language = /[ぁ-ゔァ-ヴー]/.test(combined)
      ? 'JP'
      : /[가-힣]/.test(combined)
        ? 'KR'
        : 'EN';

    onQuickAdd({
      id: slugifyId(manualArtist.trim(), manualTitle.trim()),
      title: manualTitle.trim(),
      artist: manualArtist.trim(),
      language,
      genres: [language === 'JP' ? 'J-POP' : language === 'KR' ? 'K-POP' : 'POP'],
      status: 'ready',
      key: '원키',
      price: 2000,
      isNew: true,
      ...(manualMrUrl.trim() ? { mrUrl: manualMrUrl.trim() } : {}),
      addedAt: new Date().toISOString().slice(0, 10),
    });

    setManualTitle('');
    setManualArtist('');
    setManualMrUrl('');
    setManualOpen(false);
  };

  const pendingYtMeta = pending ? extractYouTubeMeta(pending.mrUrl) : null;
  const youtubeMrSearchUrl = pending
    ? `https://www.youtube.com/results?search_query=${encodeURIComponent(`${pending.artist} ${pending.title} MR`)}`
    : '';

  return (
    <>
      <section
        className="rounded-2xl p-5 space-y-4"
        style={{ backgroundColor: 'var(--bg-panel)' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold tracking-[-0.01em]" style={{ color: 'var(--text-primary)' }}>
              노래 빠른 추가
            </h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              곡을 검색해 <strong>+ 추가</strong>를 누르면 유튜브 MR 링크만 쓱 붙여넣고 바로 등록돼요.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setManualOpen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors hover:bg-[var(--chip-hover)]"
            style={{ backgroundColor: 'var(--chip-bg)', color: 'var(--text-secondary)' }}
          >
            <PenLine className="w-3.5 h-3.5" />
            <span>{manualOpen ? '직접 입력 닫기' : '검색 안 되는 곡 직접 추가'}</span>
          </button>
        </div>

        {/* Main Search Input */}
        <div className="relative">
          <Search
            className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
            style={{ color: 'var(--text-muted)' }}
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void runSearch(query);
              }
            }}
            placeholder="추가할 노래 검색 (예: 아이유 좋은 날, 뉴진스 하입보이, YOASOBI 아이돌)"
            aria-label="추가할 노래 검색"
            className="w-full pl-11 pr-11 py-3.5 rounded-full text-sm font-medium border border-transparent focus:border-[var(--accent)] transition-colors"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
            }}
          />
          <div className="absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center">
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" style={{ color: 'var(--accent)' }} />
            ) : query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="검색어 지우기"
                className="w-6 h-6 rounded-full flex items-center justify-center cursor-pointer hover:bg-[var(--chip-hover)]"
                style={{ color: 'var(--text-muted)' }}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : null}
          </div>
        </div>

        {/* Instant Search Results */}
        {error && <p className="text-xs text-rose-400 px-1">{error}</p>}

        {results.length > 0 && (
          <div className="space-y-1.5">
            {results.map((item) => {
              const alreadyAdded = existingKeys.has(
                `${item.title.trim().toLowerCase()}::${item.artist.trim().toLowerCase()}`,
              );

              return (
                <div
                  key={item.trackId}
                  className="flex items-center justify-between gap-3 p-2.5 rounded-xl transition-colors hover:bg-[var(--bg-hover)]"
                  style={{ backgroundColor: 'var(--bg-panel-alt)' }}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <img
                      src={item.coverUrl}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-[6px] object-cover shrink-0"
                      style={{ boxShadow: 'inset 0 0 0 1px var(--img-ring)' }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                        {item.title}
                      </div>
                      <div className="text-xs truncate mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                        {item.artist}
                        <span className="opacity-50"> · </span>
                        <span style={{ color: 'var(--text-muted)' }}>
                          {item.genre}
                          {item.releaseYear ? ` · ${item.releaseYear}` : ''}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={alreadyAdded}
                    onClick={() => openConfirmModal(item)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold shrink-0 whitespace-nowrap transition-transform enabled:active:scale-[0.96] disabled:opacity-60 cursor-pointer disabled:cursor-default"
                    style={{
                      backgroundColor: alreadyAdded ? 'var(--chip-bg)' : 'var(--accent)',
                      color: alreadyAdded ? 'var(--text-muted)' : 'var(--accent-on)',
                    }}
                  >
                    {alreadyAdded ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>등록됨</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                        <span>추가</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {hasSearched && !loading && results.length === 0 && !error && (
          <div
            className="rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
            style={{ backgroundColor: 'var(--bg-panel-alt)', color: 'var(--text-secondary)' }}
          >
            <span>검색 결과가 없어요. 제목·가수·MR 링크만 간단히 직접 추가할 수 있어요!</span>
            <button
              type="button"
              onClick={() => {
                setManualTitle(query.trim());
                setManualOpen(true);
              }}
              className="px-3.5 py-1.5 rounded-full font-bold cursor-pointer"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-on)' }}
            >
              직접 추가하기
            </button>
          </div>
        )}

        {/* Ultra-Simple Manual Add (Title + Artist + Optional MR URL) */}
        {manualOpen && (
          <form
            onSubmit={handleManualQuickSubmit}
            className="rounded-xl p-4 space-y-3"
            style={{ backgroundColor: 'var(--bg-panel-alt)' }}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                직접 추가하기
              </span>
              <button
                type="button"
                onClick={onOpenManualModal}
                className="text-[11px] font-semibold underline cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
              >
                상세 입력 창 열기
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                required
                value={manualTitle}
                onChange={(e) => setManualTitle(e.target.value)}
                placeholder="곡 제목 *"
                className="px-3.5 py-2.5 rounded-lg text-sm border"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              />
              <input
                type="text"
                required
                value={manualArtist}
                onChange={(e) => setManualArtist(e.target.value)}
                placeholder="가수 이름 *"
                className="px-3.5 py-2.5 rounded-lg text-sm border"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="url"
                value={manualMrUrl}
                onChange={(e) => setManualMrUrl(e.target.value)}
                placeholder="유튜브 MR URL (선택)"
                className="flex-1 px-3.5 py-2.5 rounded-lg text-sm border"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-lg text-xs font-bold shrink-0 cursor-pointer"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-on)' }}
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>추가</span>
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Lightweight YouTube MR URL Confirm Modal */}
      {pending && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => setPending(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl overflow-hidden animate-modal-in"
            style={{
              backgroundColor: 'var(--bg-panel)',
              boxShadow: 'var(--shadow-soft)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="px-5 py-4 border-b flex items-center justify-between"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <span className="font-bold text-base" style={{ color: 'var(--text-primary)' }}>
                노래 추가 · 유튜브 MR 연결
              </span>
              <button
                type="button"
                onClick={() => setPending(null)}
                aria-label="닫기"
                className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer hover:bg-[var(--chip-hover)]"
                style={{ color: 'var(--text-secondary)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmAdd} className="p-5 space-y-4">
              {/* Album Cover + Editable Korean Title/Artist */}
              <div className="flex items-center gap-3.5">
                <img
                  src={pending.candidate.coverUrl}
                  alt={pending.title}
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 rounded-lg object-cover shrink-0"
                  style={{ boxShadow: 'inset 0 0 0 1px var(--img-ring)' }}
                />
                <div className="flex-1 min-w-0 space-y-1.5">
                  <input
                    type="text"
                    required
                    value={pending.title}
                    onChange={(e) => setPending({ ...pending, title: e.target.value })}
                    aria-label="표시할 곡 제목"
                    className="w-full px-2.5 py-1 rounded-md text-sm font-bold border border-transparent focus:border-[var(--border-strong)]"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      color: 'var(--text-primary)',
                    }}
                  />
                  <input
                    type="text"
                    required
                    value={pending.artist}
                    onChange={(e) => setPending({ ...pending, artist: e.target.value })}
                    aria-label="표시할 가수 이름"
                    className="w-full px-2.5 py-1 rounded-md text-xs border border-transparent focus:border-[var(--border-strong)]"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      color: 'var(--text-secondary)',
                    }}
                  />
                </div>
              </div>

              {/* Primary Focus: YouTube MR URL */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="quick-mr-url"
                    className="inline-flex items-center gap-1.5 text-xs font-bold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    <Youtube className="w-4 h-4 text-rose-400" />
                    <span>유튜브 MR URL (선택)</span>
                  </label>

                  <a
                    href={youtubeMrSearchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold hover:underline"
                    style={{ color: 'var(--accent)' }}
                  >
                    <span>유튜브에서 MR 찾기</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                <input
                  id="quick-mr-url"
                  ref={mrInputRef}
                  type="url"
                  value={pending.mrUrl}
                  onChange={(e) => setPending({ ...pending, mrUrl: e.target.value })}
                  placeholder="https://www.youtube.com/watch?v=... (없으면 바로 Enter)"
                  className="w-full px-3.5 py-2.5 rounded-lg text-sm border"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: pendingYtMeta ? 'rgba(52, 211, 153, 0.5)' : 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />

                {pendingYtMeta && (
                  <div className="flex items-center gap-2.5 p-2 rounded-lg" style={{ backgroundColor: 'var(--bg-panel-alt)' }}>
                    <img
                      src={pendingYtMeta.thumbnailUrl}
                      alt="MR 영상 미리보기"
                      className="w-14 h-8 rounded object-cover shrink-0"
                    />
                    <span className="text-xs font-semibold text-emerald-400">
                      유튜브 MR 링크 확인 완료!
                    </span>
                  </div>
                )}
              </div>

              {/* Compact 1-click Status & Key */}
              <div className="space-y-2">
                <div className="grid grid-cols-4 gap-1.5">
                  {(['ready', 'one_verse', 'practicing', 'special'] as SongStatus[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setPending({ ...pending, status: st })}
                      className="py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors"
                      style={{
                        backgroundColor: pending.status === st ? 'var(--accent)' : 'var(--chip-bg)',
                        color: pending.status === st ? 'var(--accent-on)' : 'var(--text-secondary)',
                      }}
                    >
                      {STATUS_META[st].shortLabel}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-semibold shrink-0 mr-1" style={{ color: 'var(--text-muted)' }}>
                    치즈🧀
                  </span>
                  {QUICK_PRICES.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() =>
                        setPending({
                          ...pending,
                          price: p,
                          status: p >= 5000 ? 'special' : 'ready',
                        })
                      }
                      className="px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer shrink-0 tabular-nums"
                      style={{
                        backgroundColor: pending.price === p ? 'var(--accent)' : 'var(--chip-bg)',
                        color: pending.price === p ? 'var(--accent-on)' : 'var(--text-secondary)',
                      }}
                    >
                      {p.toLocaleString()}🧀
                    </button>
                  ))}
                  <input
                    type="number"
                    min={0}
                    step={100}
                    value={pending.price}
                    onChange={(e) => {
                      const val = Math.max(0, Number(e.target.value) || 0);
                      setPending({
                        ...pending,
                        price: val,
                        status: val >= 5000 ? 'special' : pending.status === 'special' ? 'ready' : pending.status,
                      });
                    }}
                    aria-label="치즈 금액 직접 입력"
                    className="w-24 px-2.5 py-1 rounded-full text-[11px] font-semibold tabular-nums border"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  <span className="text-[11px] font-semibold shrink-0 mr-1" style={{ color: 'var(--text-muted)' }}>
                    난이도
                  </span>
                  {[1, 2, 3, 4, 5].map((lv) => (
                    <button
                      key={lv}
                      type="button"
                      onClick={() =>
                        setPending({ ...pending, difficulty: pending.difficulty === lv ? 0 : lv })
                      }
                      aria-label={`난이도 ${lv}`}
                      className="px-2 py-1 rounded-full text-xs font-bold cursor-pointer shrink-0 transition-colors"
                      style={{
                        backgroundColor: pending.difficulty >= lv ? 'rgba(var(--accent-rgb), 0.16)' : 'var(--chip-bg)',
                        color: pending.difficulty >= lv ? 'var(--accent)' : 'var(--text-muted)',
                      }}
                    >
                      ★{lv}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  <span className="text-[11px] font-semibold shrink-0 mr-1" style={{ color: 'var(--text-muted)' }}>
                    가창 키 (관리자용)
                  </span>
                  {QUICK_KEYS.map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setPending({ ...pending, key: k })}
                      className="px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer shrink-0"
                      style={{
                        backgroundColor: pending.key === k ? 'var(--text-primary)' : 'var(--chip-bg)',
                        color: pending.key === k ? 'var(--bg-panel)' : 'var(--text-secondary)',
                      }}
                    >
                      {k}
                    </button>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPending(null)}
                  className="px-4 py-2.5 rounded-full text-xs font-semibold cursor-pointer"
                  style={{ backgroundColor: 'var(--chip-bg)', color: 'var(--text-secondary)' }}
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs font-bold cursor-pointer transition-transform enabled:active:scale-[0.96]"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-on)' }}
                >
                  <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>{pending.mrUrl.trim() ? 'MR과 함께 등록' : '노래책에 등록'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
