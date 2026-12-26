import type { Song, VtuberProfile } from '../types/songbook';

export type AdminAuthMode = 'cloudflare' | 'local' | 'static-pat';

export interface AdminAuthState {
  mode: AdminAuthMode;
  configured: boolean;
  authenticated: boolean;
  canPublish: boolean;
  repo: string;
  branch: string;
}

const DEFAULT_REPO = 'suldam/singbook';
const DEFAULT_BRANCH = 'main';
const STATIC_PAT_VERIFIED_KEY = 'vtuber_songbook_static_pat_ok_v2';
const TOKEN_SESSION_KEY = 'vtuber_songbook_gh_pat_session_v1';
const META_STORAGE_KEY = 'vtuber_songbook_gh_meta_v1';

export function isLocalDevHost(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
}

export async function probeAdminAuth(): Promise<AdminAuthState> {
  try {
    const res = await fetch('/api/auth', {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
    });

    const contentType = res.headers.get('content-type') ?? '';
    if (res.ok && contentType.includes('application/json')) {
      const data = (await res.json()) as Partial<AdminAuthState>;
      if (data.mode === 'cloudflare') {
        return {
          mode: 'cloudflare',
          configured: Boolean(data.configured),
          authenticated: Boolean(data.authenticated),
          canPublish: Boolean(data.canPublish),
          repo: data.repo || DEFAULT_REPO,
          branch: data.branch || DEFAULT_BRANCH,
        };
      }
    }
  } catch {
    // No Cloudflare Pages Functions backend detected — fall back cleanly
  }

  if (isLocalDevHost()) {
    return {
      mode: 'local',
      configured: true,
      authenticated: true,
      canPublish: false,
      repo: DEFAULT_REPO,
      branch: DEFAULT_BRANCH,
    };
  }

  const alreadyUnlocked =
    sessionStorage.getItem(STATIC_PAT_VERIFIED_KEY) === '1' &&
    Boolean(sessionStorage.getItem(TOKEN_SESSION_KEY));

  return {
    mode: 'static-pat',
    configured: true,
    authenticated: alreadyUnlocked,
    canPublish: false,
    repo: DEFAULT_REPO,
    branch: DEFAULT_BRANCH,
  };
}

export async function loginWithCloudflarePassword(
  password: string,
): Promise<{ ok: boolean; error?: string; state?: AdminAuthState }> {
  try {
    const res = await fetch('/api/auth', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      error?: string;
      canPublish?: boolean;
      repo?: string;
      branch?: string;
    };

    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || '비밀번호 인증에 실패했어요.' };
    }

    return {
      ok: true,
      state: {
        mode: 'cloudflare',
        configured: true,
        authenticated: true,
        canPublish: Boolean(data.canPublish),
        repo: data.repo || DEFAULT_REPO,
        branch: data.branch || DEFAULT_BRANCH,
      },
    };
  } catch {
    return { ok: false, error: '인증 서버와 통신하지 못했어요. 잠시 후 다시 시도해 주세요.' };
  }
}

export async function logoutAdminSession(mode: AdminAuthMode): Promise<void> {
  if (mode === 'cloudflare') {
    try {
      await fetch('/api/auth', {
        method: 'DELETE',
        credentials: 'same-origin',
      });
    } catch {
      // Ignore network errors on logout
    }
  }
  sessionStorage.removeItem(STATIC_PAT_VERIFIED_KEY);
  sessionStorage.removeItem(TOKEN_SESSION_KEY);
}

/**
 * Fallback unlock for pure static hosting (e.g. GitHub Pages):
 * Verifies the user's Fine-grained PAT actually has push access to the target repo.
 */
export async function verifyStaticGitHubPat(
  token: string,
  fullRepo: string = DEFAULT_REPO,
): Promise<{ ok: boolean; error?: string }> {
  const cleanToken = token.trim();
  const [owner, repo] = fullRepo.trim().split('/');
  if (!cleanToken) {
    return { ok: false, error: 'GitHub Fine-grained PAT를 입력해 주세요.' };
  }
  if (!owner || !repo) {
    return { ok: false, error: '저장소 형식은 아이디/저장소명 (예: suldam/singbook)이어야 해요.' };
  }

  try {
    const res = await fetch(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
      {
        headers: {
          Authorization: `Bearer ${cleanToken}`,
          Accept: 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2022-11-28',
        },
        cache: 'no-store',
      },
    );

    if (res.status === 401) {
      return { ok: false, error: '유효하지 않거나 만료된 GitHub 토큰이에요.' };
    }
    if (res.status === 404) {
      return { ok: false, error: `${owner}/${repo} 저장소에 접근할 수 없는 토큰이에요.` };
    }
    if (!res.ok) {
      return { ok: false, error: `GitHub 확인 오류 (HTTP ${res.status})` };
    }

    const repoData = (await res.json()) as { permissions?: { push?: boolean; admin?: boolean } };
    if (!repoData.permissions?.push && !repoData.permissions?.admin) {
      return {
        ok: false,
        error: `${owner}/${repo} 쓰기(Contents: Read and write) 권한이 없는 토큰이에요.`,
      };
    }

    sessionStorage.setItem(STATIC_PAT_VERIFIED_KEY, '1');
    sessionStorage.setItem(TOKEN_SESSION_KEY, cleanToken);
    localStorage.setItem(
      META_STORAGE_KEY,
      JSON.stringify({ owner, repo, branch: DEFAULT_BRANCH }),
    );
    return { ok: true };
  } catch {
    return { ok: false, error: 'GitHub 서버 연결에 실패했어요. 네트워크를 확인해 주세요.' };
  }
}

export async function publishViaCloudflareServer(
  profile: VtuberProfile,
  songs: Song[],
  message: string,
): Promise<{ ok: boolean; commitUrl?: string; error?: string; unauthorized?: boolean }> {
  try {
    const res = await fetch('/api/publish', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profile, songs, message }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      commitUrl?: string;
      error?: string;
    };

    if (res.status === 401) {
      return {
        ok: false,
        unauthorized: true,
        error: data.error || '인증이 만료되었어요. 다시 로그인해 주세요.',
      };
    }

    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || `서버 저장 실패 (HTTP ${res.status})` };
    }

    return { ok: true, commitUrl: data.commitUrl };
  } catch {
    return { ok: false, error: 'Cloudflare 서버와 통신하지 못했어요.' };
  }
}
