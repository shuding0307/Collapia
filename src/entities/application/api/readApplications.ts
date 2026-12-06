import 'server-only';

import { createSupabaseServerClient } from '@/shared/api/supabase/server';

import type { ApplicationStatus, MyApplicationCard } from '../model/types';
import type { MyApplicationForJob } from './getMyApplicationForJob.query';

const day = (iso: string) => iso.slice(0, 10);
const ENDED: ApplicationStatus[] = ['rejected', 'withdrawn', 'expired'];

const JOB_EMBED =
  'jobs!inner(id, title, organizations!inner(id, name), profiles!jobs_posted_by_fkey(display_name, account_type))';

type JobEmbed = {
  id: string;
  title: string | null;
  organizations: { id: string; name: string };
  profiles: { display_name: string | null; account_type: string | null } | null;
};

const managerName = (job: JobEmbed) =>
  job.profiles?.account_type === 'manager' ? (job.profiles.display_name ?? null) : null;

// 이 공고에 내가 낸 지원의 상태 (공고 상세의 "이미 지원함", 지원하기 화면의 막기). 취소·만료가 아닌 가장 최근 지원 하나.
export async function readMyApplicationForJob(
  userId: string,
  jobId: string,
): Promise<MyApplicationForJob | null> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from('applications')
    .select('status')
    .eq('job_id', jobId)
    .eq('creator_id', userId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  return data ? { status: data.status } : null;
}

// 12 내 지원 현황: 내가 낸 지원 + 회사가 보낸 제안(수락 전). 채팅방은 회사가 직접 걸어 열렸을 때만 연결된다 (ADR-0020).
export async function readMyApplications(userId: string): Promise<MyApplicationCard[]> {
  const supabase = await createSupabaseServerClient();
  const [applications, offers, conversations] = await Promise.all([
    supabase
      .from('applications')
      .select(
        `id, job_id, status, created_at, status_changed_at, rejection_reason_code, rejection_reason, ${JOB_EMBED}`,
      )
      .eq('creator_id', userId)
      .order('created_at', { ascending: false }),
    supabase
      .from('offers')
      .select(`id, job_id, message, created_at, ${JOB_EMBED}`)
      .eq('creator_id', userId)
      .eq('status', 'pending')
      .order('created_at', { ascending: false }),
    supabase
      .from('conversations')
      .select('id, org_id')
      .eq('creator_id', userId)
      .eq('status', 'active'),
  ]);

  const appRows = applications.data ?? [];
  const ids = appRows.map((row) => row.id);
  const [samples, collaborations] = ids.length
    ? await Promise.all([
        supabase
          .from('application_samples')
          .select('application_id, delete_after')
          .in('application_id', ids),
        supabase.from('collaborations').select('id, application_id').in('application_id', ids),
      ])
    : [{ data: [] }, { data: [] }];

  const roomByOrg = new Map((conversations.data ?? []).map((row) => [row.org_id, row.id]));
  const deleteOn = new Map<string, string>();
  for (const sample of samples.data ?? []) {
    if (!sample.delete_after) continue;
    const current = deleteOn.get(sample.application_id);
    if (!current || sample.delete_after < current)
      deleteOn.set(sample.application_id, sample.delete_after);
  }
  const collaborationByApplication = new Map(
    (collaborations.data ?? []).map((row) => [row.application_id, row.id]),
  );

  const applicationCards = appRows.map((row): MyApplicationCard => {
    const job = row.jobs as unknown as JobEmbed;
    const isEnded = ENDED.includes(row.status);
    return {
      kind: 'application',
      id: row.id,
      jobId: row.job_id,
      jobTitle: job.title ?? '',
      orgName: job.organizations.name,
      managerName: managerName(job),
      conversationId: roomByOrg.get(job.organizations.id) ?? null,
      status: row.status,
      appliedOn: day(row.created_at),
      endedOn: isEnded ? day(row.status_changed_at) : null,
      sampleDeleteOn: isEnded && deleteOn.has(row.id) ? day(deleteOn.get(row.id) ?? '') : null,
      rejection: row.rejection_reason_code
        ? { code: row.rejection_reason_code, note: row.rejection_reason }
        : null,
      collaborationId: collaborationByApplication.get(row.id) ?? null,
    };
  });

  const offerCards = (offers.data ?? []).map((row): MyApplicationCard => {
    const job = row.jobs as unknown as JobEmbed;
    return {
      kind: 'offer',
      id: row.id,
      jobId: row.job_id,
      jobTitle: job.title ?? '',
      orgName: job.organizations.name,
      managerName: managerName(job),
      conversationId: roomByOrg.get(job.organizations.id) ?? null,
      offeredOn: day(row.created_at),
      message: row.message,
    };
  });

  return [...applicationCards, ...offerCards];
}
