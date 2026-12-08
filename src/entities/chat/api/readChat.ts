import 'server-only';

import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { chatFileTypeOf } from '@/shared/api/uploads/chatAttachment';
import { signChatAttachmentUrls } from '@/shared/api/uploads/chatAttachment.server';

import { toSeoulMinute } from '../lib/dates';
import type {
  ApplicationStatus,
  ChatAttachment,
  ChatMessage,
  ChatSide,
  ChatViewerContext,
  ConversationDetail,
  ConversationSummary,
  JobThread,
} from '../model/types';

const CONVERSATION_SELECT = `id, org_id, creator_id, status, expires_at, blocked_by, last_message_at, created_at,
  organizations(id, slug, name, verification_status),
  creator_profiles(handle, profiles!creator_profiles_profile_id_fkey(display_name))`;

// 대화에서 사람이 쓴 것처럼 보이는 메시지 (목록의 마지막 메시지·안 읽은 수에 센다)
const PERSON_KINDS = ['user', 'offer', 'brand_feedback'];
// 화면에 보여줄 대화방 상태: 열린 방과 대기 중인 요청. 거절·만료된 요청은 목록에서 뺀다.
const VISIBLE_STATUSES = ['active', 'pending'] as const;
// 대화 안에서 한 번에 불러오는 최근 메시지 수 (이전 메시지 더 보기는 다음 단계)
const ROOM_MESSAGE_LIMIT = 200;

type ConversationRow = {
  id: string;
  org_id: string;
  creator_id: string;
  status: 'pending' | 'active' | 'declined' | 'expired';
  expires_at: string | null;
  blocked_by: ChatSide | null;
  last_message_at: string | null;
  created_at: string;
  organizations: { id: string; slug: string; name: string; verification_status: string } | null;
  creator_profiles: { handle: string; profiles: { display_name: string | null } | null } | null;
};

type MessageRow = {
  id: string;
  conversation_id: string;
  sender_id: string | null;
  kind: 'user' | 'system' | 'offer' | 'brand_feedback';
  job_id: string | null;
  application_id: string | null;
  body: string | null;
  lang: string | null;
  attachments: unknown;
  meta: unknown;
  created_at: string;
  profiles: { display_name: string | null } | null;
  jobs: { title: string | null } | null;
};

// 보낸 사람이 그 방의 크리에이터면 크리에이터 쪽, 아니면 브랜드 쪽 (시스템 메시지는 쪽이 없다)
function sideOf(row: { sender_id: string | null }, conversation: ConversationRow): ChatSide | null {
  if (!row.sender_id) return null;
  return row.sender_id === conversation.creator_id ? 'creator' : 'brand';
}

function names(conversation: ConversationRow) {
  const creator = conversation.creator_profiles;
  return {
    brand: conversation.organizations?.name ?? '',
    creator: creator?.profiles?.display_name ?? creator?.handle ?? '',
  };
}

function senderName(row: MessageRow, conversation: ConversationRow) {
  const side = sideOf(row, conversation);
  return row.profiles?.display_name ?? (side ? names(conversation)[side] : '');
}

function toSummary(
  conversation: ConversationRow,
  messages: MessageRow[],
  lastReadAt: string | null,
  viewerSide: ChatSide,
  openJobCount: number,
): ConversationSummary | null {
  const org = conversation.organizations;
  const creator = conversation.creator_profiles;
  if (!org || !creator) return null;
  const fileCount = (row: MessageRow) =>
    Array.isArray(row.attachments) ? row.attachments.length : 0;
  const personal = messages.filter(
    (row) => PERSON_KINDS.includes(row.kind) && (row.body || fileCount(row) > 0),
  );
  const last = personal.at(-1);
  // 안 읽은 수: 내가 마지막으로 읽은 뒤 상대 쪽이 보낸 메시지
  const unread = personal.filter(
    (row) =>
      sideOf(row, conversation) !== viewerSide &&
      (!lastReadAt || Date.parse(row.created_at) > Date.parse(lastReadAt)),
  ).length;
  return {
    id: conversation.id,
    status: conversation.status === 'pending' ? 'requested' : 'open',
    brand: {
      id: org.id,
      slug: org.slug,
      name: org.name,
      isVerified: org.verification_status === 'verified',
    },
    creator: { handle: creator.handle, name: names(conversation).creator },
    last: last
      ? {
          text: last.body ?? '',
          fileCount: fileCount(last),
          senderName: senderName(last, conversation),
          at: toSeoulMinute(last.created_at),
        }
      : null,
    unread,
    openJobCount,
  };
}

