import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  CloudUpload,
  ExternalLink,
  KeyRound,
  ShieldCheck,
} from 'lucide-react';
import type { GitHubConfig, Song, VtuberProfile } from '../../types/songbook';
import {
  publishViaCloudflareServer,
  type AdminAuthState,
} from '../../utils/adminAuth';
import { commitJsonToGitHub, testGitHubConnection } from '../../utils/githubApi';

interface GitHubPublishPanelProps {
  profile: VtuberProfile;
  songs: Song[];
  authState: AdminAuthState;
  onPublished: () => void;
  onSessionExpired: () => void;
  onNotify: (msg: string) => void;
}

const META_STORAGE_KEY = 'vtuber_songbook_gh_meta_v1';
const TOKEN_LOCAL_KEY = 'vtuber_songbook_gh_pat_local_v1';
const TOKEN_SESSION_KEY = 'vtuber_songbook_gh_pat_session_v1';

export function GitHubPublishPanel({
  profile,
  songs,
  authState,
  onPublished,
  onSessionExpired,
  onNotify,
}: GitHubPublishPanelProps) {
  const [defaultOwner = 'suldam', defaultRepo = 'singbook'] = (
    authState.repo || 'suldam/singbook'
  ).split('/');

  const [config, setConfig] = useState<GitHubConfig>(() => {
    let owner = defaultOwner;
    let repo = defaultRepo;
    let branch = authState.branch || 'main';
    try {
      const savedMeta = JSON.parse(localStorage.getItem(META_STORAGE_KEY) ?? '{}');
      owner = savedMeta.owner || defaultOwner;
      repo = savedMeta.repo || defaultRepo;
      branch = savedMeta.branch || authState.branch || 'main';
    } catch {
      // Ignore malformed storage
    }

    const localToken = localStorage.getItem(TOKEN_LOCAL_KEY) ?? '';
    const sessionToken = sessionStorage.getItem(TOKEN_SESSION_KEY) ?? '';
    return {
      owner,
      repo,
      branch,
      token: localToken || sessionToken,
      rememberToken: Boolean(localToken),
    };
  });

  const [testing, setTesting] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [serverPublishing, setServerPublishing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ ok: boolean; text: string; url?: string } | null>(
    null,
  );
  const [serverStatus, setServerStatus] = useState<{ ok: boolean; text: string; url?: string } | null>(
    null,
  );
  const [commitMsg, setCommitMsg] = useState(`노래책 업데이트 (${songs.length}곡)`);

  useEffect(() => {
    localStorage.setItem(
      META_STORAGE_KEY,
      JSON.stringify({ owner: config.owner, repo: config.repo, branch: config.branch }),
    );
    if (config.rememberToken && config.token) {
      localStorage.setItem(TOKEN_LOCAL_KEY, config.token);
      sessionStorage.removeItem(TOKEN_SESSION_KEY);
    } else if (config.token) {
      sessionStorage.setItem(TOKEN_SESSION_KEY, config.token);
      localStorage.removeItem(TOKEN_LOCAL_KEY);
    } else {
      localStorage.removeItem(TOKEN_LOCAL_KEY);
      sessionStorage.removeItem(TOKEN_SESSION_KEY);
    }
  }, [config]);

  const handleServerPublish = async () => {
    setServerPublishing(true);
    setServerStatus(null);
    const msg = commitMsg.trim() || `노래책 업데이트 (${songs.length}곡)`;
    const res = await publishViaCloudflareServer(profile, songs, msg);
    setServerPublishing(false);

    if (res.unauthorized) {
      onSessionExpired();
      return;
    }

    if (res.ok) {
      setServerStatus({
        ok: true,
        text: 'Cloudflare 서버로 GitHub 커밋 완료! 약 20~40초 뒤 시청자 노래책이 자동 갱신됩니다.',
        url: res.commitUrl,
      });
      onPublished();
      onNotify('Cloudflare 서버로 저장 & 배포 요청 완료!');
    } else {
      setServerStatus({
        ok: false,
        text: res.error || '서버 저장에 실패했어요.',
      });
    }
  };

  const handleTest = async () => {
    setTesting(true);
    setStatusMessage(null);
    const res = await testGitHubConnection(config);
    setStatusMessage({ ok: res.ok, text: res.message });
    setTesting(false);
  };

  const handlePublish = async () => {
    setPublishing(true);
    setStatusMessage(null);
    try {
      const msg = commitMsg.trim() || `노래책 업데이트 (${songs.length}곡)`;
      await commitJsonToGitHub(config, 'public/data/profile.json', profile, `${msg} - profile`);
      const res = await commitJsonToGitHub(config, 'public/data/songs.json', songs, `${msg} - songs`);
      setStatusMessage({
        ok: true,
        text: 'GitHub 반영 완료! Cloudflare Pages / GitHub Pages가 약 20~40초 후 시청자 사이트를 자동 갱신합니다.',
        url: res.commitUrl,
      });
      onPublished();
      onNotify('GitHub에 성공적으로 저장 및 배포 요청 완료!');
    } catch (err) {
      setStatusMessage({
        ok: false,
        text: err instanceof Error ? err.message : 'GitHub 저장 중 오류가 발생했습니다.',
      });
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Cloudflare Server-Side 1-Click Publish (Active when hosted on Cloudflare Pages) */}
      {authState.mode === 'cloudflare' && (
        <section
          className="rounded-2xl border p-5 space-y-4"
          style={{
            backgroundColor: 'rgba(var(--accent-rgb), 0.08)',
            borderColor: 'rgba(var(--accent-rgb), 0.3)',
          }}
        >
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 text-base font-extrabold" style={{ color: 'var(--accent)' }}>
              <Cloud className="w-5 h-5" />
              <span>Cloudflare 서버 .env 원클릭 저장 & 배포</span>
            </div>
            <span
              className="text-[11px] font-bold px-2.5 py-1 rounded-full"
              style={{ backgroundColor: 'var(--bg-panel)', color: 'var(--text-secondary)' }}
            >
              대상: {authState.repo} ({authState.branch})
            </span>
          </div>

          {authState.canPublish ? (
            <>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                Cloudflare 서버에 암호화 저장된 <code>GITHUB_TOKEN</code>으로 안전하게 커밋합니다.
                브라우저에 토큰을 입력할 필요 없이 버튼 한 번으로 바로 반영돼요!
              </p>

              <label className="block space-y-1">
                <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  업데이트 기록 메모 (커밋 메시지)
                </span>
                <input
                  type="text"
                  value={commitMsg}
                  onChange={(e) => setCommitMsg(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl text-sm border"
                  style={{
                    backgroundColor: 'var(--bg-panel)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
              </label>

              {serverStatus && (
                <div
                  className={`p-3.5 rounded-xl text-xs font-medium border flex items-start gap-2 ${
                    serverStatus.ok
                      ? 'bg-emerald-500/12 text-emerald-300 border-emerald-400/30'
                      : 'bg-rose-500/12 text-rose-300 border-rose-400/30'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <div>{serverStatus.text}</div>
                    {serverStatus.url && (
                      <a
                        href={serverStatus.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 underline font-bold"
                      >
                        <span>GitHub 커밋 내역 확인</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              )}

              <button
                type="button"
                disabled={serverPublishing}
                onClick={() => void handleServerPublish()}
                className="w-full py-3.5 px-5 rounded-full text-sm font-extrabold flex items-center justify-center gap-2 transition-transform enabled:active:scale-[0.98] disabled:opacity-50 cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--accent-on)',
                  boxShadow: 'var(--shadow-glow)',
                }}
              >
                <CloudUpload className="w-4 h-4" />
                <span>
                  {serverPublishing
                    ? 'Cloudflare 서버에서 GitHub에 저장 중...'
                    : `토큰 입력 없이 바로 저장 & 배포 (${songs.length}곡)`}
                </span>
              </button>
            </>
          ) : (
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Cloudflare Pages → <strong>Settings → Variables and Secrets</strong>에{' '}
              <code>GITHUB_TOKEN</code> (Fine-grained PAT, <code>Contents: Read and write</code>) 시크릿을 추가하면
              브라우저에 토큰을 입력하지 않고도 여기서 1클릭 저장이 가능해집니다!
            </p>
          )}
        </section>
      )}

      {/* Free Hosting Summary Banner */}
      <section
        className="rounded-2xl border p-5 space-y-2.5"
        style={{
          backgroundColor: 'var(--bg-panel)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="flex items-center gap-2 text-sm font-bold" style={{ color: 'var(--accent)' }}>
          <ShieldCheck className="w-4 h-4" />
          <span>서버 비용 0원 · Cloudflare Pages 서버 .env & GitHub 자동 반영</span>
        </div>
        <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          <strong>Cloudflare Pages</strong>에 <code>suldam/singbook</code> 저장소를 연결하고{' '}
          <code>ADMIN_PASSWORD</code>, <code>GITHUB_TOKEN</code> 시크릿을 설정하면 비밀번호와 토큰이
          브라우저에 전혀 노출되지 않는 안전한 개인 노래책 서버가 월 0원으로 완성됩니다.
        </p>
      </section>

      {/* Manual Browser PAT GitHub API Form (Always available as fallback) */}
      <section
        className="rounded-2xl border p-5 space-y-4"
        style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center gap-2 font-bold text-base" style={{ color: 'var(--text-primary)' }}>
          <KeyRound className="w-4 h-4" style={{ color: 'var(--accent)' }} />
          <span>
            {authState.mode === 'cloudflare'
              ? '직접 GitHub 토큰으로 저장하기 (수동 방식)'
              : 'GitHub 저장소 직접 연동 저장'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="block space-y-1">
            <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              GitHub 아이디 (Owner)
            </span>
            <input
              type="text"
              value={config.owner}
              onChange={(e) => setConfig({ ...config, owner: e.target.value })}
              placeholder="suldam"
              className="w-full px-3.5 py-2 rounded-xl text-sm border"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              저장소 이름 (Repo)
            </span>
            <input
              type="text"
              value={config.repo}
              onChange={(e) => setConfig({ ...config, repo: e.target.value })}
              placeholder="singbook"
              className="w-full px-3.5 py-2 rounded-xl text-sm border"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              브랜치
            </span>
            <input
              type="text"
              value={config.branch}
              onChange={(e) => setConfig({ ...config, branch: e.target.value })}
              placeholder="main"
              className="w-full px-3.5 py-2 rounded-xl text-sm border"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            />
          </label>
        </div>

        <label className="block space-y-1">
          <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
            Fine-grained Personal Access Token (이 저장소 Contents: Read and write 권한만 부여)
          </span>
          <input
            type="password"
            value={config.token}
            onChange={(e) => setConfig({ ...config, token: e.target.value })}
            placeholder="github_pat_..."
            autoComplete="off"
            className="w-full px-3.5 py-2.5 rounded-xl text-sm font-mono border"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          />
        </label>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-xs cursor-pointer" style={{ color: 'var(--text-secondary)' }}>
            <input
              type="checkbox"
              checked={config.rememberToken}
              onChange={(e) => setConfig({ ...config, rememberToken: e.target.checked })}
              className="accent-[var(--accent)] w-4 h-4"
            />
            <span>내 개인 PC 브라우저에 토큰 기억하기 (체크 해제 시 탭 닫으면 자동 삭제)</span>
          </label>

          <button
            type="button"
            disabled={testing}
            onClick={() => void handleTest()}
            className="px-4 py-2 rounded-full text-xs font-semibold border cursor-pointer disabled:opacity-50"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            {testing ? '확인 중...' : '연결 테스트'}
          </button>
        </div>

        <label className="block space-y-1 pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
          <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
            업데이트 기록 메모 (커밋 메시지)
          </span>
          <input
            type="text"
            value={commitMsg}
            onChange={(e) => setCommitMsg(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl text-sm border"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          />
        </label>

        {statusMessage && (
          <div
            className={`p-3.5 rounded-xl text-xs font-medium border flex items-start gap-2 ${
              statusMessage.ok
                ? 'bg-emerald-500/12 text-emerald-300 border-emerald-400/30'
                : 'bg-rose-500/12 text-rose-300 border-rose-400/30'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div>{statusMessage.text}</div>
              {statusMessage.url && (
                <a
                  href={statusMessage.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 underline font-bold"
                >
                  <span>GitHub 커밋 내역 확인</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        )}

        <button
          type="button"
          disabled={publishing}
          onClick={() => void handlePublish()}
          className="w-full py-3 px-5 rounded-full text-sm font-bold flex items-center justify-center gap-2 transition-transform enabled:active:scale-[0.98] disabled:opacity-50 cursor-pointer"
          style={{
            backgroundColor:
              authState.mode === 'cloudflare' && authState.canPublish
                ? 'var(--chip-bg)'
                : 'var(--accent)',
            color:
              authState.mode === 'cloudflare' && authState.canPublish
                ? 'var(--text-primary)'
                : 'var(--accent-on)',
            boxShadow:
              authState.mode === 'cloudflare' && authState.canPublish
                ? undefined
                : 'var(--shadow-glow)',
          }}
        >
          <CloudUpload className="w-4 h-4" />
          <span>{publishing ? 'GitHub에 반영하는 중...' : `GitHub에 바로 저장 & 배포 (${songs.length}곡)`}</span>
        </button>
      </section>

      {/* Mini PAT Setup Guide */}
      <section
        className="rounded-2xl border p-5 space-y-2.5 text-xs leading-relaxed"
        style={{
          backgroundColor: 'var(--bg-panel)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-secondary)',
        }}
      >
        <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
          1분 만에 안전한 GitHub 토큰 발급하는 법
        </h3>
        <ol className="list-decimal list-inside space-y-1.5">
          <li>
            GitHub 로그인 → 우측 상단 프로필 → <strong>Settings → Developer settings → Personal access tokens → Fine-grained tokens</strong> 이동
          </li>
          <li>
            <strong>Generate new token</strong> 클릭 → Repository access에서 <strong>Only select repositories</strong> 선택 후 <code>singbook</code> 저장소 1개만 지정
          </li>
          <li>
            Permissions → Repository permissions에서 <strong>Contents</strong> 항목만 <strong>Read and write</strong>로 변경 후 발급
          </li>
          <li>
            발급받은 <code>github_pat_...</code> 문자열을 Cloudflare Pages 시크릿(<code>GITHUB_TOKEN</code>) 또는 위 입력창에 등록하면 끝!
          </li>
        </ol>
      </section>
    </div>
  );
}
