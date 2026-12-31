import 'server-only';

import { connection } from 'next/server';
import { getLocale } from 'next-intl/server';

import { createSupabaseAdminClient } from '@/shared/api/supabase/admin';
import { createSupabasePublicClient } from '@/shared/api/supabase/public';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { getAvatarUrl } from '@/shared/api/uploads/avatar';

import { pickJobText } from '../lib/localizedJobText';

import type { StudioJobRow } from '../model/list';
import type { JobFilters } from '../model/filters';
import type {
  CurrencyCode,
  JobDetail,
  JobPlatform,
  JobQuestion,
  JobQuestionKind,
  JobModerationNotice,
  JobSummary,
  ReferenceVideo,
} from '../model/types';

const DAY = 24 * 60 * 60 * 1000;

const SUMMARY_SELECT = `id, title, title_en, title_ko, job_type, platforms, other_platforms, face_requirement, languages, countries,
  pay_type, pay_amount, currency, pay_usd_equiv, headcount, video_length_sec, is_rolling, deadline,
  product_shipping, sample_required, published_at, created_at, applicant_count, selected_count, status,
  organizations!inner(id, slug, name, logo_path, verification_status),
  profiles!jobs_posted_by_fkey(id, display_name, account_type, avatar_path)`;

const DETAIL_SELECT = `${SUMMARY_SELECT}, brief, brief_en, brief_ko, content_lang, reference_video_urls, usage_rights, usage_rights_detail, video_count, video_count_text, hidden_at, en_source, ko_source`;

type SummaryRow = {
  id: string;
  title: string | null;
  title_en: string | null;
  title_ko: string | null;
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
  applicant_count: number;
  selected_count: number;
  status: 'draft' | 'open' | 'closed' | 'filled';
  organizations: {
    id: string;
    slug: string;
    name: string;
    logo_path: string | null;
    verification_status: string;
  };
  profiles: {
    id: string;
    display_name: string | null;
    account_type: string | null;
    avatar_path: string | null;
  } | null;
};

function daysLeft(deadline: string | null) {
  if (!deadline) return null;
  return Math.max(0, Math.floor((new Date(deadline).getTime() - Date.now()) / DAY));
}

// 지원 수(취소·만료 제외)·선정 수는 applications 트리거가 고치는 jobs 컬럼이다. 지원서를 볼 수 없는 사람에게도 숫자만 보인다.
// 제목은 보는 사람 화면 언어의 버전 (없으면 다른 언어, pickJobText)
function toSummary(row: SummaryRow, locale: string): JobSummary {
  const org = row.organizations;
  const poster = row.profiles;
  return {
    id: row.id,
    title: pickJobText(row, locale).title,
    org: {
      id: org.id,
      slug: org.slug,
      name: org.name,
      logoUrl: getAvatarUrl(org.logo_path),
      isVerified: org.verification_status === 'verified',
    },
    managerName: poster?.account_type === 'manager' ? (poster.display_name ?? null) : null,
    photoUrl: getAvatarUrl(poster?.avatar_path) ?? getAvatarUrl(org.logo_path),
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
    applicantCount: row.applicant_count,
    videoLengthSec: row.video_length_sec ?? 0,
    isRolling: row.is_rolling,
    isClosed: row.status !== 'open',
    daysLeft: row.status === 'open' ? daysLeft(row.deadline) : null,
    productShipping: row.product_shipping,
    sampleRequired: row.sample_required,
    createdAt: row.published_at ?? row.created_at,
  };
}

// 한 브랜드의 게시 중 공고 (익명으로 읽는다. 관리자가 숨긴 공고는 RLS 가 걸러 준다).
export async function readOpenJobs(options: { orgId: string }): Promise<JobSummary[]> {
  await connection();
  const locale = await getLocale();
  const { data } = await createSupabasePublicClient()
    .from('jobs')
    .select(SUMMARY_SELECT)
    .eq('status', 'open')
    .eq('org_id', options.orgId)
    .order('published_at', { ascending: false })
    .limit(500);
  return ((data ?? []) as unknown as SummaryRow[]).map((row) => toSummary(row, locale));
}

// LIKE 의 와일드카드(% _)와 이스케이프 문자를 글자 그대로 찾게 한다.
function likePattern(keyword: string) {
  return `%${keyword.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
}

// or() 안의 값은 큰따옴표로 감싸고 \ 와 " 를 이스케이프한다 (PostgREST 문법).
function quoteForOr(value: string) {
  return `"${value.replace(/[\\"]/g, (char) => `\\${char}`)}"`;
}

