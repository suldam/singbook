"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { Category, Song } from "@/lib/types";
import { formatPrice } from "@/lib/format";
import StarRating from "./StarRating";

interface ITunesCandidate {
  trackId: number;
  title: string;
  artist: string;
  album: string;
  genreHint: string;
  coverUrl: string;
}

interface Props {
  initialAuthenticated: boolean;
  initialSongs: Song[];
  initialCategories: Category[];
}

type Mode = "itunes" | "manual";

export default function AdminPanel({
  initialAuthenticated,
  initialSongs,
  initialCategories,
}: Props) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const [songs, setSongs] = useState<Song[]>(initialSongs);
  const [categories, setCategories] = useState<Category[]>(initialCategories);

  const [mode, setMode] = useState<Mode>("itunes");
  const [searchTerm, setSearchTerm] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<ITunesCandidate[]>([]);
  const [searchError, setSearchError] = useState("");

  // 등록 폼 상태
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [genre, setGenre] = useState(initialCategories[0]?.name ?? "K-POP");
  const [customGenre, setCustomGenre] = useState("");
  const [difficulty, setDifficulty] = useState(3);
  const [price, setPrice] = useState("2000");
  const [coverUrl, setCoverUrl] = useState("");
  const [originalArtist, setOriginalArtist] = useState("");
  const [note, setNote] = useState("");
  const [previewError, setPreviewError] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // 곡 관리 목록 검색/삭제
  const [manageQuery, setManageQuery] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    setPreviewError(false);
  }, [coverUrl]);

  const loadAdminData = useCallback(async () => {
    const res = await fetch("/api/admin/songs", { cache: "no-store" });
    if (res.status === 401) {
      setAuthenticated(false);
      return;
    }
    if (!res.ok) return;
    const data = (await res.json()) as {
      songs: Song[];
      categories: Category[];
    };
    setSongs(data.songs);
    setCategories(data.categories);
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setAuthError(data.error ?? "로그인에 실패했어요.");
        return;
      }
      setPassword("");
      setAuthenticated(true);
      await loadAdminData();
    } catch {
      setAuthError("서버와 통신할 수 없어요.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setAuthenticated(false);
    setSearchResults([]);
    setFeedback(null);
  };

  const handleITunesSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    if (!q) return;
    setSearching(true);
    setSearchError("");
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/admin/itunes?q=${encodeURIComponent(q)}`,
        { cache: "no-store" }
      );
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const data = (await res.json()) as {
        results?: ITunesCandidate[];
        error?: string;
      };
      if (!res.ok) {
        setSearchError(data.error ?? "검색에 실패했어요.");
        setSearchResults([]);
        return;
      }
      setSearchResults(data.results ?? []);
      if ((data.results ?? []).length === 0) {
        setSearchError("검색 결과가 없어요. 다른 검색어나 '직접 입력' 탭을 이용해보세요.");
      }
    } catch {
      setSearchError("검색 중 오류가 발생했어요.");
    } finally {
      setSearching(false);
    }
  };

  const pickCandidate = (item: ITunesCandidate) => {
    setTitle(item.title);
    setArtist(item.artist);
    setCoverUrl(item.coverUrl);
    setFeedback({
      type: "success",
      text: `「${item.title}」 정보를 불러왔어요! 장르/난이도 확인 후 등록 버튼을 눌러주세요.`,
    });
  };

  const effectiveGenre = (customGenre.trim() || genre).trim();
  const numericPrice = Math.max(0, Number(price) || 0);
  const previewCategory =
    categories.find((c) => c.name === effectiveGenre) ?? {
      name: effectiveGenre || "장르",
      color: "#F0876D",
      emoji: "🎵",
    };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!title.trim() || !artist.trim() || !effectiveGenre) {
      setFeedback({
        type: "error",
        text: "곡 제목, 아티스트, 장르는 꼭 입력해주세요.",
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/songs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          artist: artist.trim(),
          genre: effectiveGenre,
          difficulty,
          price: numericPrice,
          coverUrl: coverUrl.trim(),
          originalArtist: originalArtist.trim(),
          note: note.trim(),
        }),
      });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const data = (await res.json()) as {
        song?: Song;
        categories?: Category[];
        error?: string;
      };
      if (!res.ok || !data.song) {
        setFeedback({
          type: "error",
          text: data.error ?? "곡 등록에 실패했어요.",
        });
        return;
      }
      setSongs((prev) => [data.song!, ...prev]);
      if (data.categories) setCategories(data.categories);
      setTitle("");
      setArtist("");
      setCoverUrl("");
      setOriginalArtist("");
      setNote("");
      setCustomGenre("");
      setSearchResults([]);
      setSearchTerm("");
      setFeedback({
        type: "success",
        text: `「${data.song.title}」 곡이 노래책에 등록되었어요!`,
      });
    } catch {
      setFeedback({
        type: "error",
        text: "저장 중 오류가 발생했어요.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/admin/songs?id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const data = (await res.json()) as { removed?: Song; error?: string };
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.error ?? "삭제에 실패했어요.",
        });
        return;
      }
      setSongs((prev) => prev.filter((s) => s.id !== id));
      setConfirmDeleteId(null);
      setFeedback({
        type: "success",
        text: `「${data.removed?.title ?? id}」 곡을 삭제했어요.`,
      });
    } catch {
      setFeedback({ type: "error", text: "삭제 중 오류가 발생했어요." });
    } finally {
      setDeletingId(null);
    }
  };

  const filteredSongs = useMemo(() => {
    const q = manageQuery.trim().toLowerCase();
    const list = q
      ? songs.filter((s) =>
          `${s.title} ${s.artist} ${s.genre}`.toLowerCase().includes(q)
        )
      : songs;
    return list.slice(0, 20);
  }, [songs, manageQuery]);

  // ── 로그인 화면 ──────────────────────────────────────────
  if (!authenticated) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-md items-center justify-center">
        <form
          onSubmit={handleLogin}
          className="glass-strong flex w-full flex-col gap-5 rounded-5xl p-8 text-center"
        >
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-peach-100 text-3xl shadow-soft">
            🔒
          </div>
          <div>
            <h1 className="bg-gradient-to-r from-peach-500 to-lavender-400 bg-clip-text text-2xl font-extrabold text-transparent">
              노래 등록 관리
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              관리자 비밀번호를 입력하면 노래를 쉽게 추가·관리할 수 있어요
            </p>
          </div>

          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="비밀번호 입력"
            autoFocus
            className="w-full rounded-full border border-white/80 bg-white/85 px-5 py-3 text-center text-sm font-medium text-ink-800 shadow-card outline-none transition focus:border-peach-300 focus:bg-white focus:shadow-soft"
          />

          {authError && (
            <p className="rounded-2xl bg-peach-50 px-4 py-2 text-sm font-medium text-peach-600">
              {authError}
            </p>
          )}

          <button
            type="submit"
            disabled={authLoading || !password}
            className="btn-peach w-full disabled:cursor-not-allowed disabled:opacity-60"
          >
            {authLoading ? "확인 중..." : "들어가기"}
          </button>

          <Link
            href="/"
            className="text-xs font-medium text-gray-400 underline decoration-dotted underline-offset-4 hover:text-peach-500"
          >
            ← 노래책으로 돌아가기
          </Link>
        </form>
      </div>
    );
  }

  // ── 관리자 화면 ──────────────────────────────────────────
  return (
    <div className="flex flex-col gap-6">
      {/* 상단 헤더 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="bg-gradient-to-r from-peach-500 to-lavender-400 bg-clip-text text-2xl font-extrabold text-transparent sm:text-3xl">
            🎵 노래 등록·관리
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            현재 총 <strong>{songs.length}곡</strong>이 등록되어 있어요
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/" className="btn-ghost text-sm">
            노래책 보기
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="btn-ghost text-sm text-gray-500 hover:text-peach-600"
          >
            로그아웃
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-3xl px-5 py-3 text-sm font-semibold shadow-card ${
            feedback.type === "success"
              ? "bg-mint-100 text-ink-800"
              : "bg-peach-100 text-peach-600"
          }`}
        >
          {feedback.type === "success" ? "✅ " : "⚠️ "}
          {feedback.text}
        </div>
      )}

      {/* 등록 카드 + 실시간 미리보기 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_280px]">
        <div className="glass-strong flex flex-col gap-5 rounded-4xl p-5 sm:p-6">
          {/* 입력 방식 탭 */}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setMode("itunes")}
              className={`chip cursor-pointer px-4 py-2 ${
                mode === "itunes"
                  ? "bg-peach-gradient text-white shadow-soft"
                  : "bg-white/75 text-ink-700 hover:bg-white"
              }`}
            >
              🔍 iTunes 검색으로 자동 등록
            </button>
            <button
              type="button"
              onClick={() => setMode("manual")}
              className={`chip cursor-pointer px-4 py-2 ${
                mode === "manual"
                  ? "bg-lavender-gradient text-white shadow-soft"
                  : "bg-white/75 text-ink-700 hover:bg-white"
              }`}
            >
              ✍️ 직접 입력
            </button>
          </div>

          {/* iTunes 검색 영역 */}
          {mode === "itunes" && (
            <div className="flex flex-col gap-3 rounded-3xl bg-white/55 p-4">
              <form onSubmit={handleITunesSearch} className="flex gap-2">
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="곡 제목이나 아티스트 검색 (예: 봄날 방탄소년단)"
                  className="min-w-0 flex-1 rounded-full border border-white/80 bg-white px-4 py-2.5 text-sm text-ink-800 outline-none focus:border-peach-300"
                />
                <button
                  type="submit"
                  disabled={searching || !searchTerm.trim()}
                  className="btn-peach shrink-0 px-5 py-2.5 text-sm disabled:opacity-60"
                >
                  {searching ? "검색 중..." : "검색"}
                </button>
              </form>

              {searchError && (
                <p className="text-xs font-medium text-peach-600">
                  {searchError}
                </p>
              )}

              {searchResults.length > 0 && (
                <div className="grid max-h-72 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                  {searchResults.map((item) => (
                    <button
                      key={item.trackId}
                      type="button"
                      onClick={() => pickCandidate(item)}
                      className="flex items-center gap-3 rounded-2xl border border-white/80 bg-white/85 p-2 text-left transition hover:border-peach-300 hover:bg-white hover:shadow-card"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.coverUrl}
                        alt={item.title}
                        className="h-12 w-12 shrink-0 rounded-xl object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-1 text-sm font-bold text-ink-800">
                          {item.title}
                        </p>
                        <p className="line-clamp-1 text-xs text-gray-500">
                          {item.artist}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 공통 곡 입력 폼 */}
          <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-sm font-semibold text-ink-700">
              <span>곡 제목 *</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="예: 밤양갱"
                required
                className="rounded-2xl border border-white/80 bg-white/90 px-4 py-2.5 text-sm font-normal text-ink-800 outline-none focus:border-peach-300"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-sm font-semibold text-ink-700">
              <span>아티스트 *</span>
              <input
                type="text"
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
                placeholder="예: 비비 (BIBI)"
                required
                className="rounded-2xl border border-white/80 bg-white/90 px-4 py-2.5 text-sm font-normal text-ink-800 outline-none focus:border-peach-300"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-sm font-semibold text-ink-700">
              <span>장르 *</span>
              <select
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                className="rounded-2xl border border-white/80 bg-white/90 px-4 py-2.5 text-sm font-normal text-ink-800 outline-none focus:border-peach-300"
              >
                {categories.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.emoji ? `${c.emoji} ` : ""}
                    {c.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1.5 text-sm font-semibold text-ink-700">
              <span>새 장르 직접 입력 (선택)</span>
              <input
                type="text"
                value={customGenre}
                onChange={(e) => setCustomGenre(e.target.value)}
                placeholder="입력하면 이 장르로 등록돼요"
                className="rounded-2xl border border-white/80 bg-white/90 px-4 py-2.5 text-sm font-normal text-ink-800 outline-none focus:border-peach-300"
              />
            </label>

            <div className="flex flex-col gap-1.5 text-sm font-semibold text-ink-700">
              <span>난이도</span>
              <div className="flex items-center gap-1 rounded-2xl border border-white/80 bg-white/90 px-3 py-2">
                {[1, 2, 3, 4, 5].map((lv) => (
                  <button
                    key={lv}
                    type="button"
                    onClick={() => setDifficulty(lv)}
                    aria-label={`난이도 ${lv}`}
                    className={`rounded-lg px-2 py-0.5 text-lg transition hover:scale-110 ${
                      lv <= difficulty ? "text-butter-300" : "text-gray-300"
                    }`}
                  >
                    ★
                  </button>
                ))}
                <span className="ml-auto text-xs font-medium text-gray-400">
                  {difficulty} / 5
                </span>
              </div>
            </div>

            <label className="flex flex-col gap-1.5 text-sm font-semibold text-ink-700">
              <span>치즈(금액, 무료면 0)</span>
              <input
                type="number"
                min={0}
                step={100}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="2000"
                className="rounded-2xl border border-white/80 bg-white/90 px-4 py-2.5 text-sm font-normal text-ink-800 outline-none focus:border-peach-300"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-sm font-semibold text-ink-700 sm:col-span-2">
              <span>앨범 커버 URL (iTunes 선택 시 자동 입력)</span>
              <input
                type="text"
                value={coverUrl}
                onChange={(e) => setCoverUrl(e.target.value)}
                placeholder="https://... 또는 /covers/my-song.jpg"
                className="rounded-2xl border border-white/80 bg-white/90 px-4 py-2.5 text-sm font-normal text-ink-800 outline-none focus:border-peach-300"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-sm font-semibold text-ink-700">
              <span>원곡자 (선택)</span>
              <input
                type="text"
                value={originalArtist}
                onChange={(e) => setOriginalArtist(e.target.value)}
                placeholder="커버곡인 경우 입력"
                className="rounded-2xl border border-white/80 bg-white/90 px-4 py-2.5 text-sm font-normal text-ink-800 outline-none focus:border-peach-300"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-sm font-semibold text-ink-700">
              <span>메모 / 가라오케 링크 (선택)</span>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="예: 🎵 가라오케: https://youtu.be/..."
                className="rounded-2xl border border-white/80 bg-white/90 px-4 py-2.5 text-sm font-normal text-ink-800 outline-none focus:border-peach-300"
              />
            </label>

            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={submitting}
                className="btn-peach w-full text-base disabled:opacity-60"
              >
                {submitting ? "등록 중..." : "✨ 노래책에 등록하기"}
              </button>
            </div>
          </form>
        </div>

        {/* 실시간 카드 미리보기 */}
        <div className="flex flex-col gap-3">
          <p className="px-2 text-xs font-bold uppercase tracking-wider text-gray-400">
            미리보기
          </p>
          <div className="card-surface overflow-hidden rounded-4xl">
            <div className="relative aspect-square w-full overflow-hidden bg-cream-200">
              {coverUrl && !previewError ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={coverUrl}
                  alt="미리보기 커버"
                  onError={() => setPreviewError(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-peach-100 via-cream-100 to-lavender-100 text-5xl">
                  <span>🎵</span>
                  <span className="mt-1 text-xs font-medium text-ink-700/60">
                    커버 미리보기
                  </span>
                </div>
              )}
              <div className="absolute left-2.5 top-2.5 flex items-center gap-1.5">
                <span
                  className="rounded-full px-2.5 py-1 text-xs font-bold text-white shadow-sm"
                  style={{ backgroundColor: previewCategory.color }}
                >
                  {previewCategory.name}
                </span>
                <span className="flex items-center rounded-full bg-white/95 px-2 py-1 shadow-sm">
                  <StarRating value={difficulty} />
                </span>
              </div>
              {formatPrice(numericPrice) && (
                <span className="absolute bottom-2.5 right-2.5 rounded-full bg-ink-900/80 px-2.5 py-1 text-xs font-bold text-white shadow-sm">
                  🧀 {formatPrice(numericPrice)}
                </span>
              )}
            </div>
            <div className="p-3.5">
              <h3 className="line-clamp-1 font-bold text-ink-800">
                {title || "곡 제목"}
              </h3>
              <p className="line-clamp-1 text-sm text-gray-500">
                {artist || "아티스트"}
              </p>
            </div>
          </div>
          <p className="rounded-2xl bg-white/60 p-3 text-xs leading-relaxed text-gray-500">
            💡 로컬 서버에서는 등록 즉시 <code>data/songs.json</code>에 저장됩니다.
            Vercel 무료 배포 환경은 파일 쓰기가 막혀 있으니, 로컬에서 등록한 뒤 GitHub에
            올려주세요.
          </p>
        </div>
      </div>

      {/* 최근 곡 목록 & 삭제 */}
      <div className="glass-strong flex flex-col gap-4 rounded-4xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold text-ink-800">
            등록된 곡 빠른 관리
          </h2>
          <input
            type="text"
            value={manageQuery}
            onChange={(e) => setManageQuery(e.target.value)}
            placeholder="제목/아티스트/장르로 찾기..."
            className="w-full rounded-full border border-white/80 bg-white/90 px-4 py-2 text-sm text-ink-800 outline-none focus:border-peach-300 sm:w-64"
          />
        </div>

        <div className="divide-y divide-white/60">
          {filteredSongs.map((s) => (
            <div
              key={s.id}
              className="flex items-center justify-between gap-3 py-2.5"
            >
              <div className="min-w-0 flex-1">
                <p className="line-clamp-1 text-sm font-bold text-ink-800">
                  {s.title}
                  <span className="ml-2 text-xs font-normal text-gray-400">
                    {s.genre} · ★{s.difficulty ?? 3}
                  </span>
                </p>
                <p className="line-clamp-1 text-xs text-gray-500">{s.artist}</p>
              </div>
              {confirmDeleteId === s.id ? (
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    disabled={deletingId === s.id}
                    onClick={() => handleDelete(s.id)}
                    className="rounded-full bg-peach-500 px-3 py-1 text-xs font-bold text-white transition hover:bg-peach-600 disabled:opacity-60"
                  >
                    {deletingId === s.id ? "삭제 중..." : "삭제 확인"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(null)}
                    className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-gray-500"
                  >
                    취소
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(s.id)}
                  className="shrink-0 rounded-full bg-white/75 px-3 py-1 text-xs font-semibold text-gray-500 transition hover:bg-peach-100 hover:text-peach-600"
                >
                  삭제
                </button>
              )}
            </div>
          ))}
        </div>
        {songs.length > 20 && !manageQuery.trim() && (
          <p className="text-center text-xs text-gray-400">
            최근 20곡만 표시 중이에요. 검색창으로 원하는 곡을 찾아보세요.
          </p>
        )}
      </div>
    </div>
  );
}
