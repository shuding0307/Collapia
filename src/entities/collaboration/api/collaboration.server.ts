import 'server-only';

import { isUuid } from '@/shared/lib';

import type { Collaboration } from '../model/types';

import {
  getCreatorCollaboration as getMockCreatorCollaboration,
  listCollaborations as listMockCollaborations,
  listCreatorCollaborations as listMockCreatorCollaborations,
} from './mockCollaborations';
import {
  readBrandCollaboration,
  readBrandCollaborations,
  readCreatorCollaboration,
  readCreatorCollaborations,
} from './readCollaborations';

// 로그인한 크리에이터(uuid)는 DB, 미리보기 역할은 목업. 쿠키를 읽으므로 <Suspense> 안에서 부른다.
export async function listCreatorCollaborations(creator: {
  id: string;
  handle: string;
}): Promise<Collaboration[]> {
  return isUuid(creator.id)
    ? readCreatorCollaborations(creator.id)
    : listMockCreatorCollaborations(creator.handle);
}

// 협업 id 가 uuid 면 DB (본인 협업만), 아니면 목업 (c-101 …)
export async function getCreatorCollaboration(
  id: string,
  creator: { id: string; handle: string },
): Promise<Collaboration | null> {
  if (!isUuid(id)) return getMockCreatorCollaboration(id, creator.handle);
  return isUuid(creator.id) ? readCreatorCollaboration(id, creator.id) : null;
}

// 14 크리에이터 관리: 내가 멤버인 브랜드들의 협업. 로그인한 회사·매니저(uuid)는 DB, 미리보기 역할은 목업.
export async function listBrandCollaborations(viewer: {
  id: string;
  orgSlugs: string[];
}): Promise<Collaboration[]> {
  return isUuid(viewer.id)
    ? readBrandCollaborations(viewer.orgSlugs)
    : listMockCollaborations(viewer.orgSlugs);
}

// 협업 id 가 uuid 면 DB (내 브랜드의 협업만), 아니면 목업
export async function getBrandCollaboration(
  id: string,
  viewer: { id: string; orgSlugs: string[] },
): Promise<Collaboration | null> {
  if (!isUuid(id)) {
    return (await listMockCollaborations(viewer.orgSlugs)).find((item) => item.id === id) ?? null;
  }
  return isUuid(viewer.id) ? readBrandCollaboration(id, viewer.orgSlugs) : null;
}
