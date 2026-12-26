import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock, Unlock } from 'lucide-react';
import { hashAdminPassword } from '../../utils/hash';
import { PorongiSticker } from '../common/PorongiSticker';

interface AdminLockScreenProps {
  vtuberName: string;
  expectedHash: string;
  onUnlock: () => void;
  onGoViewer: () => void;
}

export function AdminLockScreen({
  vtuberName,
  expectedHash,
  onUnlock,
  onGoViewer,
}: AdminLockScreenProps) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [checking, setChecking] = useState(false);
  const [failed, setFailed] = useState(false);
  const [failCount, setFailCount] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password || checking) return;

    setChecking(true);
    try {
      const digest = await hashAdminPassword(password);
      if (digest.toLowerCase() === expectedHash.trim().toLowerCase()) {
        setFailed(false);
        onUnlock();
      } else {
        setFailed(true);
        setFailCount((c) => c + 1);
        setPassword('');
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
        className="w-full max-w-sm rounded-2xl p-7 text-center space-y-5 animate-modal-in"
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
          <PorongiSticker mood={failed ? 'bonk' : 'idle'} className="w-16 h-16" />
        </div>

        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold" style={{ color: 'var(--accent)' }}>
            <Lock className="w-3.5 h-3.5" />
            <span>관리자 전용</span>
          </div>
          <h1 className="font-display text-xl font-extrabold tracking-[-0.02em]">
            {vtuberName} 노래 관리
          </h1>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
            노래책 편집 화면에 들어가려면 관리자 비밀번호를 입력해 주세요.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 text-left">
          <div className="relative">
            <input
              ref={inputRef}
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (failed) setFailed(false);
              }}
              placeholder="관리자 비밀번호 입력"
              autoComplete="current-password"
              className="w-full pl-4 pr-10 py-3 rounded-xl text-sm border transition-colors"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: failed ? 'rgba(244, 63, 94, 0.7)' : 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? '비밀번호 숨기기' : '비밀번호 보기'}
              className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer"
              style={{ color: 'var(--text-muted)' }}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          {failed && (
            <p className="text-xs font-semibold text-rose-400 text-center">
              비밀번호가 일치하지 않아요! 다시 입력해 주세요.
            </p>
          )}

          <button
            type="submit"
            disabled={!password || checking}
            className="w-full py-3 px-4 rounded-full text-sm font-bold flex items-center justify-center gap-2 transition-transform enabled:active:scale-[0.96] disabled:opacity-45 cursor-pointer"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-on)',
              boxShadow: 'var(--shadow-glow)',
            }}
          >
            <Unlock className="w-4 h-4" />
            <span>{checking ? '확인 중...' : '잠금 해제'}</span>
          </button>
        </form>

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
