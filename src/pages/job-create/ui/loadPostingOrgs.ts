import type { PostingOrg } from '@/features/create-job';
import { listOrgJobs } from '@/entities/job/server';
import { getOrganizationBySlug } from '@/entities/org/server';
import type { Viewer } from '@/entities/viewer';

// 07 공고 등록·수정 화면에서 고를 수 있는 브랜드: 내가 연결된(active) 브랜드와 게시 중 공고 수
export async function loadPostingOrgs(viewer: Viewer): Promise<PostingOrg[]> {
  const orgs = await Promise.all(
    viewer.orgs.map(async (membership): Promise<PostingOrg | null> => {
      const org = await getOrganizationBySlug(membership.slug);
      if (!org) return null;
      return {
        id: org.id,
        name: org.name,
        isVerified: org.verification.isVerified,
        openJobCount: (await listOrgJobs(org.id)).length,
      };
    }),
  );
  return orgs.filter((org): org is PostingOrg => org !== null);
}
