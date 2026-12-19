const PRICE_ITEMS = [
  { badge: "기본", label: "한국곡", value: "3만 치즈", icon: "🎵", base: true },
  { badge: "추가", label: "외국곡", value: "+1만 치즈", icon: "🌍", base: false },
  { badge: "추가", label: "초고음곡", value: "+1만 치즈", icon: "🔥", base: false },
  { badge: "추가", label: "4분 이상곡", value: "+1만 치즈", icon: "⏱️", base: false },
];

const STEPS = [
  { num: "1", text: "라이브 채팅으로 “숙제곡 신청하고 싶어요!” 말하기" },
  { num: "2", text: "스트리머가 곡을 들어본 뒤 OK 할 때까지 대기" },
  { num: "3", text: "OK 사인 후 치즈 후원하면 신청 완료!" },
];

export default function HomeworkBanner() {
  return (
    <section
      aria-label="숙제곡 안내"
      className="card-surface rounded-4xl border border-peach-200/80 bg-gradient-to-br from-peach-50 via-cream-50 to-lavender-50 p-5 sm:p-6"
    >
      {/* 상단 타이틀 */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-2xl bg-peach-gradient text-base text-white shadow-soft">
            🧀
          </span>
          <h2 className="text-base font-extrabold text-ink-800 sm:text-lg">
            숙제곡 신청 안내
          </h2>
        </div>
        <span className="rounded-full bg-white/80 px-3 py-1 text-xs font-medium text-gray-500 ring-1 ring-peach-100">
          추가 조건은 중복 합산돼요
        </span>
      </div>

      {/* 본문: 왼쪽 가격 카드 / 오른쪽 3단계 신청 방법 */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.15fr_1fr] lg:items-stretch">
        {/* 가격표 */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-2">
          {PRICE_ITEMS.map((item) => (
            <div
              key={item.label}
              className={`flex flex-col justify-between gap-2 rounded-3xl p-3.5 transition ${
                item.base
                  ? "bg-butter-200/75 ring-1 ring-butter-300/70"
                  : "bg-white/90 ring-1 ring-peach-100/90"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-base" aria-hidden="true">
                  {item.icon}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    item.base
                      ? "bg-white/80 text-ink-800"
                      : "bg-peach-50 text-peach-600"
                  }`}
                >
                  {item.badge}
                </span>
              </div>
              <div>
                <p className="text-xs font-semibold text-ink-700">
                  {item.label}
                </p>
                <p
                  className={`text-base font-extrabold tracking-tight ${
                    item.base ? "text-ink-900" : "text-peach-600"
                  }`}
                >
                  {item.value}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* 신청 방법 3단계 */}
        <div className="flex flex-col justify-between gap-3 rounded-3xl bg-white/85 p-4 ring-1 ring-lavender-100">
          <p className="text-xs font-bold uppercase tracking-wider text-lavender-400">
            신청 방법
          </p>
          <ol className="flex flex-col gap-2.5">
            {STEPS.map((step) => (
              <li
                key={step.num}
                className="flex items-start gap-2.5 text-sm font-medium text-ink-800"
              >
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-lavender-gradient text-xs font-extrabold text-white">
                  {step.num}
                </span>
                <span className="leading-snug">{step.text}</span>
              </li>
            ))}
          </ol>

          <p className="rounded-2xl bg-peach-50 px-3 py-2 text-xs font-bold text-peach-600">
            ⚠️ OK 전에 먼저 주신 치즈는 그대로 쌀먹합니다!
          </p>
        </div>
      </div>
    </section>
  );
}
