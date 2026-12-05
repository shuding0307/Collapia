// "2026-12-03" → 한국어 "12월 3일", 영어 "Dec 3". 시간대에 흔들리지 않게 UTC 로 읽는다.
export function formatMonthDay(date: string, locale: string) {
  return new Intl.DateTimeFormat(locale, {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00Z`));
}
