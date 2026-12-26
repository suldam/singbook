import {
  encodeUtf8ToBase64,
  getTargetRepoInfo,
  isSameOrigin,
  jsonResponse,
  verifySessionCookie,
  type PagesContext,
} from '../../shared/cfSession';

interface PublishPayload {
  profile?: Record<string, unknown>;
  songs?: unknown[];
  message?: string;
}

function buildGitHubHeaders(token: string): Record<string, string> {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'suldam-songbook-cloudflare-pages',
  };
}

async function commitFileToGitHub(
  token: string,
  owner: string,
  repo: string,
  branch: string,
  filePath: string,
  data: unknown,
  commitMessage: string,
): Promise<{ commitUrl?: string }> {
  const apiUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${filePath}`;

  let currentSha: string | undefined;
  const getRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(branch)}`, {
    headers: buildGitHubHeaders(token),
  });

  if (getRes.ok) {
    const existing = (await getRes.json()) as { sha?: string };
    currentSha = existing.sha;
  } else if (getRes.status !== 404) {
    const errBody = (await getRes.json().catch(() => ({}))) as { message?: string };
    throw new Error(errBody.message || `GitHub 파일 조회 실패 (HTTP ${getRes.status})`);
  }

  const prettyJson = `${JSON.stringify(data, null, 2)}\n`;
  const putRes = await fetch(apiUrl, {
    method: 'PUT',
    headers: {
      ...buildGitHubHeaders(token),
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
    const errBody = (await putRes.json().catch(() => ({}))) as { message?: string };
    throw new Error(errBody.message || `GitHub 저장 실패 (HTTP ${putRes.status})`);
  }

  const result = (await putRes.json()) as { commit?: { html_url?: string } };
  return { commitUrl: result?.commit?.html_url };
}

export const onRequestPost = async ({ request, env }: PagesContext): Promise<Response> => {
  if (!isSameOrigin(request)) {
    return jsonResponse({ ok: false, error: '허용되지 않은 요청 출처입니다.' }, { status: 403 });
  }

  const authenticated = await verifySessionCookie(request, env);
  if (!authenticated) {
    return jsonResponse(
      { ok: false, error: '관리자 인증이 만료되었거나 필요합니다. 다시 로그인해 주세요.' },
      { status: 401 },
    );
  }

  const githubToken = env.GITHUB_TOKEN?.trim();
  if (!githubToken) {
    return jsonResponse(
      {
        ok: false,
        error:
          'Cloudflare Pages 환경변수에 GITHUB_TOKEN 시크릿이 설정되지 않았습니다. 아래 수동 토큰 방식이나 JSON 다운로드를 이용해 주세요.',
      },
      { status: 503 },
    );
  }

  let body: PublishPayload;
  try {
    body = (await request.json()) as PublishPayload;
  } catch {
    return jsonResponse({ ok: false, error: '요청 데이터가 올바른 JSON 형식이 아닙니다.' }, { status: 400 });
  }

  if (!body.profile || typeof body.profile !== 'object' || !Array.isArray(body.songs)) {
    return jsonResponse(
      { ok: false, error: 'profile과 songs 데이터가 모두 필요합니다.' },
      { status: 400 },
    );
  }

  // Never allow client-side password hashes back into public profile.json
  const sanitizedProfile = { ...body.profile };
  delete sanitizedProfile.adminPassHash;

  const { owner, repo, branch, fullRepo } = getTargetRepoInfo(env);
  const baseMessage =
    typeof body.message === 'string' && body.message.trim()
      ? body.message.trim()
      : `노래책 업데이트 (${body.songs.length}곡)`;

  try {
    await commitFileToGitHub(
      githubToken,
      owner,
      repo,
      branch,
      'public/data/profile.json',
      sanitizedProfile,
      `${baseMessage} - profile`,
    );
    const songCommit = await commitFileToGitHub(
      githubToken,
      owner,
      repo,
      branch,
      'public/data/songs.json',
      body.songs,
      `${baseMessage} - songs`,
    );

    return jsonResponse({
      ok: true,
      commitUrl: songCommit.commitUrl,
      repo: fullRepo,
      branch,
    });
  } catch (err) {
    return jsonResponse(
      {
        ok: false,
        error: err instanceof Error ? err.message : 'GitHub 반영 중 오류가 발생했습니다.',
      },
      { status: 502 },
    );
  }
};
