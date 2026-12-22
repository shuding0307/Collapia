import 'server-only';

import { isUuid } from '@/shared/lib';

import type { ManagerJob, ManagerProfile } from '../model/types';

import { readManagerProfile, readMyManagerExtras } from './readManager';

// DB(manager_profiles)에서 읽는다. 쿠키를 읽지 않아서 generateMetadata 에서도 쓴다.
export async function getManagerProfile(id: string): Promise<ManagerProfile | null> {
  return isUuid(id) ? readManagerProfile(id) : null;
}

// 본인에게만 보이는 연결 요청 중 브랜드와 내 공고. 쿠키를 읽으므로 <Suspense> 안에서 부른다.
export async function getMyManagerExtras(
  id: string,
): Promise<{ requested: string[]; jobs: ManagerJob[] }> {
  return isUuid(id) ? readMyManagerExtras(id) : { requested: [], jobs: [] };
}
