import 'server-only';

import { createSupabaseAdminClient } from '@/shared/api/supabase/admin';

import type { AdminActionLog, DashboardFlow, DashboardRange } from '../model/dashboard';

const DAY_MS = 86_400_000;
const ACTION_LOG_LIMIT = 10;

const METHODS = {
  domain_email: 'domainEmail',
  business_registration: 'businessLicense',
  other_proof: 'other',
} as const;

function seoulDay(date: Date) {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

// 서울 기준 오늘 ("YYYY-MM-DD")
export function seoulToday() {
  return seoulDay(new Date());
}

// 기간의 시작 시각: 오늘 0시(서울)에서 오늘은 0일, 7일은 6일, 30일은 29일 전
function rangeStart(range: DashboardRange) {
  const back = range === 'today' ? 0 : range === '7d' ? 6 : 29;
  const midnight = new Date(`${seoulToday()}T00:00:00+09:00`);
  return new Date(midnight.getTime() - back * DAY_MS).toISOString();
}

// A1 흐름 숫자: 기간 중 새 가입(역할별) · 새 공고(임시저장 제외) · 새 지원 · 선정, 지금 열린 채팅방. 개인 정보 없이 개수만 센다.
export async function readDashboardFlow(range: DashboardRange): Promise<DashboardFlow> {
  const supabase = createSupabaseAdminClient();
  const since = rangeStart(range);
  const count = (result: { count: number | null }) => result.count ?? 0;
  const head = { count: 'exact', head: true } as const;
  // 관리자 계정은 가입자로 세지 않는다
  const { data: admins } = await supabase.from('admins').select('profile_id');
  const adminList = `(${(admins ?? []).map((item) => item.profile_id).join(',')})`;
  const signupsSince = (type: 'creator' | 'company' | 'manager') =>
    supabase
      .from('profiles')
      .select('id', head)
      .gte('created_at', since)
      .eq('account_type', type)
      .not('id', 'in', adminList);
  const [creator, company, manager, jobs, applications, selections, chats] = await Promise.all([
    signupsSince('creator'),
    signupsSince('company'),
    signupsSince('manager'),
    supabase.from('jobs').select('id', head).gte('created_at', since).neq('status', 'draft'),
    supabase.from('applications').select('id', head).gte('created_at', since),
    supabase
      .from('applications')
      .select('id', head)
      .gte('status_changed_at', since)
      .eq('status', 'selected'),
    supabase.from('conversations').select('id', head).eq('status', 'active'),
  ]);
  const signups = { creator: count(creator), company: count(company), manager: count(manager) };
  return {
    signups: { ...signups, total: signups.creator + signups.company + signups.manager },
    newJobs: count(jobs),
    newApplications: count(applications),
    selections: count(selections),
    openChatRooms: count(chats),
  };
}

// A1 최근 관리자 처리 기록: 감사 로그의 경고 · 정지 · 인증 승인 (최신순)
export async function readDashboardActions(): Promise<AdminActionLog[]> {
  const supabase = createSupabaseAdminClient();
  const { data } = await supabase
    .from('audit_logs')
    .select('id, action, target_id, detail, created_at')
    .in('action', [
      'user.warn',
      'user.suspend',
      'report.warn',
      'report.suspend',
      'verification.approve',
    ])
    .order('created_at', { ascending: false })
    .limit(ACTION_LOG_LIMIT);
  const rows = data ?? [];
  const detailOf = (row: (typeof rows)[number]) =>
    (row.detail ?? {}) as { note?: string; person_id?: string; org_id?: string };
  const reportIds = rows
    .filter((row) => row.action.startsWith('report.') && row.target_id)
    .map((row) => row.target_id as string);
  const personIds = rows.flatMap((row) => {
    const id = row.action.startsWith('user.') ? row.target_id : detailOf(row).person_id;
    return id ? [id] : [];
  });
  const requestIds = rows
    .filter((row) => row.action === 'verification.approve' && row.target_id)
    .map((row) => row.target_id as string);

  const [reports, people, requests] = await Promise.all([
    supabase.from('reports').select('id, resolution').in('id', reportIds),
    supabase.from('profiles').select('id, display_name').in('id', personIds),
    supabase
      .from('verification_requests')
      .select('id, methods, organizations(name)')
      .in('id', requestIds),
  ]);
  const notes = new Map((reports.data ?? []).map((item) => [item.id, item.resolution ?? '']));
  const names = new Map((people.data ?? []).map((item) => [item.id, item.display_name ?? '']));
  const requestMap = new Map((requests.data ?? []).map((item) => [item.id, item]));

  return rows.flatMap((row): AdminActionLog[] => {
    const base = { id: row.id, at: row.created_at };
    if (row.action === 'verification.approve') {
      const request = requestMap.get(row.target_id ?? '');
      const method = METHODS[(request?.methods[0] ?? 'other_proof') as keyof typeof METHODS];
      return [
        {
          ...base,
          kind: 'approveVerification',
          target: request?.organizations?.name ?? '',
          method,
        },
      ];
    }
    const isUserAction = row.action.startsWith('user.');
    const personId = isUserAction ? row.target_id : detailOf(row).person_id;
    const note = isUserAction ? detailOf(row).note : notes.get(row.target_id ?? '');
    return [
      {
        ...base,
        kind: row.action.endsWith('warn') ? 'warn' : 'suspend',
        target: names.get(personId ?? '') ?? '',
        note: note ?? '',
      },
    ];
  });
}