// 저장된 첨부(경로 문자열 또는 { path, name, type, size })를 화면의 첨부로. 서명 URL 은 urls 에서 찾는다.
function toAttachments(value: unknown, urls: Map<string, string | null>): ChatAttachment[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item): ChatAttachment[] => {
    if (typeof item === 'string') {
      return [
        {
          name: item.split('/').pop() ?? item,
          size: 0,
          type: chatFileTypeOf(item),
          path: item,
          url: urls.get(item) ?? null,
        },
      ];
    }
    const file = item as { path?: string; name?: string; type?: string; size?: number };
    if (!file.path) return [];
    return [
      {
        name: file.name ?? file.path.split('/').pop() ?? '',
        size: file.size ?? 0,
        type: chatFileTypeOf(file.path),
        path: file.path,
        url: urls.get(file.path) ?? null,
      },
    ];
  });
}

function attachmentPaths(rows: MessageRow[]) {
  return rows.flatMap((row) =>
    (Array.isArray(row.attachments) ? row.attachments : []).flatMap((item: unknown) =>
      typeof item === 'string'
        ? [item]
        : (item as { path?: string }).path
          ? [(item as { path: string }).path]
          : [],
    ),
  );
}

// 첨부 경로들의 서명 URL 을 한 번에 만든다
async function signAttachments(rows: MessageRow[]) {
  const paths = attachmentPaths(rows);
  const urls = await signChatAttachmentUrls(paths);
  return new Map(paths.map((path, index) => [path, urls[index] ?? null]));
}

// 시스템·제안·브랜드 의견 메시지를 화면의 메시지로. 지원마다 마지막 상태를 따라가서 "이전 → 다음" 상태를 채운다.
function toMessages(
  rows: MessageRow[],
  conversation: ConversationRow,
  urls: Map<string, string | null>,
): ChatMessage[] {
  const statusByApplication = new Map<string, ApplicationStatus>();
  const creatorName = names(conversation).creator;
  return rows.flatMap((row): ChatMessage[] => {
    const at = toSeoulMinute(row.created_at);
    const meta = (row.meta ?? {}) as {
      event?: string;
      status?: ApplicationStatus;
      to?: ApplicationStatus;
    };
    const job = { jobId: row.job_id ?? '', jobTitle: row.jobs?.title ?? '' };
    if (row.kind === 'system') {
      if (meta.event === 'application.created') {
        if (row.application_id)
          statusByApplication.set(row.application_id, meta.status ?? 'applied');
        return [
          { kind: 'system', id: row.id, at, event: 'applied', ...job, actorName: creatorName },
        ];
      }
      if (meta.event === 'application.status_changed' && meta.to) {
        const from = row.application_id ? statusByApplication.get(row.application_id) : undefined;
        if (row.application_id) statusByApplication.set(row.application_id, meta.to);
        return [
          { kind: 'system', id: row.id, at, event: 'status_changed', ...job, from, to: meta.to },
        ];
      }
      return [];
    }
    if (row.kind === 'offer') {
      return [{ kind: 'system', id: row.id, at, event: 'offered', ...job, actorName: creatorName }];
    }
    const side = sideOf(row, conversation);
    if (!side) return [];
    return [
      {
        kind: 'user',
        id: row.id,
        at,
        side,
        senderName: senderName(row, conversation),
        body: row.body ?? '',
        lang: row.lang ?? '',
        attachments: toAttachments(row.attachments, urls),
      },
    ];
  });
}

async function readReads(conversationIds: string[], viewerId: string) {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from('conversation_reads')
    .select('conversation_id, last_read_at')
    .eq('profile_id', viewerId)
    .in('conversation_id', conversationIds);
  return new Map((data ?? []).map((row) => [row.conversation_id, row.last_read_at]));
}

// 이 브랜드와 이 크리에이터 사이에 진행 중인 공고 (지원, 응답 전 제안)
async function readJobThreads(conversation: ConversationRow): Promise<JobThread[]> {
  const supabase = await createSupabaseServerClient();
  const [applications, offers] = await Promise.all([
    supabase
      .from('applications')
      .select('id, job_id, status, created_at, jobs!inner(title, org_id)')
      .eq('creator_id', conversation.creator_id)
      .eq('jobs.org_id', conversation.org_id)
      .not('status', 'in', '(withdrawn,expired)')
      .order('created_at', { ascending: false }),
    supabase
      .from('offers')
      .select('id, job_id, created_at, jobs!inner(title, org_id)')
      .eq('creator_id', conversation.creator_id)
      .eq('jobs.org_id', conversation.org_id)
      .eq('status', 'pending')
      .order('created_at', { ascending: false }),
  ]);
  return [
    ...(applications.data ?? []).map((row): JobThread => ({
      id: row.id,
      jobId: row.job_id,
      jobTitle: row.jobs.title ?? '',
      kind: 'application',
      status: row.status,
    })),
    ...(offers.data ?? []).map((row): JobThread => ({
      id: row.id,
      jobId: row.job_id,
      jobTitle: row.jobs.title ?? '',
      kind: 'offer',
      status: 'offered',
    })),
  ];
}

