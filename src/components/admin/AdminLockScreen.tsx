import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Cloud,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
  Unlock,
} from 'lucide-react';
import {
  loginWithCloudflarePassword,
  verifyStaticGitHubPat,
  type AdminAuthState,
} from '../../utils/adminAuth';
import { PorongiSticker } from '../common/PorongiSticker';

interface AdminLockScreenProps {
  vtuberName: string;
  authState: AdminAuthState;
  onUnlock: (nextState: AdminAuthState) => void;
  onGoViewer: () => void;
}

export function AdminLockScreen({
  vtuberName,
  authState,
  onUnlock,
  onGoViewer,
}: AdminLockScreenProps) {
  const [secretInput, setSecretInput] = useState('');
  const [repoInput, setRepoInput] = useState(authState.repo || 'suldam/singbook');
  const [showSecret, setShowSecret] = useState(false);
  const [checking, setChecking] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [failCount, setFailCount] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const isCloudflare = authState.mode === 'cloudflare';
  const isUnconfiguredCloudflare = isCloudflare && !authState.configured;

  useEffect(() => {
    inputRef.current?.focus();
  }, [isUnconfiguredCloudflare]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!secretInput.trim() || checking || isUnconfiguredCloudflare) return;

    setChecking(true);
    setErrorMsg(null);
    try {
      if (isCloudflare) {
        const res = await loginWithCloudflarePassword(secretInput);
        if (res.ok && res.state) {
          onUnlock(res.state);
          return;
        }
        setErrorMsg(res.error ?? '비밀번호가 일치하지 않아요!');
        setFailCount((c) => c + 1);
        setSecretInput('');
        inputRef.current?.focus();
      } else {
        const res = await verifyStaticGitHubPat(secretInput, repoInput);
        if (res.ok) {
          onUnlock({
            ...authState,
            authenticated: true,
            repo: repoInput.trim() || authState.repo,
          });
          return;
        }
        setErrorMsg(res.error ?? 'GitHub 토큰 확인에 실패했어요.');
        setFailCount((c) => c + 1);
        inputRef.current?.focus();
      }
    } finally {
      setChecking(false);
    }
  };

  return (
    <div
      className="min-h-screen w-full flex flex-col items-center justify-center p-4"
      style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
    >
      <div
        className="w-full max-w-md rounded-2xl p-7 text-center space-y-5 animate-modal-in"
        style={{
          backgroundColor: 'var(--bg-panel)',
          boxShadow: 'var(--shadow-soft)',
        }}
      >
        <div
          key={failCount}
          className={`w-20 h-20 mx-auto rounded-full overflow-hidden flex items-center justify-center ${
            failCount > 0 ? 'animate-porongi-squish' : ''
          }`}
          style={{
            background: 'radial-gradient(circle at 35% 30%, #fff8fc, #ead9f6)',
            boxShadow: 'inset 0 0 0 1px var(--img-ring)',
          }}
        >
          <PorongiSticker mood={errorMsg ? 'bonk' : 'idle'} className="w-16 h-16" />
        </div>

        <div className="space-y-1.5">
          <div
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold"
            style={{
              backgroundColor: 'rgba(var(--accent-rgb), 0.14)',
              color: 'var(--accent)',
            }}
          >
            {isCloudflare ? <Cloud className="w-3.5 h-3.5" /> : <KeyRound className="w-3.5 h-3.5" />}
            <span>
              {isCloudflare ? 'Cloudflare 서버 .env 보안 인증' : 'GitHub 토큰 본인 인증'}
            </span>
          </div>

          <h1 className="font-display text-xl font-extrabold tracking-[-0.02em]">
            {vtuberName} 노래 관리
          </h1>

          {isUnconfiguredCloudflare ? (
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Cloudflare Pages Functions가 연결됐어요! 이제 서버 환경변수만 등록하면 안전하게 잠금 화면이 활성화됩니다.
            </p>
          ) : isCloudflare ? (
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              Cloudflare 서버 환경변수(<code>ADMIN_PASSWORD</code>)로 검증합니다. 비밀번호는 공개 파일에 전혀 노출되지 않아요.
            </p>
          ) : (
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              정적 호스팅(GitHub Pages)에서는 보안을 위해 공개 해시 대신{' '}
              <strong>저장소 쓰기 권한이 있는 GitHub PAT</strong>로 본인 확인을 진행합니다.
            </p>
          )}
        </div>

        {isUnconfiguredCloudflare ? (
          <div
            className="text-left rounded-xl p-4 space-y-2.5 text-xs border"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            <div className="font-bold flex items-center gap-1.5" style={{ color: 'var(--text-primary)' }}>
              <ShieldCheck className="w-4 h-4" style={{ color: 'var(--accent)' }} />
              <span>Cloudflare Pages 환경변수 설정 (1분)</span>
            </div>
            <ol className="list-decimal list-inside space-y-1.5 leading-relaxed">
              <li>
                Cloudflare Pages 프로젝트 → <strong>Settings → Variables and Secrets</strong> 이동
              </li>
              <li>
                <strong>Type: Secret (암호화)</strong>로 <code>ADMIN_PASSWORD</code> 추가 (원하는 관리자 비밀번호)
              </li>
              <li>
                (선택) 1클릭 배포용 <code>GITHUB_TOKEN</code> 시크릿도 함께 등록
              </li>
              <li>
                <strong>Deployments → Retry deployment</strong> 후 이 페이지를 새로고침하면 바로 로그인할 수 있어요!
              </li>
            </ol>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3 text-left">
            {!isCloudflare && (
              <label className="block space-y-1">
                <span className="text-[11px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  확인할 GitHub 저장소 (아이디/저장소)
                </span>
                <input
                  type="text"
                  value={repoInput}
                  onChange={(e) => setRepoInput(e.target.value)}
                  placeholder="suldam/singbook"
                  className="w-full px-3.5 py-2.5 rounded-xl text-xs font-mono border"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
              </label>
            )}

            <div className="relative">
              <input
                ref={inputRef}
                type={showSecret ? 'text' : 'password'}
                value={secretInput}
                onChange={(e) => {
                  setSecretInput(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder={
                  isCloudflare ? '관리자 비밀번호 입력' : 'GitHub Fine-grained PAT (github_pat_...)'
                }
                autoComplete={isCloudflare ? 'current-password' : 'off'}
                className={`w-full pl-4 pr-10 py-3 rounded-xl text-sm border transition-colors ${
                  !isCloudflare ? 'font-mono text-xs' : ''
                }`}
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: errorMsg ? 'rgba(244, 63, 94, 0.7)' : 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              />
              <button
                type="button"
                onClick={() => setShowSecret((prev) => !prev)}
                aria-label={showSecret ? '입력 숨기기' : '입력 보기'}
                className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
              >
                {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {errorMsg && (
              <p className="text-xs font-semibold text-rose-400 text-center leading-relaxed">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={!secretInput.trim() || checking}
              className="w-full py-3 px-4 rounded-full text-sm font-bold flex items-center justify-center gap-2 transition-transform enabled:active:scale-[0.96] disabled:opacity-45 cursor-pointer"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-on)',
                boxShadow: 'var(--shadow-glow)',
              }}
            >
              {isCloudflare ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
              <span>
                {checking
                  ? '서버에서 확인 중...'
                  : isCloudflare
                    ? '관리자 로그인'
                    : 'GitHub 권한 확인 & 입장'}
              </span>
            </button>
          </form>
        )}

        <button
          type="button"
          onClick={onGoViewer}
          className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer hover:underline"
          style={{ color: 'var(--text-muted)' }}
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>시청자 노래책으로 돌아가기</span>
        </button>
      </div>
    </div>
  );
}
