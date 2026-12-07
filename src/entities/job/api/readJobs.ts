import 'server-only';

import { connection } from 'next/server';

import { createSupabaseAdminClient } from '@/shared/api/supabase/admin';
import { createSupabasePublicClient } from '@/shared/api/supabase/public';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { getAvatarUrl } from '@/shared/api/uploads/avatar';

import type { StudioJobRow } from './listStudioJobs.query';
import type {
  CurrencyCode,
  JobDetail,
  JobPlatform,
  JobQuestion,
  JobQuestionKind,
  JobSummary,
  ReferenceVideo,
} from '../model/types';

const DAY = 24 * 60 * 60 * 1000;

const SUMMARY_SELECT = `id, title, job_type, platforms, other_platforms, face_requirement, languages, countries,
  pay_type, pay_amount, currency, pay_usd_equiv, headcount, video_length_sec, is_rolling, deadline,
  product_shipping, sample_required, published_at, created_at,
  organizations!inner(id, slug, name, logo_path, verification_status),
  profiles!jobs_posted_by_fkey(id, display_name, account_type)`;

const DETAIL_SELECT = `${SUMMARY_SELECT}, status, brief, content_lang, reference_video_urls, usage_rights, video_count`;

type SummaryRow = {
  id: string;
  title: string | null;
  job_type: JobSummary['jobType'] | null;
  platforms: JobPlatform[];
  other_platforms: string[];
  face_requirement: JobSummary['faceRequirement'];
  languages: string[];
  countries: string[];
  pay_type: JobSummary['payType'] | null;
  pay_amount: number | null;
  currency: CurrencyCode | null;
  pay_usd_equiv: number | null;
  headcount: number | null;
  video_length_sec: number | null;
  is_rolling: boolean;
  deadline: string | null;
  product_shipping: boolean;
  sample_required: boolean;
  published_at: string | null;
  created_at: string;
  organizations: {
    id: string;
    slug: string;
    name: string;
    logo_path: string | null;
    verification_status: string;
  };
  profiles: { id: string; display_name: string | null; account_type: string | null } | null;
};

// 지원 수·선정 수는 지원서를 볼 수 없는 사람에게도 숫자만 보여준다. 지원서 행은 RLS 로 막혀 있어서 개수만 service role 로 센다.
// 숫자만 돌려주고 지원자 정보는 읽지 않는다 (SECURITY 3장). TODO(5단계 후반): jobs 에 집계 컬럼(트리거)을 두고 이 읽기를 없앤다.
async function countApplications(jobIds: string[]) {
  const applicants = new Map<string, number>();
  const selected = new Map<string, number>();
  if (jobIds.length === 0) return { applicants, selected };
  const { data } = await createSupabaseAdminClient()
    .from('applications')
    .select('job_id, status')
    .in('job_id', jobIds)
    .not('status', 'in', '(withdrawn,expired)');
  for (const row of data ?? []) {
    applicants.set(row.job_id, (applicants.get(row.job_id) ?? 0) + 1);
    if (row.status === 'selected') selected.set(row.job_id, (selected.get(row.job_id) ?? 0) + 1);
  }
  return { applicants, selected };
}

function daysLeft(deadline: string | null) {
  if (!deadline) return null;
  return Math.max(0, Math.floor((new Date(deadline).getTime() - Date.now()) / DAY));
}

function toSummary(row: SummaryRow, applicantCount: number): JobSummary {
  const org = row.organizations;
  const poster = row.profiles;
  return {
    id: row.id,
    title: row.title ?? '',
    org: {
      id: org.id,
      slug: org.slug,
      name: org.name,
      logoUrl: getAvatarUrl(org.logo_path),
      isVerified: org.verification_status === 'verified',
    },
    managerName: poster?.account_type === 'manager' ? (poster.display_name ?? null) : null,
    jobType: row.job_type ?? 'single_ugc',
    platforms: row.platforms,
    otherPlatforms: row.other_platforms,
    faceRequirement: row.face_requirement,
    languages: row.languages,
    countries: row.countries,
    payType: row.pay_type ?? 'per_video',
    payAmount: row.pay_amount ?? 0,
    currency: row.currency ?? 'USD',
    payUsdEquiv: row.pay_usd_equiv ?? 0,
    headcount: row.headcount ?? 0,
    applicantCount,
    videoLengthSec: row.video_length_sec ?? 0,
    isRolling: row.is_rolling,
    daysLeft: daysLeft(row.deadline),
    productShipping: row.product_shipping,
    sampleRequired: row.sample_required,
    createdAt: row.published_at ?? row.created_at,
  };
}

