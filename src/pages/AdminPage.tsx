import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpDown,
  Check,
  ChevronDown,
  Cloud,
  CloudUpload,
  Download,
  ExternalLink,
  FileSpreadsheet,
  ImagePlus,
  Loader2,
  LogOut,
  Music2,
  Palette,
  Pencil,
  RotateCcw,
  Search,
  ShieldCheck,
  Star,
  Trash2,
} from 'lucide-react';
import type { Song, SongStatus, ThemeMode, VtuberProfile } from '../types/songbook';
import { STATUS_META } from '../types/songbook';
import {
  logoutAdminSession,
  probeAdminAuth,
  publishViaCloudflareServer,
  type AdminAuthState,
} from '../utils/adminAuth';
import { downloadTextFile } from '../utils/csv';
import { findBestCoverForSong } from '../utils/musicSearch';
import { matchesSearch } from '../utils/search';
import { CoverThumbnail } from '../components/common/CoverThumbnail';
import { Toast } from '../components/common/Toast';
import { AdminLockScreen } from '../components/admin/AdminLockScreen';
import { BulkCsvPanel } from '../components/admin/BulkCsvPanel';
import { GitHubPublishPanel } from '../components/admin/GitHubPublishPanel';
import { ProfileThemePanel } from '../components/admin/ProfileThemePanel';
import { QuickAddSongBar } from '../components/admin/QuickAddSongBar';
import { SongEditorModal } from '../components/admin/SongEditorModal';

interface AdminPageProps {
  profile: VtuberProfile;
  songs: Song[];
  mode: ThemeMode;
  hasLocalDraft: boolean;
  onSaveDraft: (nextProfile: VtuberProfile, nextSongs: Song[]) => void;
  onClearDraft: () => Promise<void>;
  onMarkPublished: () => void;
  onGoViewer: () => void;
}

type AdminTab = 'songs' | 'csv' | 'profile' | 'publish';
type AdminSortOption = 'recent' | 'title' | 'artist' | 'price_desc' | 'difficulty_desc';

const ADMIN_SORT_OPTIONS: Array<{ value: AdminSortOption; label: string }> = [
  { value: 'recent', label: '최근 추가순' },
  { value: 'title', label: '제목순' },
  { value: 'artist', label: '아티스트순' },
  { value: 'price_desc', label: '치즈 높은순' },
  { value: 'difficulty_desc', label: '난이도 높은순' },
];

