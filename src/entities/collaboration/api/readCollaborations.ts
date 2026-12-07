import 'server-only';

import { getTranslations } from 'next-intl/server';

import { createSupabaseServerClient } from '@/shared/api/supabase/server';

import type {
  Agreement,
  AgreementChange,
  AgreementTerms,
  BrandIdentity,
  Collaboration,
  CollaborationStep,
  StepStatus,
  Submittable,
} from '../model/types';

// DB 시각(UTC)을 화면이 쓰는 서울 날짜 "YYYY-MM-DD" 로
function toSeoulDay(iso: string) {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(iso));
}

const COLLABORATION_SELECT = `id, application_id, job_id, org_id, creator_id, kind, stage, activated_at, ended_at, end_reason, created_at,
  jobs(title, posted_by, profiles!jobs_posted_by_fkey(display_name, account_type)),
  organizations(id, slug, name, verification_status, industry, country),
  creator_profiles(handle, profiles!creator_profiles_profile_id_fkey(display_name, country, languages))`;

type TermsJson = {
  pay_type: AgreementTerms['payType'];
  pay_amount: number;
  currency: AgreementTerms['currency'];
  video_count: number;
  max_length_sec: number;
  platforms: AgreementTerms['platforms'];
  usage_rights: AgreementTerms['usageRights'];
  product_shipping: boolean;
  additional: string | null;
};

type IdentityJson = {
  kind: BrandIdentity['kind'];
  name: string;
  representative: string | null;
  address: string | null;
  phone: string;
  registration_number: string | null;
};

type AgreementRow = {
  id: string;
  collaboration_id: string;
  base_id: string | null;
  version: number | null;
  proposed_side: 'brand' | 'creator';
  note: string | null;
  terms: unknown;
  brand_identity: unknown;
  status: 'pending' | 'accepted' | 'declined' | 'withdrawn' | 'expired';
  expires_at: string;
  responded_at: string | null;
  created_at: string;
  profiles: { display_name: string | null } | null;
};

function toTerms(json: unknown): AgreementTerms {
  const terms = json as TermsJson;
  return {
    payType: terms.pay_type,
    payAmount: terms.pay_amount,
    currency: terms.currency,
    videoCount: terms.video_count,
    maxLengthSec: terms.max_length_sec,
    platforms: terms.platforms,
    usageRights: terms.usage_rights,
    productShipping: terms.product_shipping,
    additional: terms.additional,
  };
}

function toIdentity(json: unknown): BrandIdentity {
  const identity = json as IdentityJson;
  return {
    kind: identity.kind,
    name: identity.name,
    representative: identity.representative,
    address: identity.address,
    phone: identity.phone,
    registrationNumber: identity.registration_number,
  };
}

const STEP_STATUS: Record<string, StepStatus> = {
  todo: 'todo',
  submitted: 'submitted',
  approved: 'approved',
  needs_revision: 'revision',
};

// 협업의 조건서 행들(처음 조건서 + 변경안)을 화면의 Agreement 로. 지금 조건은 마지막으로 동의된 버전, 아직 동의 전이면 처음 조건서.
function toAgreement(
  rows: AgreementRow[],
  names: { brand: string; creator: string },
): Agreement | null {
  const initial = rows.find((row) => row.base_id === null);
  if (!initial) return null;
  const accepted = rows.filter((row) => row.version !== null);
  const current = accepted.reduce<AgreementRow>(
    (latest, row) => ((row.version ?? 0) > (latest.version ?? 0) ? row : latest),
    initial,
  );
  const termsOf = (id: string | null) => {
    const row = rows.find((item) => item.id === id);
    return row ? toTerms(row.terms) : toTerms(initial.terms);
  };
  const changes = rows
    .filter((row) => row.base_id !== null)
    .map((row): AgreementChange => ({
      id: row.id,
      proposedBy: row.proposed_side,
      proposerName: row.profiles?.display_name ?? names[row.proposed_side],
      proposedOn: toSeoulDay(row.created_at),
      note: row.note ?? '',
      baseTerms: termsOf(row.base_id),
      terms: toTerms(row.terms),
      status: row.status,
      expiresOn: toSeoulDay(row.expires_at),
      respondedOn: row.responded_at ? toSeoulDay(row.responded_at) : null,
    }));
  return {
    status: initial.status === 'withdrawn' ? 'declined' : initial.status,
    version: current.version ?? 1,
    changes,
    expiresOn: initial.status === 'pending' ? toSeoulDay(initial.expires_at) : null,
    respondedOn: initial.responded_at ? toSeoulDay(initial.responded_at) : null,
    brandIdentity: toIdentity(current.brand_identity),
    terms: toTerms(current.terms),
  };
}

