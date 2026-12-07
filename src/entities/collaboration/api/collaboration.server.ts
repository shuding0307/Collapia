import 'server-only';

import { isUuid } from '@/shared/lib';

import type { Collaboration } from '../model/types';

import {
  getCreatorCollaboration as getMockCreatorCollaboration,
  listCreatorCollaborations as listMockCreatorCollaborations,
} from './mockCollaborations';
import { readCreatorCollaboration, readCreatorCollaborations } from './readCollaborations';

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
