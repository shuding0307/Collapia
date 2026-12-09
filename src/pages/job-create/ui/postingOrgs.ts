import 'server-only';

import type { PostingOrg } from '@/features/create-job';
import { listOrgJobs } from '@/entities/job/server';
import { getOrganizationBySlug } from '@/entities/org/server';

// 공고를 올릴 수 있는 브랜드 (연결된 브랜드만, 인증 여부와 게시 중 공고 수를 함께)
export async function listPostingOrgs(memberships: { slug: string }[]): Promise<PostingOrg[]> {
  const orgs = await Promise.all(
    memberships.map(async (membership): Promise<PostingOrg | null> => {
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
