import { CHAT_MOCK_NOW } from '../model/types';

// 목록용 시간: 오늘이면 시:분, 어제는 "어제", 그 전은 월/일. 날짜는 "YYYY-MM-DDTHH:mm".
export function formatListTime(at: string, locale: string, yesterdayLabel: string) {
  const day = at.slice(0, 10);
  const today = CHAT_MOCK_NOW.slice(0, 10);
  if (day === today) return at.slice(11, 16);
  const yesterday = new Date(Date.parse(`${today}T00:00:00Z`) - 86_400_000)
    .toISOString()
    .slice(0, 10);
  if (day === yesterday) return yesterdayLabel;
  return new Intl.DateTimeFormat(locale, {
    month: 'numeric',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${day}T00:00:00Z`));
}

// 대화 안 날짜 구분선: "12월 5일"
export function formatDayLabel(at: string, locale: string) {
  return new Intl.DateTimeFormat(locale, { month: 'long', day: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${at.slice(0, 10)}T00:00:00Z`),
  );
}

export function formatClock(at: string) {
  return at.slice(11, 16);
}