// 협업 행들에 조건서·단계·채팅방·후기 여부를 붙인다. RLS 로 그 협업의 크리에이터·브랜드 멤버에게만 읽힌다.
async function readCollaborations(
  filter: { creatorId: string; id?: string },
  viewerId: string,
): Promise<Collaboration[]> {
  const supabase = await createSupabaseServerClient();
  let query = supabase
    .from('collaborations')
    .select(COLLABORATION_SELECT)
    .eq('creator_id', filter.creatorId)
    .order('created_at', { ascending: false });
  if (filter.id) query = query.eq('id', filter.id);
  const { data: rows } = await query;
  if (!rows || rows.length === 0) return [];

  const ids = rows.map((row) => row.id);
  const orgIds = [...new Set(rows.map((row) => row.org_id))];
  const [agreements, steps, conversations, reviews, tStep, tPlatform, tIndustry] =
    await Promise.all([
      supabase
        .from('collaboration_agreements')
        .select(
          'id, collaboration_id, base_id, version, proposed_side, note, terms, brand_identity, status, expires_at, responded_at, created_at, profiles!collaboration_agreements_proposed_by_fkey(display_name)',
        )
        .in('collaboration_id', ids)
        .order('created_at'),
      supabase
        .from('collaboration_steps')
        .select(
          'id, collaboration_id, kind, sort_order, title, description, platform, require_account_link, require_photo, require_note, status, account_url, photo_paths, note, submitted_at, review_note',
        )
        .in('collaboration_id', ids)
        .order('sort_order'),
      supabase
        .from('conversations')
        .select('id, org_id')
        .eq('creator_id', filter.creatorId)
        .in('org_id', orgIds),
      supabase
        .from('reviews')
        .select('collaboration_id')
        .in('collaboration_id', ids)
        .eq('reviewer_id', viewerId),
      getTranslations('collabs.accountStep'),
      getTranslations('job.platform'),
      getTranslations('onboarding.industries'),
    ]);

  const agreementRows = (agreements.data ?? []) as unknown as AgreementRow[];
  const reviewed = new Set((reviews.data ?? []).map((review) => review.collaboration_id));

  return rows.flatMap((row): Collaboration[] => {
    const job = row.jobs as unknown as {
      title: string | null;
      profiles: { display_name: string | null; account_type: string | null } | null;
    } | null;
    const org = row.organizations as unknown as {
      id: string;
      slug: string;
      name: string;
      verification_status: string;
      industry: string | null;
      country: string | null;
    } | null;
    const creator = row.creator_profiles as unknown as {
      handle: string;
      profiles: { display_name: string | null; country: string | null; languages: string[] } | null;
    } | null;
    if (!job || !org || !creator) return [];
    const creatorName = creator.profiles?.display_name ?? creator.handle;

    const agreement = toAgreement(
      agreementRows.filter((item) => item.collaboration_id === row.id),
      { brand: org.name, creator: creatorName },
    );
    if (!agreement) return [];

    const rowSteps = (steps.data ?? []).filter((step) => step.collaboration_id === row.id);
    const collabSteps = rowSteps.map((step): CollaborationStep => {
      const isAccount = step.kind === 'activity_account';
      const requires: Submittable[] = [
        ...(step.require_account_link ? (['link'] as const) : []),
        ...(step.require_photo ? (['photo'] as const) : []),
        ...(step.require_note ? (['note'] as const) : []),
      ];
      const status = STEP_STATUS[step.status] ?? 'todo';
      return {
        id: step.id,
        kind: isAccount ? 'account' : 'warmup',
        title:
          isAccount && step.platform
            ? tStep('title', {
                platform: tPlatform.has(step.platform) ? tPlatform(step.platform) : step.platform,
              })
            : step.title,
        description: isAccount ? tStep('description') : (step.description ?? ''),
        requires,
        status,
        submission: step.submitted_at
          ? {
              link: step.account_url,
              photoCount: step.photo_paths.length,
              note: step.note,
              submittedOn: toSeoulDay(step.submitted_at),
            }
          : null,
        revisionReason: status === 'revision' ? step.review_note : null,
      };
    });

    const industry = (org.industry ?? '') as Parameters<typeof tIndustry>[0];
    return [
      {
        id: row.id,
        applicationId: row.application_id,
        jobId: row.job_id,
        jobTitle: job.title ?? '',
        org: {
          id: org.id,
          slug: org.slug,
          name: org.name,
          isVerified: org.verification_status === 'verified',
          industry: industry && tIndustry.has(industry) ? tIndustry(industry) : industry,
          country: org.country ?? '',
        },
        managerName: job.profiles?.account_type === 'manager' ? job.profiles.display_name : null,
        creator: {
          handle: creator.handle,
          name: creatorName,
          country: creator.profiles?.country ?? '',
          languages: creator.profiles?.languages ?? [],
        },
        form: row.kind === 'long_term' ? 'long' : 'single',
        stage: row.stage,
        agreement,
        endedReason: row.end_reason,
        selectedOn: toSeoulDay(row.created_at),
        startedOn: row.activated_at ? toSeoulDay(row.activated_at) : null,
        endedOn: row.ended_at ? toSeoulDay(row.ended_at) : null,
        steps: collabSteps,
        accountLink:
          rowSteps.find((step) => step.kind === 'activity_account' && step.account_url)
            ?.account_url ?? null,
        // 팀 메모는 브랜드 멤버만 읽는다 (크리에이터 화면에는 없음)
        notes: [],
        conversationId:
          (conversations.data ?? []).find((conversation) => conversation.org_id === row.org_id)
            ?.id ?? null,
        reviewed: reviewed.has(row.id),
      },
    ];
  });
}

// 크리에이터 본인의 협업 (16 내 협업, 15 협업 상세)
export function readCreatorCollaborations(creatorId: string) {
  return readCollaborations({ creatorId }, creatorId);
}

export async function readCreatorCollaboration(id: string, creatorId: string) {
  const [collaboration] = await readCollaborations({ creatorId, id }, creatorId);
  return collaboration ?? null;
}
