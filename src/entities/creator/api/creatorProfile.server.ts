import 'server-only';

import { isUuid } from '@/shared/lib';

import type { CreatorProfile, CreatorSummary, PortfolioItem } from '../model/types';

import { getMockCreatorByHandle } from './getCreatorByHandle.query';
import { getMockCreatorProfile, getMockCreatorSummary, getMockPortfolioItems } from './mockCreator';
import {
  readCreatorMeta,
  readCreatorProfileByHandle,
  readCreatorProfileById,
} from './readCreatorProfile';

// 목업 핸들이면 가짜 데이터, 아니면 DB(creator_profiles)에서 읽는다. 쿠키를 읽으므로 <Suspense> 안에서 부른다.
// 반환값은 전체 정보라서, 보는 사람에 따라 무엇을 보여줄지는 호출하는 쪽(페이지)이 정한다.
export async function getCreatorByHandle(handle: string): Promise<CreatorProfile | null> {
  return (await getMockCreatorByHandle(handle)) ?? readCreatorProfileByHandle(handle);
}

// 내 프로필 (편집 화면). 미리보기 역할(가짜 id)은 목업, 실제 로그인 계정은 DB.
export async function getMyCreatorProfile(viewerId: string): Promise<CreatorProfile | null> {
  return isUuid(viewerId) ? readCreatorProfileById(viewerId) : getMockCreatorProfile();
}

// 검색엔진용 메타데이터. 쿠키를 읽지 않아서 generateMetadata 에서 쓸 수 있다.
export async function getCreatorMeta(handle: string) {
  const profile = await getMockCreatorByHandle(handle);
  if (profile) {
    return {
      displayName: profile.displayName,
      headline: profile.headline,
      searchIndexable: profile.searchIndexable,
    };
  }
  return readCreatorMeta(handle);
}

// 지원 화면에 자동으로 붙는 내 프로필 요약 (연락처는 담지 않는다).
export async function getMyCreatorSummary(viewerId: string): Promise<CreatorSummary> {
  const profile = isUuid(viewerId) ? await readCreatorProfileById(viewerId) : null;
  if (!profile) return getMockCreatorSummary();
  return {
    name: profile.displayName,
    country: profile.country,
    languages: profile.languages,
    faceVisibility: profile.faceVisibility,
    rate: profile.rate,
  };
}

// 지원서에 첨부할 수 있는 내 포트폴리오 링크
export async function getMyPortfolioItems(viewerId: string): Promise<PortfolioItem[]> {
  if (!isUuid(viewerId)) return getMockPortfolioItems();
  return (await readCreatorProfileById(viewerId))?.portfolio ?? [];
}
