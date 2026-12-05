import type {
  ChatMessage,
  ChatSide,
  ConversationDetail,
  ConversationSummary,
  JobThread,
} from '../model/types';

// 화면 목업용 대화방. 방은 브랜드 ↔ 크리에이터 단위로 하나다 (ADR-0015).
// 5단계 이후 Supabase conversations · messages 조회로 바꾸고 지운다.

const BRANDS = {
  fitplan: { id: 'org-fitplan', slug: 'fitplan', name: '핏플랜', isVerified: true },
  glowlab: { id: 'org-glowlab', slug: 'glowlab', name: '글로우랩', isVerified: true },
  snacko: { id: 'org-snacko', slug: 'snacko', name: 'Snacko', isVerified: false },
  tinyfarm: { id: 'org-tinyfarm', slug: 'tinyfarm', name: '티니팜', isVerified: false },
};

const CREATORS = {
  haneul: { handle: 'haneul', name: '김하늘' },
  doyun: { handle: 'doyun', name: '이도윤' },
  'emily-k': { handle: 'emily-k', name: 'Emily K.' },
  suah: { handle: 'suah', name: '김수아' },
};

interface MockRoom {
  id: string;
  status: ConversationDetail['status'];
  brand: ConversationSummary['brand'];
  creator: ConversationSummary['creator'];
  /** 브랜드 쪽 / 크리에이터 쪽이 각각 안 읽은 수 */
  unread: Record<ChatSide, number>;
  messages: ChatMessage[];
  jobs: JobThread[];
  request: ConversationDetail['request'];
  blockedBy: ConversationDetail['blockedBy'];
}

function user(
  id: string,
  at: string,
  side: ChatSide,
  senderName: string,
  body: string,
  extra: Partial<Extract<ChatMessage, { kind: 'user' }>> = {},
): ChatMessage {
  return { kind: 'user', id, at, side, senderName, body, lang: 'ko', attachments: [], ...extra };
}

