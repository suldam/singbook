export interface PagesEnv {
  ADMIN_PASSWORD?: string;
  SESSION_SECRET?: string;
  GITHUB_TOKEN?: string;
  GITHUB_REPO?: string;
  GITHUB_BRANCH?: string;
}

export interface PagesContext {
  request: Request;
  env: PagesEnv;
}

export const SESSION_COOKIE_NAME = 'suldam_admin_session';
export const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours
export const DEFAULT_GITHUB_REPO = 'suldam/singbook';
export const DEFAULT_GITHUB_BRANCH = 'main';

const encoder = new TextEncoder();

export function jsonResponse(
  body: unknown,
  init: { status?: number; headers?: Record<string, string> } = {},
): Response {
  return new Response(JSON.stringify(body), {
    status: init.status ?? 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, private',
      'X-Content-Type-Options': 'nosniff',
      ...(init.headers ?? {}),
    },
  });
}

export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get('Origin');
  if (!origin) return true;
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(input: string): Uint8Array | null {
  try {
    const padded = input.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(input.length / 4) * 4, '=');
    const binary = atob(padded);
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      out[i] = binary.charCodeAt(i);
    }
    return out;
  } catch {
    return null;
  }
}

function timingSafeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

/**
 * Constant-time password comparison by hashing both inputs to fixed-length 32-byte SHA-256 digests.
 */
export async function verifyPasswordConstantTime(
  inputPassword: string,
  expectedPassword: string,
): Promise<boolean> {
  if (!expectedPassword) return false;
  const [aBuf, bBuf] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(`pw:${inputPassword}`)),
    crypto.subtle.digest('SHA-256', encoder.encode(`pw:${expectedPassword}`)),
  ]);
  return timingSafeEqualBytes(new Uint8Array(aBuf), new Uint8Array(bBuf));
}

function getSigningSecret(env: PagesEnv): string {
  const raw = env.SESSION_SECRET?.trim() || env.ADMIN_PASSWORD?.trim() || '';
  return raw ? `suldam-cf-session-v1:${raw}` : '';
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
}

export async function createSessionToken(env: PagesEnv): Promise<string> {
  const secret = getSigningSecret(env);
  if (!secret) throw new Error('ADMIN_PASSWORD is not configured');

  const exp = Date.now() + SESSION_TTL_SECONDS * 1000;
  const nonceBytes = new Uint8Array(16);
  crypto.getRandomValues(nonceBytes);
  const payload = `v1.${exp}.${bytesToBase64Url(nonceBytes)}`;

  const key = await importHmacKey(secret);
  const sigBuf = await crypto.subtle.sign('HMAC', key, encoder.encode(payload));
  const sig = bytesToBase64Url(new Uint8Array(sigBuf));
  return `${payload}.${sig}`;
}

export function getCookieValue(request: Request, name: string): string | null {
  const cookieHeader = request.headers.get('Cookie');
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const eqIdx = pair.indexOf('=');
    if (eqIdx === -1) continue;
    const key = pair.slice(0, eqIdx).trim();
    if (key === name) {
      return pair.slice(eqIdx + 1).trim();
    }
  }
  return null;
}

export async function verifySessionCookie(request: Request, env: PagesEnv): Promise<boolean> {
  const secret = getSigningSecret(env);
  if (!secret) return false;

  const token = getCookieValue(request, SESSION_COOKIE_NAME);
  if (!token) return false;

  const lastDot = token.lastIndexOf('.');
  if (lastDot <= 0) return false;

  const payload = token.slice(0, lastDot);
  const sigPart = token.slice(lastDot + 1);
  const providedSig = base64UrlToBytes(sigPart);
  if (!providedSig) return false;

  const parts = payload.split('.');
  if (parts.length !== 3 || parts[0] !== 'v1') return false;
  const exp = Number(parts[1]);
  if (!Number.isFinite(exp) || Date.now() > exp) return false;

  const key = await importHmacKey(secret);
  const expectedSigBuf = await crypto.subtle.sign('HMAC', key, encoder.encode(payload));
  return timingSafeEqualBytes(providedSig, new Uint8Array(expectedSigBuf));
}

export function buildSessionCookieHeader(request: Request, token: string, maxAge: number): string {
  const isHttps = request.url.startsWith('https://');
  const attrs = [
    `${SESSION_COOKIE_NAME}=${token}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    `Max-Age=${maxAge}`,
  ];
  if (isHttps) attrs.push('Secure');
  return attrs.join('; ');
}

export function encodeUtf8ToBase64(text: string): string {
  const bytes = encoder.encode(text);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

export function getTargetRepoInfo(env: PagesEnv): { owner: string; repo: string; branch: string; fullRepo: string } {
  const fullRepo = (env.GITHUB_REPO?.trim() || DEFAULT_GITHUB_REPO).replace(/^\/+|\/+$/g, '');
  const [owner = 'suldam', repo = 'singbook'] = fullRepo.split('/');
  const branch = env.GITHUB_BRANCH?.trim() || DEFAULT_GITHUB_BRANCH;
  return { owner, repo, branch, fullRepo: `${owner}/${repo}` };
}
