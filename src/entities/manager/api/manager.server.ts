import 'server-only';

import { isUuid } from '@/shared/lib';

import type { ManagerJob, ManagerProfile } from '../model/types';

import { getManagerById as getMock } from './getManagerById.query';
import { readManagerProfile, readMyManagerExtras } from './readManager';

// 목업 매니저면 가짜 데이터, uuid 면 DB(manager_profiles)에서 읽는다. 쿠키를 읽지 않아서 generateMetadata 에서도 쓴다.
export async function getManagerProfile(id: string): Promise<ManagerProfile | null> {
  return isUuid(id) ? readManagerProfile(id) : getMock(id);
}

// 본인에게만 보이는 연결 요청 중 브랜드와 내 공고. 목업은 프로필에 이미 들어 있어서 비어 있다. 쿠키를 읽으므로 <Suspense> 안에서 부른다.
export async function getMyManagerExtras(
  id: string,
): Promise<{ requested: string[]; jobs: ManagerJob[] }> {
  return isUuid(id) ? readMyManagerExtras(id) : { requested: [], jobs: [] };
}
