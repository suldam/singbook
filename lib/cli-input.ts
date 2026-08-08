// CLI 입력 유틸 — add-song, add-manual 스크립트에서 공통 사용
import type { Interface } from "node:readline/promises";

/** 1~5 난이도를 입력받는다. 기본값 3. 잘못된 입력은 재질문. */
export async function askDifficulty(
  rl: Interface,
  defaultValue = 3
): Promise<number> {
  while (true) {
    const raw = (
      await rl.question(`난이도 (1~5, 기본 ${defaultValue}): `)
    ).trim();
    if (raw === "") return defaultValue;
    const n = Number(raw);
    if (Number.isInteger(n) && n >= 1 && n <= 5) return n;
    console.log("⚠ 1부터 5 사이의 숫자를 입력해주세요.");
  }
}

/** 금액(원)을 입력받는다. 빈 입력은 0(무료/미표시). 0 이상 정수만 허용. */
export async function askPrice(rl: Interface): Promise<number> {
  while (true) {
    const raw = (await rl.question("금액(원, 무료면 0 또는 Enter): ")).trim();
    if (raw === "") return 0;
    const n = Number(raw.replace(/[^0-9]/g, ""));
    if (Number.isFinite(n) && n >= 0 && Number.isInteger(n)) return n;
    console.log("⚠ 0 이상의 숫자를 입력해주세요.");
  }
}
