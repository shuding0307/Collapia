// 차트 눈금: 깔끔한 숫자로 올림한 최댓값과 4칸 눈금.
export function niceScale(max: number, steps = 4) {
  if (max <= 0) return { max: steps, ticks: Array.from({ length: steps + 1 }, (_, i) => i) };
  const rough = max / steps;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const unit = [1, 2, 5, 10].map((m) => m * magnitude).find((value) => value >= rough) ?? rough;
  return {
    max: unit * steps,
    ticks: Array.from({ length: steps + 1 }, (_, i) => unit * i),
  };
}

// 1,000 부터는 1K · 1.2K 처럼 줄여 쓴다.
export function compactNumber(value: number, locale: string) {
  return new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(
    value,
  );
}
