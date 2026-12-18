import 'server-only';

import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { REVIEWS_ENABLED } from '@/shared/config/features';

import type { AppNotification, NotificationType } from '../model/types';

// 후기를 숨긴 동안(MVP 이후)에는 협업 종료 때 DB 가 보내는 후기 요청·공개 알림도 보여주지 않는다
const HIDDEN_TYPE_PATTERN = REVIEWS_ENABLED ? null : 'review.%';

// 알림 센터에 보여줄 최근 알림 수 (헤더 종 드롭다운은 부르는 쪽이 더 적게 정한다)
const NOTIFICATION_LIMIT = 50;

// DB 이벤트 type → 화면 문구 키 (NOTIFICATIONS.md 2장). 모르는 type 은 generic 으로 보여준다.
const TYPE_KEYS: Record<string, NotificationType> = {
  'agreement.requested': 'agreementRequested',
  'agreement.accepted': 'agreementAccepted',
  'agreement.declined': 'agreementDeclined',
  'agreement.expired': 'agreementExpired',
  'agreement.change_proposed': 'agreementChangeProposed',
  'agreement.change_accepted': 'agreementChangeAccepted',
  'agreement.change_declined': 'agreementChangeDeclined',
  'application.received': 'applicationReceived',
  'application.selected': 'applicationSelected',
  'application.status_changed': 'applicationStatusChanged',
  'application.rejected': 'applicationRejected',
  // 예전 선정 알림 (조건 확인 단계 전)
  'warmup.assigned': 'applicationSelected',
  'chat.started': 'chatStarted',
  'chat_request.received': 'chatRequestReceived',
  'chat_request.accepted': 'chatRequestAccepted',
  'collaboration.activated': 'collaborationActivated',
  'job.closed': 'jobClosed',
  'application.expired': 'applicationExpired',
  'application.sample_purged': 'applicationSamplePurged',
  'job.edit_requested': 'jobEditRequested',
  'job.hidden': 'jobHidden',
  'job.deleted': 'jobDeleted',
  'job.taken_down': 'jobTakenDown',
  'job.headcount_filled': 'jobHeadcountFilled',
  'job.deadline_soon': 'jobDeadlineSoon',
  'member.accepted': 'memberAccepted',
  'member.requested': 'memberRequested',
  'offer.received': 'offerReceived',
  'offer.declined': 'offerDeclined',
  'review.requested': 'reviewRequested',
  'review.published': 'reviewPublished',
  'warmup.submitted': 'warmupSubmitted',
  'warmup.revision_requested': 'warmupRevisionRequested',
  'verification.approved': 'verificationApproved',
  'verification.rejected': 'verificationRejected',
  'verification.needs_info': 'verificationNeedsInfo',
  'verification.revoked': 'verificationRevoked',
  'org.invite_received': 'orgInviteReceived',
  'feedback.replied': 'feedbackReplied',
  'report.resolved': 'reportResolved',
  'account.warned': 'accountWarned',
  'account.suspended': 'accountSuspended',
};

type Payload = {
  job_id?: string;
  collaboration_id?: string;
  org_id?: string;
  conversation_id?: string;
  /** 합류·연결을 요청한 사람의 이름 */
  name?: string;
  /** 신고 처리 결과로 신고자에게 보이는 관리자 메모 */
  note?: string;
  /** 지워진 공고처럼 이름을 다시 찾을 수 없을 때 알림에 담아 둔 제목 */
  title?: string;
};

type NotificationRow = {
  id: string;
  type: string;
  link: string | null;
  payload: unknown;
  read_at: string | null;
  created_at: string;
};

type Names = {
  jobs: Map<string, string>;
  orgs: Map<string, string>;
  collaborations: Map<string, { brand: string; creator: string; job: string; creatorId: string }>;
  conversations: Map<string, { brand: string; creator: string }>;
};

function toSeoulMinute(iso: string) {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
    .format(new Date(iso))
    .replace(' ', 'T');
}

const unique = (values: (string | undefined)[]) => [
  ...new Set(values.filter((value): value is string => !!value)),
];

