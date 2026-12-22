import 'server-only';

import { isUuid } from '@/shared/lib';

import type { Collaboration } from '../model/types';

import {
  readBrandCollaboration,
  readBrandCollaborations,
  readCreatorCollaboration,
  readCreatorCollaborations,
} from './readCollaborations';

// 로그인한 크리에이터의 협업 (DB). 쿠키를 읽으므로 <Suspense> 안에서 부른다.
export async function listCreatorCollaborations(creator: { id: string }): Promise<Collaboration[]> {
  return readCreatorCollaborations(creator.id);
}

// 협업 id 로 본인 협업 하나
export async function getCreatorCollaboration(
  id: string,
  creator: { id: string },
): Promise<Collaboration | null> {
  return isUuid(id) ? readCreatorCollaboration(id, creator.id) : null;
}

// 14 크리에이터 관리: 내가 멤버인 브랜드들의 협업
export async function listBrandCollaborations(viewer: {
  orgSlugs: string[];
}): Promise<Collaboration[]> {
  return readBrandCollaborations(viewer.orgSlugs);
}

// 협업 id 로 내 브랜드의 협업 하나
export async function getBrandCollaboration(
  id: string,
  viewer: { orgSlugs: string[] },
): Promise<Collaboration | null> {
  return isUuid(id) ? readBrandCollaboration(id, viewer.orgSlugs) : null;
}
