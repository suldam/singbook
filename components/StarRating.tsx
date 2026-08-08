interface Props {
  /** 1~5 난이도. 없으면 3 */
  value?: number;
  size?: "sm" | "md";
}

/** 난이도 별점 표시. 채워진 별 + 빈 별. */
export default function StarRating({ value = 3, size = "sm" }: Props) {
  const filled = Math.max(1, Math.min(5, value));
  const textSize = size === "sm" ? "text-xs" : "text-lg";
  return (
    <span
      className={`${textSize} tracking-tight`}
      role="img"
      aria-label={`난이도 ${filled}점`}
    >
      <span className="text-butter-300">{"★".repeat(filled)}</span>
      <span className="text-gray-300">{"★".repeat(5 - filled)}</span>
    </span>
  );
}
