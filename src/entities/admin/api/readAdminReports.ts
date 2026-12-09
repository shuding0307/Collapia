import 'server-only';

import { createSupabaseAdminClient } from '@/shared/api/supabase/admin';

import type {
  AdminReport,
  ReportAction,
  ReportEvidence,
  ReportReason,
  ReportTargetType,
} from '../model/reports';

type Role = 'creator' | 'company' | 'manager';

function toSeoulDay(iso: string) {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(iso));
}

const REASONS: Record<string, ReportReason> = {
  scam: 'fraud',
  external_contact: 'externalContact',
  external_payment: 'externalPayment',
  inappropriate: 'inappropriate',
  impersonation: 'impersonation',
  other: 'other',
  unpaid: 'unpaid',
  terms_mismatch: 'termsMismatch',
  content_misuse: 'contentMisuse',
};

const OUTCOMES: Record<string, ReportAction> = {
  dismiss: 'dismiss',
  warn: 'warn',
  suspend: 'suspend',
  hide_job: 'hideJob',
  hide_review: 'hideReview',
};

// 브랜드 쪽 대상: 이름은 브랜드, 경고·정지는 그 일을 한 계정이 받는다
const BRAND_TARGETS = new Set(['job', 'organization']);

// 신고된 내용은 해당 부분만 보여준다 (spec/admin A5). 메시지는 신고된 것과 그 앞 2개, 대화방은 신고 전 마지막 3개
const MESSAGE_CONTEXT = 3;
const EXCERPT_MAX = 300;

type ReportRow = {
  id: string;
  reporter_id: string;
  target_type: string;
  target_id: string;
  reason: string;
  detail: string | null;
  status: 'open' | 'resolved' | 'dismissed';
  outcome: string | null;
  resolution: string | null;
  resolved_at: string | null;
  created_at: string;
  profiles: { display_name: string | null; account_type: Role | null } | null;
};

type MessageRow = { sender_id: string | null; body: string | null };

function excerpt(text: string | null | undefined) {
  const value = (text ?? '').trim();
  return value.length > EXCERPT_MAX ? `${value.slice(0, EXCERPT_MAX)}…` : value;
}

