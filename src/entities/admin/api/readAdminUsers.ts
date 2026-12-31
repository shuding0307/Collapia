import 'server-only';

import { createSupabaseAdminClient } from '@/shared/api/supabase/admin';

import type {
  AdminUser,
  AdminUserKind,
  ModerationEntry,
  SignupPath,
  UserVerification,
} from '../model/users';

type MethodKey = 'domainEmail' | 'businessLicense' | 'brandInvite' | 'other';

const METHODS: Record<string, MethodKey> = {
  domain_email: 'domainEmail',
  business_registration: 'businessLicense',
  brand_invite: 'brandInvite',
  other_proof: 'other',
};

const PATHS: Record<string, SignupPath> = { google: 'google', kakao: 'kakao' };

const LIST_LIMIT = 500;

function toSeoulDay(iso: string) {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(iso));
}

// 이메일은 앞부분만 보이고 도메인 이름은 가린다: mark@snacko.com → mark@●●●.com
export function maskEmail(email: string | null) {
  if (!email) return '';
  const [local, domain = ''] = email.split('@');
  const tld = domain.includes('.') ? domain.slice(domain.lastIndexOf('.')) : '';
  return `${local}@●●●${tld}`;
}

type Entry = { sortAt: string; entry: ModerationEntry };

// A4 회원 관리: 회원 목록 (최신 가입순, 관리자 계정 제외). 이메일·가입 경로·활동 수는 service role 전용 함수가 읽고,
// 부르는 쪽(관리자 화면)이 관리자인지 먼저 확인한다. 이메일은 가려서 내려보내고 열람은 reveal_user_contact 로만 한다.
export async function readAdminUsers(filter?: { id: string }): Promise<AdminUser[]> {
  const supabase = createSupabaseAdminClient();
  const [{ data: admins }, { data: rows }] = await Promise.all([
    supabase.from('admins').select('profile_id'),
    (() => {
      const query = supabase
        .from('profiles')
        .select('id, display_name, account_type, status, suspended_until, created_at, onboarded_at')
        .order('created_at', { ascending: false })
        .limit(LIST_LIMIT);
      return filter ? query.eq('id', filter.id) : query;
    })(),
  ]);
  const adminIds = new Set((admins ?? []).map((item) => item.profile_id));
  const profiles = (rows ?? []).filter((row) => !adminIds.has(row.id));
  if (profiles.length === 0) return [];
  const ids = profiles.map((item) => item.id);

  const [facts, warnings, members, audits, reportAudits, approvals, handles] = await Promise.all([
    supabase.rpc('admin_user_facts', { p_user_ids: ids }),
    supabase
      .from('user_warnings')
      .select('profile_id, reason, issued_by, created_at')
      .in('profile_id', ids),
    supabase
      .from('org_members')
      .select(
        'profile_id, organizations(id, name, slug, verification_status, verification_requests(status, methods, updated_at))',
      )
      .in('profile_id', ids)
      .eq('status', 'active'),
    supabase
      .from('audit_logs')
      .select('actor_id, action, target_id, detail, created_at')
      .in('target_id', ids)
      .in('action', ['user.suspend', 'user.unsuspend', 'user.revoke_verification']),
    supabase
      .from('audit_logs')
      .select('actor_id, target_id, detail, created_at')
      .eq('action', 'report.suspend')
      .in('detail->>person_id', ids),
    supabase
      .from('verification_requests')
      .select('submitted_by, methods, updated_at, organizations(name)')
      .in('submitted_by', ids)
      .eq('status', 'approved'),
    supabase.from('creator_profiles').select('profile_id, handle').in('profile_id', ids),
  ]);

  const reportIds = (reportAudits.data ?? []).flatMap((item) =>
    item.target_id ? [item.target_id] : [],
  );
  const [reportNotes, managers] = await Promise.all([
    supabase.from('reports').select('id, resolution').in('id', reportIds),
    supabase.from('manager_profiles').select('profile_id, agency_name').in('profile_id', ids),
  ]);
  const actorIds = [
    ...new Set(
      [
        ...(warnings.data ?? []).map((item) => item.issued_by),
        ...(audits.data ?? []).map((item) => item.actor_id),
        ...(reportAudits.data ?? []).map((item) => item.actor_id),
      ].filter((item): item is string => !!item),
    ),
  ];
  const { data: actors } = await supabase
    .from('profiles')
    .select('id, display_name')
    .in('id', actorIds);
  const actorName = (id: string | null) =>
    (id ? actors?.find((item) => item.id === id)?.display_name : null) ?? '';

  const factMap = new Map((facts.data ?? []).map((item) => [item.user_id, item]));
  const handleMap = new Map((handles.data ?? []).map((item) => [item.profile_id, item.handle]));
  const agencyMap = new Map(
    (managers.data ?? []).map((item) => [item.profile_id, item.agency_name]),
  );
  const noteMap = new Map((reportNotes.data ?? []).map((item) => [item.id, item.resolution ?? '']));

  return profiles.map((profile) => {
    const fact = factMap.get(profile.id);
    const kind = (profile.account_type ?? 'creator') as AdminUserKind;
    const orgs = (members.data ?? [])
      .filter((item) => item.profile_id === profile.id)
      .flatMap((item) => (item.organizations ? [item.organizations] : []));
    const verifiedOrg = orgs.find((org) => org.verification_status === 'verified');
    const pendingOrg = orgs.find((org) => org.verification_status === 'pending');
    const approvedRequest = verifiedOrg?.verification_requests
      ?.filter((request) => request.status === 'approved')
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at))[0];
    const verification: UserVerification = verifiedOrg
      ? {
          state: 'verified',
          brandName: verifiedOrg.name,
          method: METHODS[approvedRequest?.methods[0] ?? ''] ?? 'other',
        }
      : pendingOrg
        ? { state: 'reviewing' }
        : { state: 'none' };

    const entries: Entry[] = [
      ...(warnings.data ?? [])
        .filter((item) => item.profile_id === profile.id)
        .map((item) => ({
          sortAt: item.created_at,
          entry: {
            id: `warn-${item.created_at}`,
            at: toSeoulDay(item.created_at),
            by: actorName(item.issued_by),
            kind: 'warn' as const,
            note: item.reason,
          },
        })),
      ...(audits.data ?? [])
        .filter((item) => item.target_id === profile.id)
        .map((item): Entry => {
          const detail = (item.detail ?? {}) as { note?: string; suspend_days?: number };
          const base = {
            id: `${item.action}-${item.created_at}`,
            at: toSeoulDay(item.created_at),
            by: actorName(item.actor_id),
          };
          if (item.action === 'user.suspend') {
            const until = detail.suspend_days
              ? toSeoulDay(
                  new Date(
                    Date.parse(item.created_at) + detail.suspend_days * 86_400_000,
                  ).toISOString(),
                )
              : null;
            return {
              sortAt: item.created_at,
              entry: { ...base, kind: 'suspend', note: detail.note ?? '', until },
            };
          }
          if (item.action === 'user.unsuspend') {
            return { sortAt: item.created_at, entry: { ...base, kind: 'unsuspend' } };
          }
          return {
            sortAt: item.created_at,
            entry: { ...base, kind: 'revokeVerification', note: detail.note ?? '' },
          };
        }),
      ...(reportAudits.data ?? [])
        .filter((item) => (item.detail as { person_id?: string } | null)?.person_id === profile.id)
        .map((item): Entry => {
          const days = (item.detail as { suspend_days?: number }).suspend_days;
          return {
            sortAt: item.created_at,
            entry: {
              id: `report-suspend-${item.created_at}`,
              at: toSeoulDay(item.created_at),
              by: actorName(item.actor_id),
              kind: 'suspend',
              note: noteMap.get(item.target_id ?? '') ?? '',
              until: days
                ? toSeoulDay(
                    new Date(Date.parse(item.created_at) + days * 86_400_000).toISOString(),
                  )
                : null,
            },
          };
        }),
      ...(approvals.data ?? [])
        .filter((item) => item.submitted_by === profile.id)
        .map((item): Entry => ({
          sortAt: item.updated_at,
          entry: {
            id: `approved-${item.updated_at}`,
            at: toSeoulDay(item.updated_at),
            by: '',
            kind: 'verificationApproved',
            brandName: item.organizations?.name ?? '',
            method: METHODS[item.methods[0] ?? ''] ?? 'other',
          },
        })),
    ].sort((a, b) => b.sortAt.localeCompare(a.sortAt));

    const profileHref =
      kind === 'creator'
        ? handleMap.has(profile.id)
          ? `/creators/${handleMap.get(profile.id)}`
          : null
        : kind === 'company'
          ? (verifiedOrg ?? orgs[0])
            ? `/brands/${(verifiedOrg ?? orgs[0])?.slug}`
            : null
          : `/managers/${profile.id}`;

    return {
      id: profile.id,
      name: profile.display_name ?? '',
      onboarded: profile.onboarded_at !== null,
      kind,
      affiliation:
        kind === 'manager'
          ? (agencyMap.get(profile.id) ?? orgs[0]?.name ?? null)
          : (orgs[0]?.name ?? null),
      emailMasked: maskEmail(fact?.email ?? null),
      signupPath: PATHS[fact?.provider ?? ''] ?? 'email',
      joinedOn: toSeoulDay(profile.created_at),
      verification,
      activity: {
        jobs: fact?.jobs ?? 0,
        drafts: fact?.drafts ?? 0,
        applications: fact?.applications ?? 0,
        selections: fact?.selections ?? 0,
        chatRooms: fact?.chat_rooms ?? 0,
        reportsReceived: fact?.reports_received ?? 0,
      },
      warningCount: (warnings.data ?? []).filter((item) => item.profile_id === profile.id).length,
      status: profile.status === 'suspended' ? 'suspended' : 'active',
      suspendedUntil: profile.suspended_until ? toSeoulDay(profile.suspended_until) : null,
      history: entries.map((item) => item.entry),
      profileHref,
    } satisfies AdminUser;
  });
}
