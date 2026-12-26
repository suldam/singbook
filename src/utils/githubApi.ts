import type { GitHubConfig } from '../types/songbook';

/**
 * UTF-8 safe Base64 encoding so Korean, Japanese, and emojis never corrupt
 * when committing via GitHub REST Contents API.
 */
function encodeUtf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function buildHeaders(token: string): HeadersInit {
  return {
    Authorization: `Bearer ${token.trim()}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
}

function describeGitHubError(status: number, fallbackMessage: string): string {
  switch (status) {
    case 401:
      return 'GitHub 토큰 인증에 실패했습니다. 토큰이 만료되었거나 오타가 있는지 확인해 주세요.';
    case 403:
      return '저장소 쓰기 권한이 부족합니다. Fine-grained PAT에 Contents: Read and write 권한이 켜져 있는지 확인해 주세요.';
    case 404:
      return '저장소(owner/repo), 브랜치 이름, 또는 파일 경로를 찾을 수 없습니다.';
    case 409:
      return '다른 기기에서 방금 파일이 수정되어 충돌이 발생했습니다. 페이지를 새로고침 후 다시 저장해 주세요.';
    default:
      return fallbackMessage || `GitHub API 오류 (HTTP ${status})`;
  }
}

export async function testGitHubConnection(config: GitHubConfig): Promise<{ ok: boolean; message: string }> {
  const { owner, repo, branch, token } = config;
  if (!owner.trim() || !repo.trim() || !token.trim()) {
    return { ok: false, message: '소유자(Owner), 저장소(Repo), 토큰을 모두 입력해 주세요.' };
  }

  try {
    const res = await fetch(
      `https://api.github.com/repos/${encodeURIComponent(owner.trim())}/${encodeURIComponent(repo.trim())}/branches/${encodeURIComponent(branch.trim() || 'main')}`,
      { headers: buildHeaders(token) },
    );

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      return { ok: false, message: describeGitHubError(res.status, body.message) };
    }

    return { ok: true, message: `${owner}/${repo} (${branch || 'main'}) 연결 확인 완료!` };
  } catch (err) {
    return {
      ok: false,
      message: `네트워크 오류: ${err instanceof Error ? err.message : '알 수 없는 오류'}`,
    };
  }
}

export async function commitJsonToGitHub(
  config: GitHubConfig,
  repoFilePath: string,
  data: unknown,
  commitMessage: string,
): Promise<{ commitUrl?: string }> {
  const owner = config.owner.trim();
  const repo = config.repo.trim();
  const branch = config.branch.trim() || 'main';
  const token = config.token.trim();

  if (!owner || !repo || !token) {
    throw new Error('GitHub 연동 정보(Owner, Repo, PAT 토큰)를 먼저 입력해 주세요.');
  }

  const cleanPath = repoFilePath.replace(/^\/+/, '');
  const apiUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${cleanPath}`;

  // 1. Fetch current SHA so we can update cleanly
  let currentSha: string | undefined;
  const getRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(branch)}`, {
    headers: buildHeaders(token),
    cache: 'no-store',
  });

  if (getRes.ok) {
    const existing = await getRes.json();
    currentSha = existing.sha;
  } else if (getRes.status !== 404) {
    const body = await getRes.json().catch(() => ({}));
    throw new Error(describeGitHubError(getRes.status, body.message));
  }

  // 2. PUT updated pretty-printed JSON
  const prettyJson = `${JSON.stringify(data, null, 2)}\n`;
  const putRes = await fetch(apiUrl, {
    method: 'PUT',
    headers: {
      ...buildHeaders(token),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      message: commitMessage,
      content: encodeUtf8ToBase64(prettyJson),
      branch,
      ...(currentSha ? { sha: currentSha } : {}),
    }),
  });

  if (!putRes.ok) {
    const body = await putRes.json().catch(() => ({}));
    throw new Error(describeGitHubError(putRes.status, body.message));
  }

  const result = await putRes.json();
  return { commitUrl: result?.commit?.html_url };
}