// 내 대화 목록 (최근 메시지가 위로). RLS 로 그 방의 크리에이터·브랜드 멤버에게만 읽힌다.
export async function readConversations(viewer: ChatViewerContext): Promise<ConversationSummary[]> {
  const supabase = await createSupabaseServerClient();
  let query = supabase
    .from('conversations')
    .select(CONVERSATION_SELECT)
    .in('status', VISIBLE_STATUSES)
    .order('last_message_at', { ascending: false, nullsFirst: false });
  if (viewer.side === 'creator') query = query.eq('creator_id', viewer.viewerId);
  const { data } = await query;
  const rows = (data ?? []) as unknown as ConversationRow[];
  if (rows.length === 0) return [];

  const ids = rows.map((row) => row.id);
  const [messages, reads] = await Promise.all([
    supabase
      .from('messages')
      .select(
        'id, conversation_id, sender_id, kind, body, attachments, created_at, profiles(display_name)',
      )
      .in('conversation_id', ids)
      .in('kind', PERSON_KINDS as ('user' | 'offer' | 'brand_feedback')[])
      .order('created_at'),
    readReads(ids, viewer.viewerId),
  ]);
  const messageRows = (messages.data ?? []) as unknown as MessageRow[];
  // 목록의 "진행 중 공고 수"는 상세에서만 정확히 센다 (목록은 방마다 따로 읽지 않는다)
  return rows.flatMap((row) => {
    const summary = toSummary(
      row,
      messageRows.filter((message) => message.conversation_id === row.id),
      reads.get(row.id) ?? null,
      viewer.side,
      0,
    );
    return summary ? [summary] : [];
  });
}

// 보이는 방 하나 (열린 방·대기 중인 요청). 크리에이터는 자기 방만.
async function readRoom(id: string, viewer: ChatViewerContext) {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from('conversations')
    .select(CONVERSATION_SELECT)
    .eq('id', id)
    .in('status', VISIBLE_STATUSES)
    .maybeSingle();
  const row = data as unknown as ConversationRow | null;
  if (!row) return null;
  if (viewer.side === 'creator' && row.creator_id !== viewer.viewerId) return null;
  return row;
}

const MESSAGE_SELECT =
  'id, conversation_id, sender_id, kind, job_id, application_id, body, lang, attachments, meta, created_at, profiles(display_name), jobs(title)';

export async function readConversation(
  id: string,
  viewer: ChatViewerContext,
): Promise<ConversationDetail | null> {
  const row = await readRoom(id, viewer);
  if (!row) return null;
  const supabase = await createSupabaseServerClient();

  const [messages, reads, jobs] = await Promise.all([
    supabase
      .from('messages')
      .select(MESSAGE_SELECT)
      .eq('conversation_id', id)
      .order('created_at', { ascending: false })
      .limit(ROOM_MESSAGE_LIMIT),
    readReads([id], viewer.viewerId),
    readJobThreads(row),
  ]);
  const messageRows = ((messages.data ?? []) as unknown as MessageRow[]).reverse();
  const summary = toSummary(row, messageRows, reads.get(id) ?? null, viewer.side, jobs.length);
  if (!summary) return null;
  return {
    ...summary,
    messages: toMessages(messageRows, row, await signAttachments(messageRows)),
    jobs,
    // 프로필 채팅 요청은 브랜드만 보낸다 (크리에이터가 먼저 거는 기능은 없음, ADR-0020)
    request:
      row.status === 'pending' && row.expires_at
        ? { expiresOn: toSeoulMinute(row.expires_at).slice(0, 10), from: 'brand' }
        : null,
    blockedBy: row.blocked_by,
  };
}

// 새로 온 메시지 하나 (실시간 수신). 상태 변경 메시지의 "이전 상태"는 한 개만 읽어서 알 수 없어 비워 둔다.
export async function readMessage(
  conversationId: string,
  messageId: string,
  viewer: ChatViewerContext,
): Promise<ChatMessage | null> {
  const room = await readRoom(conversationId, viewer);
  if (!room) return null;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from('messages')
    .select(MESSAGE_SELECT)
    .eq('id', messageId)
    .eq('conversation_id', conversationId)
    .maybeSingle();
  if (!data) return null;
  const rows = [data as unknown as MessageRow];
  return toMessages(rows, room, await signAttachments(rows))[0] ?? null;
}
