// 시각(UTC)을 화면이 쓰는 서울 날짜 "YYYY-MM-DD" 로. 인자가 없으면 오늘 (렌더 중에는 부르지 않는다: Cache Components)
export function toSeoulDay(iso?: string) {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(iso ? new Date(iso) : new Date());
}
