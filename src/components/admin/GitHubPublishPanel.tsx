import { useEffect, useState } from 'react';
import { CheckCircle2, CloudUpload, ExternalLink, KeyRound, ShieldCheck } from 'lucide-react';
import type { GitHubConfig, Song, VtuberProfile } from '../../types/songbook';
import { commitJsonToGitHub, testGitHubConnection } from '../../utils/githubApi';

interface GitHubPublishPanelProps {
  profile: VtuberProfile;
  songs: Song[];
  onPublished: () => void;
  onNotify: (msg: string) => void;
}

const META_STORAGE_KEY = 'vtuber_songbook_gh_meta_v1';
const TOKEN_LOCAL_KEY = 'vtuber_songbook_gh_pat_local_v1';
const TOKEN_SESSION_KEY = 'vtuber_songbook_gh_pat_session_v1';

export function GitHubPublishPanel({
  profile,
  songs,
  onPublished,
  onNotify,
}: GitHubPublishPanelProps) {
  const [config, setConfig] = useState<GitHubConfig>(() => {
    let owner = '';
    let repo = '';
    let branch = 'main';
    try {
      const savedMeta = JSON.parse(localStorage.getItem(META_STORAGE_KEY) ?? '{}');
      owner = savedMeta.owner ?? '';
      repo = savedMeta.repo ?? '';
      branch = savedMeta.branch ?? 'main';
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
  const [statusMessage, setStatusMessage] = useState<{ ok: boolean; text: string; url?: string } | null>(
    null,
  );
  const [commitMsg, setCommitMsg] = useState(
    `노래책 업데이트 (${songs.length}곡)`,
  );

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
      {/* Free Hosting Summary Banner */}
      <section
        className="rounded-2xl border p-5 space-y-2.5"
        style={{
          backgroundColor: 'rgba(var(--accent-rgb), 0.08)',
          borderColor: 'rgba(var(--accent-rgb), 0.25)',
        }}
      >
        <div className="flex items-center gap-2 text-sm font-bold" style={{ color: 'var(--accent)' }}>
          <ShieldCheck className="w-4 h-4" />
          <span>서버 비용 0원 · 원클릭 자동 반영 구조</span>
        </div>
        <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          <strong>Cloudflare Pages</strong>(무제한 트래픽 · 상업 방송 허용 · 무료) 또는{' '}
          <strong>GitHub Pages</strong>에 이 저장소를 한 번만 연결해 두면, 아래 버튼 한 번으로{' '}
          <code>public/data/songs.json</code>과 <code>profile.json</code>이 자동 커밋되어 시청자 페이지가 갱신됩니다.
          입력한 토큰은 소스코드에 절대 저장되지 않고 <strong>지금 사용 중인 본인 브라우저</strong>에서만 사용됩니다.
        </p>
      </section>

      {/* GitHub API Connection Form */}
      <section
        className="rounded-2xl border p-5 space-y-4"
        style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center gap-2 font-bold text-base" style={{ color: 'var(--text-primary)' }}>
          <KeyRound className="w-4 h-4" style={{ color: 'var(--accent)' }} />
          <span>GitHub 저장소 연동 설정</span>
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
              placeholder="예: luna-vtuber"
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
              placeholder="예: vtuber-songbook"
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
            onClick={handleTest}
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
          onClick={handlePublish}
          className="w-full py-3 px-5 rounded-full text-sm font-bold flex items-center justify-center gap-2 transition-transform active:scale-[0.99] disabled:opacity-50 cursor-pointer"
          style={{
            backgroundColor: 'var(--accent)',
            color: 'var(--accent-on)',
            boxShadow: 'var(--shadow-glow)',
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
            <strong>Generate new token</strong> 클릭 → Repository access에서 <strong>Only select repositories</strong> 선택 후 노래책 저장소 1개만 지정
          </li>
          <li>
            Permissions → Repository permissions에서 <strong>Contents</strong> 항목만 <strong>Read and write</strong>로 변경 후 발급
          </li>
          <li>생성된 <code>github_pat_...</code> 문자열을 위 입력창에 붙여넣고 <strong>연결 테스트</strong> 클릭!</li>
        </ol>
      </section>
    </div>
  );
}