export default function AdminPage({
  profile,
  songs,
  mode,
  hasLocalDraft,
  onSaveDraft,
  onClearDraft,
  onMarkPublished,
  onGoViewer,
}: AdminPageProps) {
  const [authState, setAuthState] = useState<AdminAuthState | null>(null);
  const [tab, setTab] = useState<AdminTab>('songs');
  const [query, setQuery] = useState('');
  const [adminSort, setAdminSort] = useState<AdminSortOption>('recent');
  const [sortMenuOpen, setSortMenuOpen] = useState(false);
  const sortMenuRef = useRef<HTMLDivElement | null>(null);
  const [editingSong, setEditingSong] = useState<Song | null | undefined>(undefined);
  const [enrichProgress, setEnrichProgress] = useState<{ done: number; total: number } | null>(null);
  const [quickPublishing, setQuickPublishing] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  useEffect(() => {
    let alive = true;
    void probeAdminAuth().then((state) => {
      if (alive) setAuthState(state);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!sortMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (sortMenuRef.current && !sortMenuRef.current.contains(e.target as Node)) {
        setSortMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSortMenuOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [sortMenuOpen]);

  const notify = (msg: string) => {
    setToastMsg(msg);
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMsg(null), 2600);
  };

  const missingCoverCount = useMemo(
    () => songs.filter((s) => !s.coverUrl?.trim()).length,
    [songs],
  );

  const filteredSongs = useMemo(() => {
    const base = query.trim() ? songs.filter((s) => matchesSearch(s, query)) : [...songs];
    switch (adminSort) {
      case 'title':
        return [...base].sort((a, b) => a.title.localeCompare(b.title, 'ko-KR'));
      case 'artist':
        return [...base].sort((a, b) => {
          const ad = a.artist.localeCompare(b.artist, 'ko-KR');
          return ad !== 0 ? ad : a.title.localeCompare(b.title, 'ko-KR');
        });
      case 'price_desc':
        return [...base].sort((a, b) => {
          const pd = (b.price ?? 0) - (a.price ?? 0);
          return pd !== 0 ? pd : a.title.localeCompare(b.title, 'ko-KR');
        });
      case 'difficulty_desc':
        return [...base].sort((a, b) => {
          const dd = (b.difficulty ?? 0) - (a.difficulty ?? 0);
          return dd !== 0 ? dd : a.title.localeCompare(b.title, 'ko-KR');
        });
      case 'recent':
      default:
        return base;
    }
  }, [adminSort, query, songs]);

  const handleUpsertSong = (saved: Song) => {
    const exists = songs.some((s) => s.id === saved.id);
    const nextSongs = exists
      ? songs.map((s) => (s.id === saved.id ? saved : s))
      : [saved, ...songs];
    onSaveDraft(profile, nextSongs);
    setEditingSong(undefined);
    notify(exists ? `『${saved.title}』 수정 완료` : `『${saved.title}』 추가 완료`);
  };

  const handleQuickAddSong = (song: Song) => {
    onSaveDraft(profile, [song, ...songs]);
    notify(`『${song.title}』 바로 추가 완료!`);
  };

  const handleDeleteSong = (song: Song) => {
    onSaveDraft(
      profile,
      songs.filter((s) => s.id !== song.id),
    );
    notify(`『${song.title}』 삭제됨`);
  };

  const handleInlineStatusChange = (song: Song, nextStatus: SongStatus) => {
    onSaveDraft(
      profile,
      songs.map((s) => (s.id === song.id ? { ...s, status: nextStatus } : s)),
    );
  };

  const handleQuickToggle = (song: Song, field: 'isRecommended' | 'isNew') => {
    onSaveDraft(
      profile,
      songs.map((s) => (s.id === song.id ? { ...s, [field]: !s[field] } : s)),
    );
  };

  const handleBulkEnrichCovers = async () => {
    const targets = songs.filter((s) => !s.coverUrl?.trim());
    if (targets.length === 0) {
      notify('모든 곡에 이미 앨범 커버가 있어요!');
      return;
    }

    setEnrichProgress({ done: 0, total: targets.length });
    const updatedMap = new Map<string, string>();

    for (let i = 0; i < targets.length; i += 1) {
      const song = targets[i];
      try {
        const hit = await findBestCoverForSong(song.title, song.artist, song.language);
        if (hit?.coverUrl) updatedMap.set(song.id, hit.coverUrl);
      } catch {
        // Skip failed lookup and keep going
      }
      setEnrichProgress({ done: i + 1, total: targets.length });
      await new Promise((r) => window.setTimeout(r, 220));
    }

    if (updatedMap.size > 0) {
      onSaveDraft(
        profile,
        songs.map((s) => (updatedMap.has(s.id) ? { ...s, coverUrl: updatedMap.get(s.id) } : s)),
      );
      notify(`${updatedMap.size}곡의 공식 앨범 커버를 채웠어요!`);
    } else {
      notify('새로 찾은 커버가 없어요.');
    }
    setEnrichProgress(null);
  };

  const handleImportSongs = (imported: Song[], importMode: 'append' | 'replace') => {
    onSaveDraft(profile, importMode === 'replace' ? imported : [...imported, ...songs]);
  };

  const handleLogout = async () => {
    if (!authState) return;
    await logoutAdminSession(authState.mode);
    setAuthState({ ...authState, authenticated: false });
  };

  const handleQuickServerPublish = async () => {
    if (!authState || quickPublishing) return;
    setQuickPublishing(true);
    try {
      const res = await publishViaCloudflareServer(
        profile,
        songs,
        `노래책 업데이트 (${songs.length}곡)`,
      );
      if (res.unauthorized) {
        setAuthState({ ...authState, authenticated: false });
        return;
      }
      if (res.ok) {
        onMarkPublished();
        notify('저장 & 배포 완료! 약 20~40초 뒤 시청자 사이트에 반영됩니다.');
      } else {
        notify(res.error || '서버 저장에 실패했어요. 무료 배포 탭에서 확인해 주세요.');
      }
    } finally {
      setQuickPublishing(false);
    }
  };

  const tabs: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: 'songs', label: `노래 관리 (${songs.length})`, icon: <Music2 className="w-4 h-4" /> },
    { id: 'csv', label: '엑셀 · 백업', icon: <FileSpreadsheet className="w-4 h-4" /> },
    { id: 'profile', label: '프로필 · 테마', icon: <Palette className="w-4 h-4" /> },
    { id: 'publish', label: '무료 배포 · 저장', icon: <CloudUpload className="w-4 h-4" /> },
  ];

  // Checking auth backend on mount
  if (!authState) {
    return (
      <div
        className="min-h-screen w-full flex flex-col items-center justify-center gap-3"
        style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-muted)' }}
      >
        <Loader2 className="w-6 h-6 animate-spin" style={{ color: 'var(--accent)' }} />
        <span className="text-xs font-semibold">관리자 인증 환경 확인 중...</span>
      </div>
    );
  }

  if (!authState.authenticated) {
    return (
      <AdminLockScreen
        vtuberName={profile.name}
        authState={authState}
        onUnlock={(nextState) => setAuthState(nextState)}
        onGoViewer={onGoViewer}
      />
    );
  }

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
    >
      {/* Top Studio Header */}
      <header
        className="sticky top-0 z-30 border-b backdrop-blur-xl px-4 sm:px-6 py-3.5"
        style={{ backgroundColor: 'var(--glass-bar)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onGoViewer}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold cursor-pointer hover:bg-[var(--chip-hover)]"
              style={{ backgroundColor: 'var(--chip-bg)', color: 'var(--text-primary)' }}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>노래책으로</span>
            </button>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="font-display font-bold text-base sm:text-lg">노래책 관리</h1>
                {authState.mode === 'cloudflare' && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-400">
                    <Cloud className="w-3 h-3" />
                    <span>서버 .env 인증됨</span>
                  </span>
                )}
                {authState.mode === 'local' && (
                  <span
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold"
                    style={{ backgroundColor: 'var(--chip-bg)', color: 'var(--text-secondary)' }}
                  >
                    <span>로컬 개발 모드</span>
                  </span>
                )}
                {authState.mode === 'static-pat' && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-sky-500/15 text-sky-400">
                    <ShieldCheck className="w-3 h-3" />
                    <span>GitHub 인증됨</span>
                  </span>
                )}
                {hasLocalDraft && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/18 ${
                      mode === 'light' ? 'text-amber-800' : 'text-amber-300'
                    }`}
                  >
                    저장 전
                  </span>
                )}
              </div>
              <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                검색해서 바로 추가하고, 다 끝난 뒤 저장/배포 버튼만 누르면 끝나요
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {authState.mode !== 'local' && (
              <button
                type="button"
                onClick={() => void handleLogout()}
                title="관리자 로그아웃 및 잠금"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold cursor-pointer hover:bg-[var(--chip-hover)]"
                style={{ backgroundColor: 'var(--chip-bg)', color: 'var(--text-secondary)' }}
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>로그아웃</span>
              </button>
            )}
            {hasLocalDraft && (
              <button
                type="button"
                onClick={async () => {
                  await onClearDraft();
                  notify('원본 상태로 되돌렸어요.');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold cursor-pointer hover:bg-[var(--chip-hover)]"
                style={{ backgroundColor: 'var(--chip-bg)', color: 'var(--text-secondary)' }}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>되돌리기</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                downloadTextFile('songs.json', `${JSON.stringify(songs, null, 2)}\n`, 'application/json');
                notify('songs.json 파일 저장 완료!');
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold cursor-pointer transition-transform enabled:active:scale-[0.96]"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-on)' }}
            >
              <Download className="w-3.5 h-3.5" />
              <span>songs.json 다운로드</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 space-y-5">
        {hasLocalDraft && tab !== 'publish' && (
          <div
            className="rounded-2xl border px-4 py-3 flex flex-wrap items-center justify-between gap-3"
            style={{
              backgroundColor: 'rgba(245, 158, 11, 0.1)',
              borderColor: 'rgba(245, 158, 11, 0.35)',
            }}
          >
            <p
              className={`text-xs sm:text-sm font-medium leading-relaxed ${
                mode === 'light' ? 'text-amber-900' : 'text-amber-200'
              }`}
            >
              지금 수정한 내용은 <strong>임시 저장</strong> 상태예요.{' '}
              {authState.mode === 'cloudflare' && authState.canPublish
                ? '오른쪽 버튼을 한 번 누르면 바로 저장 & 배포됩니다!'
                : '시청자 화면에 반영하려면 무료 배포 · 저장에서 전송해 주세요!'}
            </p>
            {authState.mode === 'cloudflare' && authState.canPublish ? (
              <button
                type="button"
                disabled={quickPublishing}
                onClick={() => void handleQuickServerPublish()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-extrabold cursor-pointer shrink-0 transition-transform enabled:active:scale-[0.96] disabled:opacity-55"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-on)' }}
              >
                {quickPublishing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <CloudUpload className="w-3.5 h-3.5" />
                )}
                <span>{quickPublishing ? '저장 & 배포 중...' : `지금 바로 저장 & 배포 (${songs.length}곡)`}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setTab('publish')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-extrabold cursor-pointer shrink-0 transition-transform active:scale-[0.96]"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-on)' }}
              >
                <CloudUpload className="w-3.5 h-3.5" />
                <span>저장 & 배포하러 가기</span>
              </button>
            )}
          </div>
        )}

        {/* Clean Tab Bar */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {tabs.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
                style={{
                  backgroundColor: active ? 'var(--text-primary)' : 'var(--bg-panel)',
                  color: active ? 'var(--bg-panel)' : 'var(--text-secondary)',
                }}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab 1: 3-Second Quick Add + Clean Registered List */}
        {tab === 'songs' && (
          <div className="space-y-5">
            <QuickAddSongBar
              existingSongs={songs}
              onQuickAdd={handleQuickAddSong}
              onOpenManualModal={() => setEditingSong(null)}
            />

            <section
              className="rounded-2xl"
              style={{ backgroundColor: 'var(--bg-panel)' }}
            >
              <div
                className="p-4 border-b flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <div className="relative flex-1 max-w-sm">
                  <Search
                    className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    style={{ color: 'var(--text-muted)' }}
                  />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={`등록된 ${songs.length}곡 중에서 찾기...`}
                    className="w-full pl-10 pr-4 py-2 rounded-full text-xs border border-transparent focus:border-[var(--border-strong)]"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {/* Custom Admin Sort Dropdown */}
                  <div ref={sortMenuRef} className="relative">
                    <button
                      type="button"
                      onClick={() => setSortMenuOpen((prev) => !prev)}
                      aria-haspopup="listbox"
                      aria-expanded={sortMenuOpen}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap hover:bg-[var(--chip-hover)]"
                      style={{
                        backgroundColor: sortMenuOpen ? 'var(--bg-panel)' : 'var(--bg-elevated)',
                        borderColor: sortMenuOpen ? 'rgba(var(--accent-rgb), 0.55)' : 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <ArrowUpDown className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                      <span>
                        {ADMIN_SORT_OPTIONS.find((o) => o.value === adminSort)?.label ?? '최근 추가순'}
                      </span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${
                          sortMenuOpen ? 'rotate-180' : ''
                        }`}
                        style={{ color: 'var(--text-muted)' }}
                      />
                    </button>

                    {sortMenuOpen && (
                      <div
                        role="listbox"
                        aria-label="관리자 곡 정렬"
                        className="absolute right-0 mt-2 w-44 rounded-2xl p-1.5 border z-40 animate-modal-in"
                        style={{
                          backgroundColor: 'var(--bg-panel)',
                          borderColor: 'var(--border-strong)',
                          boxShadow: 'var(--shadow-soft)',
                        }}
                      >
                        {ADMIN_SORT_OPTIONS.map((opt) => {
                          const active = opt.value === adminSort;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              role="option"
                              aria-selected={active}
                              onClick={() => {
                                setAdminSort(opt.value);
                                setSortMenuOpen(false);
                              }}
                              className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-left transition-colors cursor-pointer hover:bg-[var(--bg-hover)]"
                              style={{
                                backgroundColor: active ? 'rgba(var(--accent-rgb), 0.12)' : undefined,
                                color: active ? 'var(--accent)' : 'var(--text-primary)',
                              }}
                            >
                              <span>{opt.label}</span>
                              {active && <Check className="w-3.5 h-3.5 shrink-0 stroke-[2.5]" />}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {missingCoverCount > 0 && (
                    <button
                      type="button"
                      disabled={Boolean(enrichProgress)}
                      onClick={() => void handleBulkEnrichCovers()}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold cursor-pointer disabled:opacity-50"
                      style={{ backgroundColor: 'var(--chip-bg)', color: 'var(--text-primary)' }}
                    >
                      {enrichProgress ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>
                            커버 채우는 중 ({enrichProgress.done}/{enrichProgress.total})
                          </span>
                        </>
                      ) : (
                        <>
                          <ImagePlus className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                          <span>없는 커버 자동 채우기 ({missingCoverCount}곡)</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>

              <div className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                {filteredSongs.map((song) => (
                  <div
                    key={song.id}
                    className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-[var(--bg-hover)] transition-colors"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <CoverThumbnail song={song} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                          {song.title}
                        </div>
                        <div className="text-xs truncate flex items-center gap-1.5 tabular-nums" style={{ color: 'var(--text-muted)' }}>
                          <span className="truncate">{song.artist}</span>
                          {song.price !== undefined && (
                            <span
                              className="shrink-0 font-semibold"
                              style={{ color: song.price >= 5000 ? 'var(--accent)' : 'var(--text-secondary)' }}
                            >
                              · {song.price.toLocaleString()}🧀
                            </span>
                          )}
                          {song.difficulty ? (
                            <span className="shrink-0 font-semibold" style={{ color: 'var(--accent)' }}>
                              · ★{song.difficulty}
                            </span>
                          ) : null}
                          <span className="shrink-0" style={{ color: 'var(--text-secondary)' }}>
                            · 키 {song.key || '원키'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Simple Inline Controls */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      {song.mrUrl && (
                        <a
                          href={song.mrUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="등록된 유튜브 MR 열기"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition-colors hover:opacity-85"
                          style={{
                            backgroundColor: 'rgba(var(--accent-rgb), 0.16)',
                            color: 'var(--accent)',
                          }}
                        >
                          <span>MR</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      <select
                        value={song.status}
                        onChange={(e) => handleInlineStatusChange(song, e.target.value as SongStatus)}
                        aria-label={`${song.title} 상태 변경`}
                        className="px-2.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer outline-none"
                        style={{
                          backgroundColor: 'var(--chip-bg)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        {(['ready', 'one_verse', 'practicing', 'special'] as SongStatus[]).map((st) => (
                          <option key={st} value={st} style={{ backgroundColor: 'var(--bg-panel)' }}>
                            {STATUS_META[st].shortLabel}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => handleQuickToggle(song, 'isRecommended')}
                        title="입덕 추천곡 토글"
                        aria-label="추천곡 토글"
                        className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-colors hover:bg-[var(--chip-hover)]"
                        style={{
                          color: song.isRecommended ? 'var(--accent)' : 'var(--text-muted)',
                        }}
                      >
                        <Star className={`w-4 h-4 ${song.isRecommended ? 'fill-current' : ''}`} />
                      </button>

                      <button
                        type="button"
                        onClick={() => setEditingSong(song)}
                        title="세부 수정"
                        aria-label={`${song.title} 수정`}
                        className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-colors hover:bg-[var(--chip-hover)]"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteSong(song)}
                        title="삭제"
                        aria-label={`${song.title} 삭제`}
                        className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-colors hover:text-rose-400 hover:bg-[var(--chip-hover)]"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}

                {filteredSongs.length === 0 && (
                  <div className="py-12 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                    검색된 노래가 없어요.
                  </div>
                )}
              </div>
            </section>
          </div>
        )}

        {tab === 'csv' && (
          <BulkCsvPanel
            profile={profile}
            songs={songs}
            onImportSongs={handleImportSongs}
            onNotify={notify}
          />
        )}

        {tab === 'profile' && (
          <ProfileThemePanel
            profile={profile}
            onChange={(nextProfile) => onSaveDraft(nextProfile, songs)}
          />
        )}

        {tab === 'publish' && (
          <GitHubPublishPanel
            profile={profile}
            songs={songs}
            authState={authState}
            onPublished={onMarkPublished}
            onSessionExpired={() => setAuthState({ ...authState, authenticated: false })}
            onNotify={notify}
          />
        )}
      </main>

      {editingSong !== undefined && (
        <SongEditorModal
          initialSong={editingSong}
          existingSongs={songs}
          onSave={handleUpsertSong}
          onClose={() => setEditingSong(undefined)}
        />
      )}

      <Toast message={toastMsg} variant="info" />
    </div>
  );
}
