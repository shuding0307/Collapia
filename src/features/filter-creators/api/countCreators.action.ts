'use server';

import { parseCreatorFilters } from '@/entities/creator';
import { countCreatorsFor } from '@/entities/creator/server';
import { getViewer } from '@/entities/viewer';

// 모바일 필터 시트의 "크리에이터 n명 보기" 숫자용. 주소 쿼리 문자열을 받아 개수만 돌려준다.
// 인증된 회사·매니저만 센다 (DB 함수도 확인). 그 밖에는 0.
export async function countCreators(query: string): Promise<number> {
  const viewer = await getViewer();
  if (viewer?.role !== 'company' && viewer?.role !== 'manager') return 0;
  const filters = parseCreatorFilters(new URLSearchParams(query.slice(0, 1000)));
  try {
    return await countCreatorsFor(viewer.id, filters);
  } catch {
    // 인증 전 브랜드 등 DB 가 거절하면 숫자를 보여주지 않는다
    return 0;
  }
}
