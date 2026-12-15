import 'server-only';

import { createSupabaseAdminClient } from '@/shared/api/supabase/admin';

import {
  briefExcerpt,
  detectJobFlags,
  type AdminJob,
  type AdminJobStatus,
  type AdminJobType,
  type JobReviewFlag,
} from '../model/jobModeration';

function toSeoulDay(iso: string) {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(iso));
}

type Row = {
  id: string;
  title: string | null;
  brief: string | null;
  title_en: string | null;
  brief_en: string | null;
  en_source: 'brand' | 'admin' | null;
  title_ko: string | null;
  brief_ko: string | null;
  ko_source: 'brand' | 'admin' | null;
  status: 'draft' | 'open' | 'closed' | 'filled';
  hidden_at: string | null;
  job_type: string | null;
  pay_type: 'per_video' | 'fixed' | null;
  pay_amount: number | null;
  currency: AdminJob['currency'] | null;
  applicant_count: number;
  deadline: string | null;
  is_rolling: boolean;
  created_at: string;
  organizations: { name: string; verification_status: string } | null;
  profiles: { display_name: string | null; account_type: string | null } | null;
};

function statusOf(row: Row): AdminJobStatus {
  if (row.status === 'draft') return 'draft';
  if (row.hidden_at) return 'hidden';
  return row.status === 'open' ? 'open' : 'closed';
}

// A3 공고 관리: 공고 목록 (최신순). 임시저장까지 모든 공고를 읽어야 해서 service role 로 읽고, 부르는 쪽(관리자 화면)이 관리자인지 먼저 확인한다.
// 검토 사유는 읽을 때 계산한다 (제목·브리프의 연락처, 보수 0원, 문제 없음 처리 뒤 접수된 신고). 처리 사유·수정 요청은 job_moderation.
export async function readAdminJobs(filter?: { id: string }): Promise<AdminJob[]> {
  const supabase = createSupabaseAdminClient();
  let query = supabase
    .from('jobs')
    .select(
      `id, title, brief, title_en, brief_en, en_source, title_ko, brief_ko, ko_source, status, hidden_at, job_type, pay_type, pay_amount, currency, applicant_count, deadline, is_rolling, created_at,
      organizations(name, verification_status),
      profiles!jobs_posted_by_fkey(display_name, account_type)`,
    )
    .order('created_at', { ascending: false })
    .limit(500);
  if (filter) query = query.eq('id', filter.id);
  const { data } = await query;
  const rows = (data ?? []) as unknown as Row[];
  if (rows.length === 0) return [];

  const ids = rows.map((row) => row.id);
  const [moderation, reports] = await Promise.all([
    supabase
      .from('job_moderation')
      .select('job_id, review_cleared_at, edit_requested, message, decided_at')
      .in('job_id', ids),
    supabase
      .from('reports')
      .select('target_id, created_at')
      .eq('target_type', 'job')
      .eq('status', 'open')
      .in('target_id', ids),
  ]);
  const moderationOf = new Map((moderation.data ?? []).map((item) => [item.job_id, item]));

  return rows.map((row): AdminJob => {
    const status = statusOf(row);
    const decision = moderationOf.get(row.id);
    const cleared = decision?.review_cleared_at ?? null;
    const reportCount = (reports.data ?? []).filter(
      (report) => report.target_id === row.id && (!cleared || report.created_at > cleared),
    ).length;
    const brief = row.brief ?? '';
    const flags: JobReviewFlag[] = [
      ...(cleared
        ? []
        : detectJobFlags(
            [row.title_en, row.brief_en, row.title_ko, row.brief_ko, row.title, brief]
              .filter(Boolean)
              .join('\n'),
            row.pay_amount ?? 0,
          )),
      ...(reportCount > 0 ? (['reported'] as const) : []),
    ];
    return {
      id: row.id,
      title: row.title ?? '',
      href: status === 'open' || status === 'closed' ? `/jobs/${row.id}` : null,
      brandName: row.organizations?.name ?? '',
      brandVerified: row.organizations?.verification_status === 'verified',
      registrant: {
        name: row.profiles?.display_name ?? '',
        role: row.profiles?.account_type === 'manager' ? 'manager' : 'company',
      },
      jobType: (row.job_type ?? 'single_ugc') as AdminJobType,
      payType: row.pay_type ?? 'fixed',
      payAmount: row.pay_amount ?? 0,
      currency: row.currency ?? 'USD',
      applicantCount: row.applicant_count,
      deadline: row.is_rolling || !row.deadline ? null : toSeoulDay(row.deadline),
      createdOn: toSeoulDay(row.created_at),
      status,
      reviewFlags: status === 'draft' ? [] : flags,
      reportCount,
      briefPreview: status === 'draft' ? '' : briefExcerpt(brief),
      versions: {
        en:
          row.title_en && row.en_source
            ? { title: row.title_en, brief: row.brief_en ?? '', source: row.en_source }
            : null,
        ko:
          row.title_ko && row.ko_source
            ? { title: row.title_ko, brief: row.brief_ko ?? '', source: row.ko_source }
            : null,
      },
      isEditRequested: decision?.edit_requested ?? false,
      message: decision?.message ?? null,
      decidedOn: decision?.decided_at ? toSeoulDay(decision.decided_at) : null,
    };
  });
}
