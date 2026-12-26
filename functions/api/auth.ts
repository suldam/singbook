import {
  buildSessionCookieHeader,
  createSessionToken,
  getTargetRepoInfo,
  isSameOrigin,
  jsonResponse,
  SESSION_TTL_SECONDS,
  verifyPasswordConstantTime,
  verifySessionCookie,
  type PagesContext,
} from '../../shared/cfSession';

export const onRequestGet = async ({ request, env }: PagesContext): Promise<Response> => {
  const configured = Boolean(env.ADMIN_PASSWORD?.trim());
  const authenticated = configured ? await verifySessionCookie(request, env) : false;
  const { fullRepo, branch } = getTargetRepoInfo(env);

  return jsonResponse({
    mode: 'cloudflare',
    configured,
    authenticated,
    canPublish: Boolean(env.GITHUB_TOKEN?.trim()),
    repo: fullRepo,
    branch,
  });
};

export const onRequestPost = async ({ request, env }: PagesContext): Promise<Response> => {
  if (!isSameOrigin(request)) {
    return jsonResponse({ ok: false, error: '허용되지 않은 요청 출처입니다.' }, { status: 403 });
  }

  const expectedPassword = env.ADMIN_PASSWORD?.trim();
  if (!expectedPassword) {
    return jsonResponse(
      {
        ok: false,
        error:
          'Cloudflare Pages 환경변수에 ADMIN_PASSWORD 시크릿이 아직 등록되지 않았어요.',
      },
      { status: 503 },
    );
  }

  let body: { password?: unknown };
  try {
    body = (await request.json()) as { password?: unknown };
  } catch {
    return jsonResponse({ ok: false, error: '요청 형식이 올바르지 않습니다.' }, { status: 400 });
  }

  const password = typeof body.password === 'string' ? body.password : '';
  if (!password) {
    return jsonResponse({ ok: false, error: '비밀번호를 입력해 주세요.' }, { status: 400 });
  }

  const matched = await verifyPasswordConstantTime(password, expectedPassword);
  if (!matched) {
    return jsonResponse(
      { ok: false, error: '비밀번호가 일치하지 않아요! 다시 입력해 주세요.' },
      { status: 401 },
    );
  }

  const token = await createSessionToken(env);
  const { fullRepo, branch } = getTargetRepoInfo(env);

  return jsonResponse(
    {
      ok: true,
      mode: 'cloudflare',
      configured: true,
      authenticated: true,
      canPublish: Boolean(env.GITHUB_TOKEN?.trim()),
      repo: fullRepo,
      branch,
    },
    {
      headers: {
        'Set-Cookie': buildSessionCookieHeader(request, token, SESSION_TTL_SECONDS),
      },
    },
  );
};

export const onRequestDelete = async ({ request }: PagesContext): Promise<Response> => {
  if (!isSameOrigin(request)) {
    return jsonResponse({ ok: false, error: '허용되지 않은 요청 출처입니다.' }, { status: 403 });
  }

  return jsonResponse(
    { ok: true, authenticated: false },
    {
      headers: {
        'Set-Cookie': buildSessionCookieHeader(request, '', 0),
      },
    },
  );
};