const ROOMS: MockRoom[] = [
  {
    id: 'c-1',
    status: 'open',
    brand: BRANDS.fitplan,
    creator: CREATORS.haneul,
    unread: { brand: 0, creator: 1 },
    request: null,
    blockedBy: null,
    jobs: [
      {
        id: 'app-1',
        jobId: 'job-001',
        jobTitle: '앱 리뷰 캔버스 UGC · 영상 30개',
        kind: 'application',
        status: 'reviewing',
      },
      {
        id: 'off-1',
        jobId: 'job-004',
        jobTitle: '홈트 앱 30일 챌린지',
        kind: 'offer',
        status: 'offered',
      },
    ],
    messages: [
      user(
        'm1',
        '2026-12-02T10:12',
        'brand',
        '박지훈',
        '안녕하세요, 핏플랜 담당 박지훈입니다. 프로필 보고 연락드려요.',
      ),
      user('m2', '2026-12-02T11:03', 'creator', '김하늘', '안녕하세요! 연락 주셔서 감사해요.'),
      {
        kind: 'system',
        id: 's1',
        at: '2026-12-03T09:30',
        event: 'applied',
        jobId: 'job-001',
        jobTitle: '앱 리뷰 캔버스 UGC · 영상 30개',
        actorName: '김하늘',
      },
      {
        kind: 'system',
        id: 's2',
        at: '2026-12-03T15:00',
        event: 'status_changed',
        jobId: 'job-001',
        jobTitle: '앱 리뷰 캔버스 UGC · 영상 30개',
        from: 'applied',
        to: 'reviewing',
      },
      user(
        'm3',
        '2026-12-05T13:40',
        'brand',
        '박지훈',
        '샘플 잘 봤어요! 후킹 문구만 조금 더 짧게 가능할까요?',
      ),
      user(
        'm4',
        '2026-12-05T14:05',
        'creator',
        '김하늘',
        '네, 가능해요. 3초 안에 끝나게 다시 찍어볼게요.',
      ),
      user(
        'm5',
        '2026-12-05T14:20',
        'brand',
        '박지훈',
        '콘티 파일 하나 보내드려요. 참고해 주세요.',
        {
          attachments: [{ name: '콘티_v2.pdf', size: 1_240_000, type: 'application/pdf' }],
        },
      ),
      {
        kind: 'system',
        id: 's3',
        at: '2026-12-05T16:00',
        event: 'offered',
        jobId: 'job-004',
        jobTitle: '홈트 앱 30일 챌린지',
        actorName: '김하늘',
      },
    ],
  },
  {
    id: 'c-2',
    status: 'open',
    brand: BRANDS.glowlab,
    creator: CREATORS.haneul,
    unread: { brand: 0, creator: 0 },
    request: null,
    blockedBy: null,
    jobs: [
      {
        id: 'off-2',
        jobId: 'job-002',
        jobTitle: '선크림 언박싱 후기',
        kind: 'offer',
        status: 'offered',
      },
    ],
    messages: [
      user(
        'm1',
        '2026-12-04T09:00',
        'brand',
        '이서윤',
        '안녕하세요, 글로우랩입니다. 선크림 언박싱 공고를 제안드렸어요.',
      ),
      {
        kind: 'system',
        id: 's1',
        at: '2026-12-04T09:01',
        event: 'offered',
        jobId: 'job-002',
        jobTitle: '선크림 언박싱 후기',
        actorName: '김하늘',
      },
      user(
        'm2',
        '2026-12-04T20:30',
        'creator',
        '김하늘',
        '제안 감사합니다! 내일 확인하고 지원할게요.',
      ),
    ],
  },
  {
    id: 'c-3',
    status: 'open',
    brand: BRANDS.snacko,
    creator: CREATORS.haneul,
    unread: { brand: 0, creator: 2 },
    request: null,
    blockedBy: null,
    jobs: [
      {
        id: 'app-3',
        jobId: 'job-003',
        jobTitle: '간식 구독 서비스 숏폼',
        kind: 'application',
        status: 'applied',
      },
    ],
    messages: [
      user(
        'm1',
        '2026-12-01T08:00',
        'brand',
        'Mark',
        'Hi! Thanks for applying. Could you share one more sample with a face shot?',
        { lang: 'en' },
      ),
      user('m2', '2026-12-01T09:20', 'creator', '김하늘', '네, 얼굴 나오는 샘플 하나 더 보낼게요.'),
      user(
        'm3',
        '2026-12-05T12:00',
        'brand',
        'Mark',
        'Great. We can also pay half upfront if you prefer.',
        { lang: 'en' },
      ),
      user('m4', '2026-12-05T12:05', 'brand', 'Mark', 'Let me know when the new sample is ready.', {
        lang: 'en',
      }),
    ],
  },
  {
    id: 'c-4',
    status: 'requested',
    brand: BRANDS.tinyfarm,
    creator: CREATORS.haneul,
    unread: { brand: 0, creator: 1 },
    request: { expiresOn: '2026-12-18', from: 'brand' },
    blockedBy: null,
    jobs: [],
    messages: [
      user(
        'm1',
        '2026-12-04T17:40',
        'brand',
        '정다은',
        '안녕하세요, 티니팜입니다. 프로필 보고 연락드려요. 농산물 정기배송 숏폼 작업을 함께하고 싶어요.',
      ),
    ],
  },
  {
    id: 'c-5',
    status: 'open',
    brand: BRANDS.fitplan,
    creator: CREATORS.doyun,
    unread: { brand: 0, creator: 0 },
    request: null,
    blockedBy: null,
    jobs: [],
    messages: [
      user(
        'm1',
        '2026-12-03T10:00',
        'brand',
        '박지훈',
        '안녕하세요, 앱 사용법 영상 보고 연락드렸어요.',
      ),
      user(
        'm2',
        '2026-12-03T10:40',
        'creator',
        '이도윤',
        '반갑습니다. 어떤 작업인지 자세히 알려 주세요.',
      ),
    ],
  },
  {
    id: 'c-6',
    status: 'requested',
    brand: BRANDS.fitplan,
    creator: CREATORS['emily-k'],
    unread: { brand: 0, creator: 1 },
    request: { expiresOn: '2026-12-18', from: 'brand' },
    blockedBy: null,
    jobs: [],
    messages: [
      user(
        'm1',
        '2026-12-04T11:00',
        'brand',
        '박지훈',
        'Hi Emily, we love your app review shorts. Would you like to work with us?',
        { lang: 'en' },
      ),
    ],
  },
  {
    id: 'c-7',
    status: 'open',
    brand: BRANDS.glowlab,
    creator: CREATORS.suah,
    unread: { brand: 1, creator: 0 },
    request: null,
    blockedBy: null,
    jobs: [
      {
        id: 'app-7',
        jobId: 'job-002',
        jobTitle: '선크림 언박싱 후기',
        kind: 'application',
        status: 'selected',
      },
    ],
    messages: [
      user(
        'm1',
        '2026-12-02T09:00',
        'brand',
        '이서윤',
        '선정 축하드려요! 앞으로 일정 공유드릴게요.',
      ),
      {
        kind: 'system',
        id: 's1',
        at: '2026-12-02T09:01',
        event: 'status_changed',
        jobId: 'job-002',
        jobTitle: '선크림 언박싱 후기',
        from: 'reviewing',
        to: 'selected',
      },
      user('m2', '2026-12-05T17:30', 'creator', '김수아', '제품은 언제쯤 받을 수 있을까요?'),
    ],
  },
];

