import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "seoldam_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7일

function getAdminPassword(): string | null {
  const pw = process.env.ADMIN_PASSWORD;
  return pw && pw.length > 0 ? pw : null;
}

export function isAdminPasswordConfigured(): boolean {
  return getAdminPassword() !== null;
}

function getSigningSecret(): string | null {
  const pw = getAdminPassword();
  if (!pw) return null;
  return process.env.ADMIN_SESSION_SECRET || `seoldam-songbook:${pw}`;
}

function sign(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

/** 입력 비밀번호가 설정된 관리자 비밀번호와 일치하는지 안전하게 비교 */
export function verifyPassword(input: string): boolean {
  const configured = getAdminPassword();
  if (!configured || !input) return false;
  return safeEqual(input, configured);
}

/** 서명된 세션 토큰 생성 */
export function createSessionToken(): { token: string; maxAge: number } | null {
  const secret = getSigningSecret();
  if (!secret) return null;
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const payload = `admin.${exp}`;
  const sig = sign(payload, secret);
  return { token: `${payload}.${sig}`, maxAge: SESSION_TTL_SECONDS };
}

/** 세션 토큰 유효성 검증 */
export function verifySessionToken(token: string | undefined): boolean {
  const secret = getSigningSecret();
  if (!secret || !token) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [role, expStr, sig] = parts;
  if (role !== "admin") return false;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) return false;
  const expectedSig = sign(`${role}.${expStr}`, secret);
  return safeEqual(sig, expectedSig);
}

/** 현재 요청 쿠키로 관리자 인증 여부 확인 (Route Handler / Server Component용) */
export async function isAdminAuthenticated(): Promise<boolean> {
  if (!isAdminPasswordConfigured()) return false;
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}