// 게시 중인 공고 전체 (익명으로 읽는다. 관리자가 숨긴 공고는 RLS 가 걸러 준다).
// TODO(5단계 후반): 필터·정렬·페이지를 DB 쿼리로 내린다. 지금은 목업과 합쳐 같은 코드로 거르려고 한 번에 가져온다.
export async function readOpenJobs(options?: { orgId?: string }): Promise<JobSummary[]> {
  await connection();
  const base = createSupabasePublicClient()
    .from('jobs')
    .select(SUMMARY_SELECT)
    .eq('status', 'open')
    .order('published_at', { ascending: false })
    .limit(500);
  const { data } = await (options?.orgId ? base.eq('org_id', options.orgId) : base);
  const rows = (data ?? []) as unknown as SummaryRow[];
  const { applicants } = await countApplications(rows.map((row) => row.id));
  return rows.map((row) => toSummary(row, applicants.get(row.id) ?? 0));
}

const REFERENCE_HOSTS: [JobPlatform, string[]][] = [
  ['tiktok', ['tiktok.com']],
  ['instagram', ['instagram.com']],
  ['youtube', ['youtube.com', 'youtu.be']],
];

function toReferenceVideos(urls: string[]): ReferenceVideo[] {
  return urls.flatMap((url) => {
    try {
      const host = new URL(url).hostname.toLowerCase();
      const platform = REFERENCE_HOSTS.find(([, hosts]) =>
        hosts.some((item) => host === item || host.endsWith(`.${item}`)),
      )?.[0];
      return platform ? [{ platform, url }] : [];
    } catch {
      return [];
    }
  });
}

type QuestionRow = {
  id: string;
  kind: string;
  label: string;
  required: boolean;
  options: { id: string; label: string }[] | null;
};

function toQuestion(row: QuestionRow): JobQuestion {
  return {
    id: row.id,
    kind: row.kind as JobQuestionKind,
    label: row.label,
    required: row.required,
    options: row.options?.map((option) => option.label),
  };
}

// 공고 한 건 (로그인 세션으로 읽는다: 게시 중이면 누구나, 임시저장·마감은 그 브랜드 멤버 등 RLS 가 정한다).
export async function readJobById(id: string): Promise<JobDetail | null> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.from('jobs').select(DETAIL_SELECT).eq('id', id).maybeSingle();
  if (!data) return null;
  const row = data as unknown as SummaryRow & {
    status: JobDetail['status'];
    brief: string | null;
    content_lang: 'ko' | 'en' | null;
    reference_video_urls: string[];
    usage_rights: JobDetail['usageRights'] | null;
    video_count: number | null;
  };

  const [{ data: questions }, counts] = await Promise.all([
    supabase
      .from('job_questions')
      .select('id, kind, label, required, options')
      .eq('job_id', id)
      .order('sort_order')
      .order('created_at'),
    countApplications([id]),
  ]);

  return {
    ...toSummary(row, counts.applicants.get(id) ?? 0),
    status: row.status,
    contentLang: row.content_lang ?? 'ko',
    brief: row.brief ?? '',
    translation: null,
    referenceVideos: toReferenceVideos(row.reference_video_urls),
    usageRights: row.usage_rights ?? 'organic',
    videosPerCreator: row.video_count ?? 1,
    deadline: row.deadline,
    selectedCount: counts.selected.get(id) ?? 0,
    managerId: row.profiles?.account_type === 'manager' ? row.profiles.id : null,
    questions: ((questions ?? []) as unknown as QuestionRow[]).map(toQuestion),
  };
}

// 검색엔진용 기본 정보. 쿠키를 읽지 않아서 generateMetadata 에서 쓸 수 있다 (게시 중인 공고만).
export async function readJobMeta(id: string) {
  const { data } = await createSupabasePublicClient()
    .from('jobs')
    .select('title, organizations!inner(name)')
    .eq('id', id)
    .eq('status', 'open')
    .maybeSingle();
  if (!data) return null;
  const org = data.organizations as unknown as { name: string };
  return { title: data.title ?? '', orgName: org.name };
}

// 내 브랜드들의 게시 중·임시저장 공고 (로그인 세션, 멤버라서 RLS 가 허용).
export async function readStudioJobs(orgIds: string[]): Promise<StudioJobRow[]> {
  if (orgIds.length === 0) return [];
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from('jobs')
    .select(SUMMARY_SELECT + ', status')
    .in('org_id', orgIds)
    .in('status', ['open', 'draft', 'closed', 'filled'])
    .order('created_at', { ascending: false });
  const rows = (data ?? []) as unknown as (SummaryRow & {
    status: 'open' | 'draft' | 'closed' | 'filled';
  })[];
  const counts = await countApplications(rows.map((row) => row.id));
  return rows.map((row) => ({
    id: row.id,
    title: row.title ?? '',
    orgId: row.organizations.id,
    orgName: row.organizations.name,
    managerName:
      row.profiles?.account_type === 'manager' ? (row.profiles.display_name ?? null) : null,
    status: row.status === 'filled' ? 'closed' : row.status,
    headcount: row.headcount ?? 0,
    selectedCount: counts.selected.get(row.id) ?? 0,
    applicantCount: counts.applicants.get(row.id) ?? 0,
    deadline: row.status === 'open' ? row.deadline : null,
  }));
}
