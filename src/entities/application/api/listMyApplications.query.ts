import { MOCK_MY_APPLICATIONS } from './mockMyApplications';
import type { MyApplicationCard } from '../model/types';

// 목업: 탭 필터는 화면(클라이언트)에서 하므로 전부 돌려준다. 6단계에서 listMyApplications(tab) 로 바꾼다.
export async function listMockApplications(): Promise<MyApplicationCard[]> {
  return MOCK_MY_APPLICATIONS;
}