export interface ChatViewerContext {
  side: ChatSide;
  /** 크리에이터면 내 프로필 주소 */
  creatorHandle: string | null;
  /** 브랜드 쪽이면 내가 속한 브랜드 slug */
  orgSlugs: string[];
}

function canSee(room: MockRoom, viewer: ChatViewerContext) {
  return viewer.side === 'creator'
    ? room.creator.handle === viewer.creatorHandle
    : viewer.orgSlugs.includes(room.brand.slug);
}

function lastOf(messages: ChatMessage[]): ConversationSummary['last'] {
  const last = [...messages].reverse().find((message) => message.kind === 'user');
  return last && last.kind === 'user'
    ? { text: last.body, senderName: last.senderName, at: last.at }
    : null;
}

function toSummary(room: MockRoom, viewer: ChatViewerContext): ConversationSummary {
  return {
    id: room.id,
    status: room.status,
    brand: room.brand,
    creator: room.creator,
    last: lastOf(room.messages),
    unread: room.unread[viewer.side],
    openJobCount: room.jobs.length,
  };
}

// 내 대화 목록. 최근 메시지가 위로 오게 정렬한다.
export async function listConversations(viewer: ChatViewerContext): Promise<ConversationSummary[]> {
  return ROOMS.filter((room) => canSee(room, viewer))
    .map((room) => toSummary(room, viewer))
    .sort((a, b) => (b.last?.at ?? '').localeCompare(a.last?.at ?? ''));
}

export async function getConversation(
  id: string,
  viewer: ChatViewerContext,
): Promise<ConversationDetail | null> {
  const room = ROOMS.find((item) => item.id === id);
  if (!room || !canSee(room, viewer)) return null;
  return {
    ...toSummary(room, viewer),
    messages: room.messages,
    jobs: room.jobs,
    request: room.request,
    blockedBy: room.blockedBy,
  };
}

export function listMockConversationIds() {
  return ROOMS.map((room) => room.id);
}

// 목업 번역: 외국어 메시지의 번역문. 5단계에서 번역 API (ADR-0017) 로 바꾼다.
const MOCK_TRANSLATIONS: Record<string, Record<string, string>> = {
  'c-3:m1': {
    ko: '안녕하세요! 지원해 주셔서 감사해요. 얼굴이 나오는 샘플을 하나 더 공유해 주실 수 있을까요?',
  },
  'c-3:m3': { ko: '좋아요. 원하시면 절반을 먼저 지급할 수도 있어요.' },
  'c-3:m4': { ko: '새 샘플이 준비되면 알려 주세요.' },
  'c-6:m1': {
    ko: '안녕하세요 Emily, 앱 리뷰 숏폼 잘 봤어요. 저희와 함께 일해 보실래요?',
  },
};

export async function getMockTranslation(roomId: string, messageId: string, lang: string) {
  return MOCK_TRANSLATIONS[`${roomId}:${messageId}`]?.[lang] ?? null;
}
