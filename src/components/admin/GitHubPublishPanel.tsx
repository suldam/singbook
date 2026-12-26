import { useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  CloudUpload,
  Download,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';
import type { Song, VtuberProfile } from '../../types/songbook';
import {
  publishViaCloudflareServer,
  type AdminAuthState,
} from '../../utils/adminAuth';
import { downloadTextFile } from '../../utils/csv';

interface GitHubPublishPanelProps {
  profile: VtuberProfile;
  songs: Song[];
  authState: AdminAuthState;
  onPublished: () => void;
  onSessionExpired: () => void;
  onNotify: (msg: string) => void;
}

export function GitHubPublishPanel({
  profile,
  songs,
  authState,
  onPublished,
  onSessionExpired,
  onNotify,
}: GitHubPublishPanelProps) {
  const [serverPublishing, setServerPublishing] = useState(false);
  const [serverStatus, setServerStatus] = useState<{
    ok: boolean;
    text: string;
    url?: string;
  } | null>(null);
  const [commitMsg, setCommitMsg] = useState(`노래책 업데이트 (${songs.length}곡)`);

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

  return (
    <div className="space-y-5">
      {/* Cloudflare Server-Side 1-Click Publish */}
      <section
        className="rounded-2xl border p-5 space-y-4"
        style={{
          backgroundColor: 'var(--bg-panel)',
          borderColor:
            authState.mode === 'cloudflare'
              ? 'rgba(var(--accent-rgb), 0.35)'
              : 'var(--border-subtle)',
        }}
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 text-base font-extrabold" style={{ color: 'var(--accent)' }}>
            <Cloud className="w-5 h-5" />
            <span>Cloudflare 서버 .env 원클릭 저장 & 배포</span>
          </div>
          <span
            className="text-[11px] font-bold px-2.5 py-1 rounded-full"
            style={{ backgroundColor: 'var(--chip-bg)', color: 'var(--text-secondary)' }}
          >
            대상: {authState.repo} ({authState.branch})
          </span>
        </div>

        {authState.mode === 'cloudflare' && authState.canPublish ? (
          <>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Cloudflare 서버에 암호화 저장된 <code>GITHUB_TOKEN</code>으로 안전하게 커밋합니다.
              토큰 입력 없이 아래 버튼 한 번으로 바로 시청자 노래책에 반영돼요!
            </p>

            <label className="block space-y-1">
              <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                업데이트 기록 메모 (커밋 메시지)
              </span>
              <input
                type="text"
                value={commitMsg}
                onChange={(e) => setCommitMsg(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm border"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              />
            </label>

            {serverStatus && (
              <div
                className={`p-3.5 rounded-xl text-xs font-medium border flex items-start gap-2 ${
                  serverStatus.ok
                    ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                    : 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/30'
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
                  : `바로 저장 & 배포 (${songs.length}곡)`}
              </span>
            </button>
          </>
        ) : authState.mode === 'cloudflare' ? (
          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Cloudflare Pages → <strong>Settings → Variables and Secrets</strong>에{' '}
            <code>GITHUB_TOKEN</code> 시크릿을 등록하고 재배포하면 여기서 바로 1클릭 저장 & 배포 버튼이 활성화됩니다.
          </p>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              <ShieldCheck className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
              <span>
                현재는 로컬 개발 환경입니다. 실제 원클릭 저장 & 배포는 라이브 Cloudflare Pages 주소(
                <a
                  href="https://singbook.pages.dev/#/admin"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline font-bold"
                  style={{ color: 'var(--accent)' }}
                >
                  singbook.pages.dev/#/admin
                </a>
                )에서 토큰 입력 없이 바로 사용할 수 있어요!
              </span>
            </div>
          </div>
        )}
      </section>

      {/* Clean JSON Backup Card */}
      <section
        className="rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-3"
        style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-subtle)' }}
      >
        <div>
          <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
            데이터 JSON 백업 다운로드
          </h3>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
            현재 편집 중인 노래 목록({songs.length}곡)과 프로필 설정을 파일로 백업할 수 있어요.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              downloadTextFile('songs.json', `${JSON.stringify(songs, null, 2)}\n`, 'application/json');
              onNotify('songs.json 백업 저장 완료!');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold cursor-pointer hover:bg-[var(--chip-hover)]"
            style={{ backgroundColor: 'var(--chip-bg)', color: 'var(--text-primary)' }}
          >
            <Download className="w-3.5 h-3.5" />
            <span>songs.json</span>
          </button>
          <button
            type="button"
            onClick={() => {
              downloadTextFile('profile.json', `${JSON.stringify(profile, null, 2)}\n`, 'application/json');
              onNotify('profile.json 백업 저장 완료!');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold cursor-pointer hover:bg-[var(--chip-hover)]"
            style={{ backgroundColor: 'var(--chip-bg)', color: 'var(--text-primary)' }}
          >
            <Download className="w-3.5 h-3.5" />
            <span>profile.json</span>
          </button>
        </div>
      </section>
    </div>
  );
}