// 검색어는 공고 제목(영어·한국어 버전)·브랜드 이름·담당 매니저 이름에서 찾는다. 익명은 RPC 를 못 쓰므로 브랜드·매니저 id 를 먼저 찾아 or 조건에 넣는다 (각 100개까지).
async function keywordCondition(keyword: string) {
  const pattern = likePattern(keyword);
  const supabase = createSupabasePublicClient();
  const [{ data: orgs }, { data: managers }] = await Promise.all([
    supabase.from('organizations').select('id').ilike('name', pattern).limit(100),
    supabase
      .from('profiles')
      .select('id')
      .eq('account_type', 'manager')
      .ilike('display_name', pattern)
      .limit(100),
  ]);
  return [
    `title_en.ilike.${quoteForOr(pattern)}`,
    `title_ko.ilike.${quoteForOr(pattern)}`,
    ...(orgs?.length ? [`org_id.in.(${orgs.map((org) => org.id).join(',')})`] : []),
    ...(managers?.length ? [`posted_by.in.(${managers.map((item) => item.id).join(',')})`] : []),
  ].join(',');
}

// 공고 찾기: 게시 중 공고와 마감 공고를 검색·필터·정렬해 앞에서부터 limit 개와 전체 개수를 돌려준다 (limit 0 이면 개수만).
// 마감 공고는 게시 중 공고 뒤에 둔다 (status 열거형 순서: open → closed → filled). 정렬 기준은 그 안에서 적용된다.
export async function searchOpenJobs(
  filters: JobFilters,
  limit: number,
): Promise<{ jobs: JobSummary[]; total: number }> {
  await connection();
  const locale = await getLocale();
  const keyword = filters.q.trim();
  const condition = keyword ? await keywordCondition(keyword) : null;

  let query = createSupabasePublicClient()
    .from('jobs')
    .select(SUMMARY_SELECT, { count: 'exact', head: limit === 0 })
    .in('status', ['open', 'closed', 'filled']);
  if (condition) query = query.or(condition);
  if (filters.types.length > 0) query = query.in('job_type', filters.types);
  if (filters.platforms.length > 0) query = query.overlaps('platforms', filters.platforms);
  if (filters.face) query = query.eq('face_requirement', filters.face);
  if (filters.language) query = query.contains('languages', [filters.language]);
  if (filters.country) query = query.contains('countries', [filters.country]);
  if (filters.payType) query = query.eq('pay_type', filters.payType);
  if (filters.hasShipping) query = query.eq('product_shipping', true);
  if (filters.sampleOptional) query = query.eq('sample_required', false);
  if (filters.verifiedOnly) query = query.eq('organizations.verification_status', 'verified');
  if (filters.rollingOnly) query = query.eq('is_rolling', true);

  query = query.order('status', { ascending: true });
  if (filters.sort === 'pay_desc') {
    query = query.order('pay_usd_equiv', { ascending: false, nullsFirst: false });
  } else if (filters.sort === 'deadline') {
    query = query.order('deadline', { ascending: true, nullsFirst: false });
  }
  query = query.order('published_at', { ascending: false }).order('id', { ascending: true });

  const { data, count } = await (limit > 0 ? query.range(0, limit - 1) : query);
  const rows = (data ?? []) as unknown as SummaryRow[];
  return { jobs: rows.map((row) => toSummary(row, locale)), total: count ?? 0 };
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

type ModerationRow = { job_id: string; edit_requested: boolean; message: string | null };

// 운영팀 처리 안내: 숨겼으면 숨김 사유, 아니면 수정 요청이 켜져 있으면 그 사유 (공고를 마감했으면 요청을 따른 것이라 안내하지 않는다). job_moderation 은 그 브랜드 멤버와 관리자만 읽힌다 (RLS)
function toModerationNotice(
  isHidden: boolean,
  isOpen: boolean,
  row: ModerationRow | undefined,
): JobModerationNotice | null {
  if (isHidden) return { kind: 'hidden', message: row?.message ?? '' };
  if (isOpen && row?.edit_requested) return { kind: 'editRequested', message: row.message ?? '' };
  return null;
}

// 보여 주는 글이 운영팀이 번역해 채운 것이면(그 언어 버전의 출처가 admin) 브랜드가 쓴 다른 언어 원문을 함께 돌려준다 ("원문 보기").
function toAdminOriginal(
  row: {
    title_en: string | null;
    brief_en: string | null;
    title_ko: string | null;
    brief_ko: string | null;
    en_source: 'brand' | 'admin' | null;
    ko_source: 'brand' | 'admin' | null;
  },
  shown: 'ko' | 'en',
): JobDetail['adminOriginal'] {
  const source = shown === 'ko' ? row.ko_source : row.en_source;
  if (source !== 'admin') return null;
  const lang = shown === 'ko' ? 'en' : 'ko';
  const title = (lang === 'en' ? row.title_en : row.title_ko)?.trim();
  if (!title) return null;
  return { lang, title, brief: (lang === 'en' ? row.brief_en : row.brief_ko) ?? '' };
}

// 공고 한 건 (로그인 세션으로 읽는다: 게시 중이면 누구나, 임시저장·마감은 그 브랜드 멤버 등 RLS 가 정한다).
export async function readJobById(id: string): Promise<JobDetail | null> {
  const supabase = await createSupabaseServerClient();
  const [{ data }, locale] = await Promise.all([
    supabase.from('jobs').select(DETAIL_SELECT).eq('id', id).maybeSingle(),
    getLocale(),
  ]);
  if (!data) return null;
  const row = data as unknown as SummaryRow & {
    status: JobDetail['status'];
    brief: string | null;
    brief_en: string | null;
    brief_ko: string | null;
    content_lang: 'ko' | 'en' | null;
    reference_video_urls: string[];
    usage_rights: JobDetail['usageRights'] | null;
    video_count: number | null;
    video_count_text: string | null;
    usage_rights_detail: { text?: string } | null;
    hidden_at: string | null;
    en_source: 'brand' | 'admin' | null;
    ko_source: 'brand' | 'admin' | null;
  };

  const [{ data: questions }, { data: moderation }] = await Promise.all([
    supabase
      .from('job_questions')
      .select('id, kind, label, required, options')
      .eq('job_id', id)
      .order('sort_order')
      .order('created_at'),
    supabase
      .from('job_moderation')
      .select('job_id, edit_requested, message')
      .eq('job_id', id)
      .maybeSingle(),
  ]);

  // 화면 언어의 버전, 없으면 다른 언어 버전
  const text = pickJobText(row, locale);
  return {
    ...toSummary(row, locale),
    status: row.status,
    isHidden: row.hidden_at !== null,
    moderation: toModerationNotice(
      row.hidden_at !== null,
      row.status === 'open',
      moderation ?? undefined,
    ),
    contentLang: text.lang,
    brief: text.brief,
    adminOriginal: toAdminOriginal(row, text.lang),
    translation: null,
    referenceVideos: toReferenceVideos(row.reference_video_urls),
    usageRights: row.usage_rights ?? 'organic',
    usageRightsText: row.usage_rights_detail?.text ?? null,
    videosPerCreator: row.video_count ?? 0,
    videosPerCreatorText: row.video_count_text,
    deadline: row.deadline,
    selectedCount: row.selected_count,
    managerId: row.profiles?.account_type === 'manager' ? row.profiles.id : null,
    questions: ((questions ?? []) as unknown as QuestionRow[]).map(toQuestion),
  };
}

// 운영팀이 숨긴 공고인지. 숨긴 공고는 RLS 로 보는 사람 대부분에게 행이 안 보여서(404 가 되므로) 숨김 여부만 따로 읽는다.
// 공고 내용은 읽지 않고, 다른 공고 id 를 알아내는 데 쓰이지 않는다.
export async function readJobIsHidden(id: string): Promise<boolean> {
  const { data } = await createSupabaseAdminClient()
    .from('jobs')
    .select('hidden_at')
    .eq('id', id)
    .maybeSingle();
  return data?.hidden_at != null;
}

// 검색엔진용 기본 정보. 쿠키를 읽지 않아서 generateMetadata 에서 쓸 수 있다 (게시 중인 공고만).
export async function readJobMeta(id: string, locale: string) {
  const { data } = await createSupabasePublicClient()
    .from('jobs')
    .select('title, brief, title_en, brief_en, title_ko, brief_ko, organizations!inner(name)')
    .eq('id', id)
    .eq('status', 'open')
    .maybeSingle();
  if (!data) return null;
  const org = data.organizations as unknown as { name: string };
  const text = pickJobText(data, locale);
  return { title: text.title, brief: text.brief, orgName: org.name };
}

// 내 브랜드들의 게시 중·임시저장 공고 (로그인 세션, 멤버라서 RLS 가 허용).
export async function readStudioJobs(orgIds: string[]): Promise<StudioJobRow[]> {
  if (orgIds.length === 0) return [];
  const supabase = await createSupabaseServerClient();
  const locale = await getLocale();
  const { data } = await supabase
    .from('jobs')
    .select(SUMMARY_SELECT + ', status, hidden_at')
    .in('org_id', orgIds)
    .in('status', ['open', 'draft', 'closed', 'filled'])
    .order('created_at', { ascending: false });
  const rows = (data ?? []) as unknown as (SummaryRow & {
    status: 'open' | 'draft' | 'closed' | 'filled';
    hidden_at: string | null;
  })[];
  const { data: moderation } = await supabase
    .from('job_moderation')
    .select('job_id, edit_requested, message')
    .in(
      'job_id',
      rows.map((row) => row.id),
    );
  const moderationOf = new Map((moderation ?? []).map((item) => [item.job_id, item]));
  return rows.map((row) => ({
    id: row.id,
    title: pickJobText(row, locale).title,
    orgId: row.organizations.id,
    orgName: row.organizations.name,
    managerName:
      row.profiles?.account_type === 'manager' ? (row.profiles.display_name ?? null) : null,
    status: row.status === 'filled' ? 'closed' : row.status,
    headcount: row.headcount ?? 0,
    selectedCount: row.selected_count,
    applicantCount: row.applicant_count,
    deadline: row.status === 'open' ? row.deadline : null,
    moderation: toModerationNotice(
      row.hidden_at !== null,
      row.status === 'open',
      moderationOf.get(row.id),
    ),
  }));
}