// payload 의 id 들로 문구에 넣을 이름(브랜드·공고·크리에이터)을 한 번에 읽는다. RLS 로 받는 사람이 볼 수 있는 것만 읽힌다.
async function readNames(payloads: Payload[]): Promise<Names> {
  const supabase = await createSupabaseServerClient();
  const collaborationIds = unique(payloads.map((item) => item.collaboration_id));
  const conversationIds = unique(payloads.map((item) => item.conversation_id));
  const [jobs, orgs, collaborations, conversations] = await Promise.all([
    supabase
      .from('jobs')
      .select('id, title')
      .in('id', unique(payloads.map((item) => item.job_id))),
    supabase
      .from('organizations')
      .select('id, name')
      .in('id', unique(payloads.map((item) => item.org_id))),
    collaborationIds.length
      ? supabase
          .from('collaborations')
          .select(
            'id, creator_id, jobs(title), organizations(name), creator_profiles(handle, profiles!creator_profiles_profile_id_fkey(display_name))',
          )
          .in('id', collaborationIds)
      : Promise.resolve({ data: [] }),
    conversationIds.length
      ? supabase
          .from('conversations')
          .select(
            'id, organizations(name), creator_profiles(handle, profiles!creator_profiles_profile_id_fkey(display_name))',
          )
          .in('id', conversationIds)
      : Promise.resolve({ data: [] }),
  ]);
  type Creator = { handle: string; profiles: { display_name: string | null } | null } | null;
  const creatorName = (creator: Creator) =>
    creator?.profiles?.display_name ?? creator?.handle ?? '';
  return {
    jobs: new Map((jobs.data ?? []).map((row) => [row.id, row.title ?? ''])),
    orgs: new Map((orgs.data ?? []).map((row) => [row.id, row.name])),
    collaborations: new Map(
      (
        (collaborations.data ?? []) as unknown as {
          id: string;
          creator_id: string;
          jobs: { title: string | null } | null;
          organizations: { name: string } | null;
          creator_profiles: Creator;
        }[]
      ).map((row) => [
        row.id,
        {
          brand: row.organizations?.name ?? '',
          creator: creatorName(row.creator_profiles),
          job: row.jobs?.title ?? '',
          creatorId: row.creator_id,
        },
      ]),
    ),
    conversations: new Map(
      (
        (conversations.data ?? []) as unknown as {
          id: string;
          organizations: { name: string } | null;
          creator_profiles: Creator;
        }[]
      ).map((row) => [
        row.id,
        { brand: row.organizations?.name ?? '', creator: creatorName(row.creator_profiles) },
      ]),
    ),
  };
}

// 링크가 없거나 없는 경로를 가리키는 알림을 갈 곳으로 바로잡는다
function linkOf(row: NotificationRow, payload: Payload, names: Names, viewerId: string) {
  // 크리에이터가 받은 제안은 내 지원 현황에서 본다 (/me/offers 화면은 없다)
  if (row.link === '/me/offers') return '/me/applications';
  if (row.link) return row.link;
  if (row.type === 'review.published' && payload.collaboration_id) {
    const collaboration = names.collaborations.get(payload.collaboration_id);
    return collaboration?.creatorId === viewerId
      ? `/me/collaborations/${payload.collaboration_id}`
      : `/studio/creators/${payload.collaboration_id}`;
  }
  if (row.type === 'offer.declined') return '/studio/jobs';
  if (row.type === 'member.accepted') return '/me/brands';
  return '/me/notifications';
}

function toNotification(row: NotificationRow, names: Names, viewerId: string): AppNotification {
  const payload = (row.payload ?? {}) as Payload;
  const collaboration = payload.collaboration_id
    ? names.collaborations.get(payload.collaboration_id)
    : undefined;
  const conversation = payload.conversation_id
    ? names.conversations.get(payload.conversation_id)
    : undefined;
  return {
    id: row.id,
    type: TYPE_KEYS[row.type] ?? 'generic',
    createdAt: toSeoulMinute(row.created_at),
    isRead: row.read_at !== null,
    link: linkOf(row, payload, names, viewerId),
    params: {
      brand:
        (payload.org_id ? names.orgs.get(payload.org_id) : undefined) ??
        collaboration?.brand ??
        conversation?.brand ??
        '',
      job:
        (payload.job_id ? names.jobs.get(payload.job_id) : undefined) ??
        collaboration?.job ??
        payload.title ??
        '',
      name: collaboration?.creator ?? conversation?.creator ?? payload.name ?? '',
      note: payload.note ?? '',
    },
  };
}

// 내 최근 알림 (최신순). RLS 로 본인 알림만 읽힌다.
export async function readNotifications(
  viewerId: string,
  limit = NOTIFICATION_LIMIT,
): Promise<AppNotification[]> {
  const supabase = await createSupabaseServerClient();
  let query = supabase
    .from('notifications')
    .select('id, type, link, payload, read_at, created_at')
    .eq('user_id', viewerId);
  if (HIDDEN_TYPE_PATTERN) query = query.not('type', 'like', HIDDEN_TYPE_PATTERN);
  const { data } = await query.order('created_at', { ascending: false }).limit(limit);
  const rows = (data ?? []) as NotificationRow[];
  if (rows.length === 0) return [];
  const names = await readNames(rows.map((row) => (row.payload ?? {}) as Payload));
  return rows.map((row) => toNotification(row, names, viewerId));
}

// 실시간으로 받은 알림 하나
export async function readNotification(
  id: string,
  viewerId: string,
): Promise<AppNotification | null> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from('notifications')
    .select('id, type, link, payload, read_at, created_at')
    .eq('id', id)
    .eq('user_id', viewerId)
    .maybeSingle();
  if (!data) return null;
  const row = data as NotificationRow;
  if (!REVIEWS_ENABLED && row.type.startsWith('review.')) return null;
  const names = await readNames([(row.payload ?? {}) as Payload]);
  return toNotification(row, names, viewerId);
}

// 안 읽은 알림 수만 (헤더 종 배지). 목록은 종을 열 때 읽는다.
export async function countUnreadNotifications(viewerId: string): Promise<number> {
  const supabase = await createSupabaseServerClient();
  let query = supabase
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', viewerId)
    .is('read_at', null);
  if (HIDDEN_TYPE_PATTERN) query = query.not('type', 'like', HIDDEN_TYPE_PATTERN);
  const { count } = await query;
  return count ?? 0;
}
