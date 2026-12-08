import { isUuid } from '@/shared/lib';

import { COLLABORATION_MOCK_DAY } from '../model/types';

// 시각(UTC)을 화면이 쓰는 서울 날짜 "YYYY-MM-DD" 로. 인자가 없으면 오늘 (렌더 중에는 부르지 않는다: Cache Components)
export function toSeoulDay(iso?: string) {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(iso ? new Date(iso) : new Date());
}

// 시각(UTC)을 서울 "YYYY-MM-DDTHH:mm" 으로 (팀 메모 시각)
export function toSeoulMinute(iso: string) {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
    .format(new Date(iso))
    .replace(' ', 'T');
}

// 이 협업에서 "오늘": 실제 협업(uuid)은 서울 오늘, 목업 협업은 목업 기준일. 이벤트 처리 중에만 부른다.
export function collaborationToday(collaborationId: string) {
  return isUuid(collaborationId) ? toSeoulDay() : COLLABORATION_MOCK_DAY;
}