// A5 신고 처리: 신고 목록 (최신순). 신고된 메시지·후기·대화 등 다른 사람의 내용을 읽어야 해서 service role 로 읽고,
// 부르는 쪽(관리자 화면)이 관리자인지 먼저 확인한다. 경고·정지 대상과 관련 공고는 DB 의 report_subjects 가 정한다.
export async function readAdminReports(filter?: { id: string }): Promise<AdminReport[]> {
  const supabase = createSupabaseAdminClient();
  let query = supabase
    .from('reports')
    .select(
      `id, reporter_id, target_type, target_id, reason, detail, status, outcome, resolution, resolved_at, created_at,
      profiles!reports_reporter_id_fkey(display_name, account_type)`,
    )
    .order('created_at', { ascending: false })
    .limit(500);
  if (filter) query = query.eq('id', filter.id);
  const { data } = await query;
  const rows = (data ?? []) as unknown as ReportRow[];
  if (rows.length === 0) return [];

  const { data: subjectRows } = await supabase.rpc('report_subjects', {
    p_report_ids: rows.map((row) => row.id),
  });
  const subjects = new Map(
    (subjectRows ?? []).map((item) => [
      item.report_id,
      { personId: item.person_id, jobId: item.job_id },
    ]),
  );
  const idsOf = (type: string) =>
    rows.filter((row) => row.target_type === type).map((row) => row.target_id);
  const { data: sampleRows } = await supabase.rpc('report_has_sample', {
    p_report_ids: rows.map((row) => row.id),
  });
  const withSample = new Set((sampleRows ?? []).map((item) => item.report_id));
  const personIds = [
    ...new Set([...subjects.values()].flatMap((item) => (item.personId ? [item.personId] : []))),
  ];
  const jobIds = [
    ...new Set([
      ...[...subjects.values()].flatMap((item) => (item.jobId ? [item.jobId] : [])),
      ...idsOf('job'),
    ]),
  ];

  const [people, warnings, jobs, orgs, reviews, collaborations, creators] = await Promise.all([
    supabase.from('profiles').select('id, display_name, account_type').in('id', personIds),
    supabase.from('user_warnings').select('profile_id').in('profile_id', personIds),
    supabase.from('jobs').select('id, title, brief, organizations(name, slug)').in('id', jobIds),
    supabase
      .from('organizations')
      .select('id, name, slug, description')
      .in('id', idsOf('organization')),
    supabase.from('reviews').select('id, rating, body').in('id', idsOf('review')),
    supabase
      .from('collaborations')
      .select('id, organizations(name, slug)')
      .in('id', idsOf('collaboration')),
    supabase.from('creator_profiles').select('profile_id, bio').in('profile_id', idsOf('user')),
  ]);

  const personMap = new Map((people.data ?? []).map((item) => [item.id, item]));
  const warningCounts = new Map<string, number>();
  for (const item of warnings.data ?? []) {
    warningCounts.set(item.profile_id, (warningCounts.get(item.profile_id) ?? 0) + 1);
  }
  const jobMap = new Map((jobs.data ?? []).map((item) => [item.id, item]));
  const orgMap = new Map((orgs.data ?? []).map((item) => [item.id, item]));
  const reviewMap = new Map((reviews.data ?? []).map((item) => [item.id, item]));
  const collabMap = new Map((collaborations.data ?? []).map((item) => [item.id, item]));
  const bioMap = new Map((creators.data ?? []).map((item) => [item.profile_id, item.bio]));

  // 메시지·대화방 신고는 신고마다 앞뒤 몇 개만 읽는다
  const messageEvidence = new Map<string, MessageRow[]>();
  await Promise.all(
    rows
      .filter((row) => row.target_type === 'message' || row.target_type === 'conversation')
      .map(async (row) => {
        let conversationId = row.target_id;
        let until = row.created_at;
        if (row.target_type === 'message') {
          const { data: message } = await supabase
            .from('messages')
            .select('conversation_id, created_at')
            .eq('id', row.target_id)
            .maybeSingle();
          if (!message) return;
          conversationId = message.conversation_id;
          until = message.created_at;
        }
        const { data: items } = await supabase
          .from('messages')
          .select('sender_id, body')
          .eq('conversation_id', conversationId)
          .eq('kind', 'user')
          .lte('created_at', until)
          .order('created_at', { ascending: false })
          .limit(MESSAGE_CONTEXT);
        messageEvidence.set(row.id, [...(items ?? [])].reverse());
      }),
  );

  return rows.map((row) => {
    const subject = subjects.get(row.id) ?? { personId: null, jobId: null };
    const person = subject.personId ? personMap.get(subject.personId) : undefined;
    const job = subject.jobId ? jobMap.get(subject.jobId) : undefined;
    const targetJob = row.target_type === 'job' ? jobMap.get(row.target_id) : undefined;
    const brand =
      row.target_type === 'organization'
        ? orgMap.get(row.target_id)
        : row.target_type === 'collaboration'
          ? collabMap.get(row.target_id)?.organizations
          : targetJob?.organizations;
    // 크리에이터가 협업 분쟁을 냈으면 대상은 브랜드
    const isBrandTarget =
      BRAND_TARGETS.has(row.target_type) ||
      (row.target_type === 'collaboration' && row.profiles?.account_type === 'creator');
    const personName = person?.display_name ?? '';

    let evidence: ReportEvidence;
    if (row.target_type === 'message' || row.target_type === 'conversation') {
      evidence = {
        kind: 'messages',
        items: (messageEvidence.get(row.id) ?? []).map((item) => ({
          from: item.sender_id === row.reporter_id ? 'reporter' : 'target',
          text: item.body ?? '',
        })),
      };
    } else if (row.target_type === 'review') {
      const review = reviewMap.get(row.target_id);
      evidence = { kind: 'review', rating: review?.rating ?? 0, text: review?.body ?? '' };
    } else if (row.target_type === 'job') {
      evidence = { kind: 'text', text: excerpt(targetJob?.brief) };
    } else if (row.target_type === 'organization') {
      evidence = { kind: 'text', text: excerpt(orgMap.get(row.target_id)?.description) };
    } else if (row.target_type === 'user') {
      evidence = { kind: 'text', text: excerpt(bioMap.get(row.target_id)) };
    } else {
      evidence = { kind: 'text', text: job?.title ?? '' };
    }

    const isOpen = row.status === 'open';
    return {
      id: row.id,
      kind: row.target_type === 'collaboration' ? 'dispute' : 'report',
      targetType: (row.target_type === 'organization'
        ? 'brand'
        : row.target_type) as ReportTargetType,
      reason: REASONS[row.reason] ?? 'other',
      reporter: {
        name: row.profiles?.display_name ?? '',
        role: row.profiles?.account_type ?? 'creator',
      },
      target: {
        name:
          isBrandTarget && brand
            ? personName
              ? `${brand.name} (${personName})`
              : brand.name
            : personName,
        role: isBrandTarget ? 'brand' : (person?.account_type ?? null),
        warningCount: subject.personId ? (warningCounts.get(subject.personId) ?? 0) : null,
        href: isBrandTarget && brand ? `/brands/${brand.slug}` : null,
        hasAccount: subject.personId !== null,
      },
      relatedJob: job?.title ?? null,
      reportedOn: toSeoulDay(row.created_at),
      details: row.detail ?? '',
      evidence,
      hasSample: withSample.has(row.id),
      status: row.status,
      outcome: isOpen || !row.outcome ? null : (OUTCOMES[row.outcome] ?? null),
      resolution: row.resolution,
      resolvedOn: row.resolved_at ? toSeoulDay(row.resolved_at) : null,
    } satisfies AdminReport;
  });
}
