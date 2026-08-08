// 문자열을 URL/ID 친화적인 slug로 변환 (한글은 그대로 유지, 공백은 -로)
export function slugify(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/(^-|-$)+/g, "");
}

/** 이미 존재하는 id와 충나지 않는 고유 id 생성 */
export function uniqueId(base: string, existing: string[]): string {
  let id = base;
  let n = 2;
  const set = new Set(existing);
  while (set.has(id)) {
    id = `${base}-${n++}`;
  }
  return id;
}
