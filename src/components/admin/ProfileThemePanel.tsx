import { useState } from 'react';
import { Check, KeyRound, Palette, Plus, Trash2 } from 'lucide-react';
import type { VtuberProfile } from '../../types/songbook';
import { hashAdminPassword } from '../../utils/hash';

interface ProfileThemePanelProps {
  profile: VtuberProfile;
  onChange: (next: VtuberProfile) => void;
}

const COLOR_PRESETS = [
  { label: '포롱이 벚꽃', accent: '#F49AC1', secondary: '#C9B6FF' },
  { label: '로즈 핑크', accent: '#FF5D9E', secondary: '#C084FC' },
  { label: '스타 라벤더', accent: '#A855F7', secondary: '#F472B6' },
  { label: '스카이 블루', accent: '#38BDF8', secondary: '#818CF8' },
  { label: '민트 소다', accent: '#34D399', secondary: '#60A5FA' },
  { label: '피치 코랄', accent: '#FB7185', secondary: '#FBBF24' },
];

export function ProfileThemePanel({ profile, onChange }: ProfileThemePanelProps) {
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [passStatus, setPassStatus] = useState<{ ok: boolean; msg: string } | null>(null);

  const updateField = <K extends keyof VtuberProfile>(key: K, value: VtuberProfile[K]) => {
    onChange({ ...profile, [key]: value });
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPass.length < 4) {
      setPassStatus({ ok: false, msg: '비밀번호는 4자 이상으로 입력해 주세요.' });
      return;
    }
    if (newPass !== confirmPass) {
      setPassStatus({ ok: false, msg: '비밀번호 확인이 일치하지 않습니다.' });
      return;
    }
    const hash = await hashAdminPassword(newPass);
    updateField('adminPassHash', hash);
    setNewPass('');
    setConfirmPass('');
    setPassStatus({
      ok: true,
      msg: '새 비밀번호 해시가 적용되었어요! (상단 저장 또는 GitHub 배포를 누르면 영구 반영됩니다)',
    });
  };

  return (
    <div className="space-y-6">
      {/* Identity & Images */}
      <section
        className="rounded-2xl border p-5 space-y-4"
        style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-subtle)' }}
      >
        <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
          버튜버 프로필 기본 정보
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <label className="block space-y-1">
            <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              버튜버 이름
            </span>
            <input
              type="text"
              value={profile.name}
              onChange={(e) => updateField('name', e.target.value)}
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
              핸들 / 아이디
            </span>
            <input
              type="text"
              value={profile.handle}
              onChange={(e) => updateField('handle', e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl text-sm border"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            />
          </label>

          <label className="block space-y-1 sm:col-span-2">
            <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              한줄 인사말 (Hero 배너 표시)
            </span>
            <input
              type="text"
              value={profile.tagline}
              onChange={(e) => updateField('tagline', e.target.value)}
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
              프로필 이미지 URL (예: ./images/avatar.jpg)
            </span>
            <input
              type="text"
              value={profile.avatarUrl}
              onChange={(e) => updateField('avatarUrl', e.target.value)}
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
              배너 배경 이미지 URL (예: ./images/banner.jpg)
            </span>
            <input
              type="text"
              value={profile.bannerUrl ?? ''}
              onChange={(e) => updateField('bannerUrl', e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl text-sm border"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            />
          </label>

          <label className="block space-y-1 sm:col-span-2">
            <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              복사 완료 토스트 멘트 (변수: {'{title}'}, {'{artist}'})
            </span>
            <input
              type="text"
              value={profile.copyToastTemplate}
              onChange={(e) => updateField('copyToastTemplate', e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl text-sm border"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            />
          </label>
        </div>
      </section>

      {/* Personal Color Theme */}
      <section
        className="rounded-2xl border p-5 space-y-4"
        style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center gap-2">
          <Palette className="w-4 h-4" style={{ color: 'var(--accent)' }} />
          <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
            퍼스널 컬러 & 테마 설정 (실시간 반영)
          </h2>
        </div>

        <div className="flex flex-wrap gap-2">
          {COLOR_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() =>
                updateField('theme', {
                  ...profile.theme,
                  accentColor: preset.accent,
                  secondaryColor: preset.secondary,
                })
              }
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor:
                  profile.theme.accentColor.toLowerCase() === preset.accent.toLowerCase()
                    ? preset.accent
                    : 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              <span
                className="w-3.5 h-3.5 rounded-full"
                style={{ background: `linear-gradient(135deg, ${preset.accent}, ${preset.secondary})` }}
              />
              <span>{preset.label}</span>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <label className="block space-y-1">
            <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              메인 퍼스널 컬러
            </span>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={profile.theme.accentColor}
                onChange={(e) =>
                  updateField('theme', { ...profile.theme, accentColor: e.target.value })
                }
                className="w-10 h-10 rounded-lg border-0 bg-transparent cursor-pointer"
              />
              <input
                type="text"
                value={profile.theme.accentColor}
                onChange={(e) =>
                  updateField('theme', { ...profile.theme, accentColor: e.target.value })
                }
                className="flex-1 px-3 py-2 rounded-xl text-xs font-mono border"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              서브 포인트 컬러
            </span>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={profile.theme.secondaryColor}
                onChange={(e) =>
                  updateField('theme', { ...profile.theme, secondaryColor: e.target.value })
                }
                className="w-10 h-10 rounded-lg border-0 bg-transparent cursor-pointer"
              />
              <input
                type="text"
                value={profile.theme.secondaryColor}
                onChange={(e) =>
                  updateField('theme', { ...profile.theme, secondaryColor: e.target.value })
                }
                className="flex-1 px-3 py-2 rounded-xl text-xs font-mono border"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              기본 테마 모드
            </span>
            <select
              value={profile.theme.defaultMode}
              onChange={(e) =>
                updateField('theme', {
                  ...profile.theme,
                  defaultMode: e.target.value as 'dark' | 'light',
                })
              }
              className="w-full px-3 py-2.5 rounded-xl text-sm border"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              <option value="dark" style={{ backgroundColor: 'var(--bg-panel)' }}>
                미드나잇 다크
              </option>
              <option value="light" style={{ backgroundColor: 'var(--bg-panel)' }}>
                크림 파스텔 라이트
              </option>
            </select>
          </label>
        </div>
      </section>

      {/* Request Formats */}
      <section
        className="rounded-2xl border p-5 space-y-3"
        style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              원클릭 신청 복사 포맷
            </h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              사용 가능한 변수: <code>{'{title}'}</code>, <code>{'{artist}'}</code>, <code>{'{key}'}</code>
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              updateField('requestFormats', [
                ...profile.requestFormats,
                { id: `fmt-${Date.now()}`, label: '새 포맷', template: '!신청 {artist} - {title}' },
              ])
            }
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--chip-bg)', color: 'var(--text-primary)' }}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>포맷 추가</span>
          </button>
        </div>

        <div className="space-y-2">
          {profile.requestFormats.map((fmt, idx) => (
            <div key={fmt.id} className="grid grid-cols-[120px_1fr_auto] gap-2 items-center">
              <input
                type="text"
                value={fmt.label}
                onChange={(e) => {
                  const next = [...profile.requestFormats];
                  next[idx] = { ...fmt, label: e.target.value };
                  updateField('requestFormats', next);
                }}
                className="px-3 py-2 rounded-xl text-xs font-semibold border"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              />
              <input
                type="text"
                value={fmt.template}
                onChange={(e) => {
                  const next = [...profile.requestFormats];
                  next[idx] = { ...fmt, template: e.target.value };
                  updateField('requestFormats', next);
                }}
                className="px-3 py-2 rounded-xl text-xs font-mono border"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              />
              <button
                type="button"
                disabled={profile.requestFormats.length <= 1}
                onClick={() =>
                  updateField(
                    'requestFormats',
                    profile.requestFormats.filter((_, i) => i !== idx),
                  )
                }
                aria-label="포맷 삭제"
                className="w-8 h-8 rounded-full flex items-center justify-center disabled:opacity-30 cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Request Rules */}
      <section
        className="rounded-2xl border p-5 space-y-3"
        style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
            노래 신청 규칙 안내문
          </h2>
          <button
            type="button"
            onClick={() => updateField('rules', [...profile.rules, '새 규칙을 입력해 주세요.'])}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--chip-bg)', color: 'var(--text-primary)' }}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>규칙 추가</span>
          </button>
        </div>

        <div className="space-y-2">
          {profile.rules.map((rule, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <input
                type="text"
                value={rule}
                onChange={(e) => {
                  const next = [...profile.rules];
                  next[idx] = e.target.value;
                  updateField('rules', next);
                }}
                className="flex-1 px-3.5 py-2 rounded-xl text-xs border"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              />
              <button
                type="button"
                onClick={() =>
                  updateField(
                    'rules',
                    profile.rules.filter((_, i) => i !== idx),
                  )
                }
                aria-label="규칙 삭제"
                className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Admin Lock Password Settings */}
      <section
        className="rounded-2xl border p-5 space-y-4"
        style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center gap-2">
          <KeyRound className="w-4 h-4" style={{ color: 'var(--accent)' }} />
          <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
            관리자 잠금 비밀번호 변경 (SHA-256)
          </h2>
        </div>
        <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          비밀번호 원문은 저장되지 않고 암호화된 SHA-256 해시만 <code>profile.json</code>에 기록됩니다.
        </p>

        <form onSubmit={handleUpdatePassword} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="password"
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              placeholder="새 비밀번호 (4자 이상)"
              autoComplete="new-password"
              className="px-3.5 py-2.5 rounded-xl text-sm border"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            />
            <input
              type="password"
              value={confirmPass}
              onChange={(e) => setConfirmPass(e.target.value)}
              placeholder="새 비밀번호 다시 입력"
              autoComplete="new-password"
              className="px-3.5 py-2.5 rounded-xl text-sm border"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          {passStatus && (
            <p className={`text-xs font-semibold ${passStatus.ok ? 'text-emerald-400' : 'text-rose-400'}`}>
              {passStatus.msg}
            </p>
          )}

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold cursor-pointer"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-on)' }}
          >
            <Check className="w-3.5 h-3.5" />
            <span>비밀번호 변경 적용</span>
          </button>
        </form>
      </section>

      {/* Broadcast & Social Links */}
      <section
        className="rounded-2xl border p-5 space-y-3"
        style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
            방송국 · SNS 링크
          </h2>
          <button
            type="button"
            onClick={() =>
              updateField('links', [
                ...profile.links,
                { label: '새 링크', type: 'other', url: 'https://' },
              ])
            }
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--chip-bg)', color: 'var(--text-primary)' }}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>링크 추가</span>
          </button>
        </div>

        <div className="space-y-2">
          {profile.links.map((link, idx) => (
            <div key={idx} className="grid grid-cols-[120px_1fr_auto] gap-2 items-center">
              <input
                type="text"
                value={link.label}
                onChange={(e) => {
                  const next = [...profile.links];
                  next[idx] = { ...link, label: e.target.value };
                  updateField('links', next);
                }}
                className="px-3 py-2 rounded-xl text-xs font-semibold border"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              />
              <input
                type="url"
                value={link.url}
                onChange={(e) => {
                  const next = [...profile.links];
                  next[idx] = { ...link, url: e.target.value };
                  updateField('links', next);
                }}
                className="px-3 py-2 rounded-xl text-xs border"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              />
              <button
                type="button"
                onClick={() =>
                  updateField(
                    'links',
                    profile.links.filter((_, i) => i !== idx),
                  )
                }
                aria-label="링크 삭제"
                className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
