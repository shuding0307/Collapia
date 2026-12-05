import { CHAT_MOCK_NOW } from '../model/types';

// 목업의 "오늘" 기준으로 남은 일수 ("YYYY-MM-DD")
export function daysUntilMock(date: string) {
  const diff =
    (Date.parse(`${date}T00:00:00Z`) - Date.parse(`${CHAT_MOCK_NOW.slice(0, 10)}T00:00:00Z`)) /
    86_400_000;
  return Math.max(0, Math.round(diff));
}
