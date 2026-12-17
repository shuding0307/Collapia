import { CHAT_MOCK_NOW } from '../model/types';

// 시각(UTC)을 화면이 쓰는 서울 "YYYY-MM-DDTHH:mm" 으로. 인자가 없으면 지금 (렌더 중에는 부르지 않는다: Cache Components)
export function toSeoulMinute(iso?: string) {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
    .format(iso ? new Date(iso) : new Date())
    .replace(' ', 'T');
}

// now("YYYY-MM-DDTHH:mm") 기준으로 date("YYYY-MM-DD")까지 남은 일수
export function daysUntil(date: string, now: string) {
  const diff =
    (Date.parse(`${date}T00:00:00Z`) - Date.parse(`${now.slice(0, 10)}T00:00:00Z`)) / 86_400_000;
  return Math.max(0, Math.round(diff));
}

// 목업의 "오늘" 기준으로 남은 일수 ("YYYY-MM-DD")
export function daysUntilMock(date: string) {
  return daysUntil(date, CHAT_MOCK_NOW);
}
