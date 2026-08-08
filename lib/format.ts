/** 숫자를 한국 원화 문자열로 포맷. 0/undefined면 null 반환(미표시). */
export function formatPrice(price?: number): string | null {
  if (!price || price <= 0) return null;
  return `${price.toLocaleString("ko-KR")}원`;
}
