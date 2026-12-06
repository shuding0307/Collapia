import { APPLICANT_MOCK_NOW, type Applicant } from '../model/types';

// 화면 목업용 지원자. 5단계에서 listApplicants · getJobStats (Supabase) 로 바꾸고 지운다.
// 공고 id 는 entities/job 의 목업 공고(job-001 …)와 같다.

const NOW_DAY = APPLICANT_MOCK_NOW.slice(0, 10);

const QUESTION_ACCOUNT = '이 앱 전용 계정을 새로 만들어 운영할 수 있나요?';
const QUESTION_DAILY = '하루에 올릴 수 있는 영상 수는 몇 개인가요?';
const QUESTION_IDEA = '이 앱으로 만들고 싶은 영상 아이디어를 짧게 적어 주세요.';

const DEFAULT_ANSWERS: Applicant['answers'] = [
  { question: QUESTION_ACCOUNT, answer: '예' },
  { question: QUESTION_DAILY, answer: '2' },
];

function base(
  id: string,
  creator: Applicant['creator'],
  status: Applicant['status'],
  appliedOn: string,
  extra: Partial<Applicant> = {},
): Applicant {
  return {
    id,
    creator,
    status,
    appliedOn,
    reapplied: false,
    samples: [],
    requirements: { failed: [] },
    answers: DEFAULT_ANSWERS,
    portfolio: [
      {
        id: `${id}-pf1`,
        title: '앱 리뷰 템플릿 A',
        url: 'https://www.tiktok.com/@example/video/1',
      },
      {
        id: `${id}-pf2`,
        title: '캔버스형 반복 영상',
        url: 'https://www.tiktok.com/@example/video/2',
      },
    ],
    selectedOn: null,
    rejection: null,
    notes: [],
    feedbacks: [],
    ...extra,
  };
}

const JOB_001: Applicant[] = [
  base(
    'a-101',
    {
      handle: 'emily-k',
      name: 'Emily K.',
      country: 'US',
      languages: ['en'],
      faceVisibility: 'yes',
    },
    'applied',
    '2026-12-05',
    {
      reapplied: true,
      samples: [
        {
          url: 'https://drive.google.com/file/d/sample101/view',
          addedOn: '2026-12-05',
          afterFeedback: false,
        },
      ],
    },
  ),
  base(
    'a-102',
    {
      handle: 'doyun',
      name: '이도윤',
      country: 'KR',
      languages: ['ko', 'en'],
      faceVisibility: 'no',
    },
    'applied',
    '2026-12-04',
    {
      answers: [
        ...DEFAULT_ANSWERS,
        {
          question: QUESTION_IDEA,
          answer:
            '출근길 5분 홈트 기록을 보여 주면서, 앱이 운동 기록을 자동으로 정리해 주는 장면을 후킹으로 쓰고 싶어요.',
          lang: 'ko',
        },
      ],
    },
  ),
  base(
    'a-103',
    { handle: 'harin', name: '정하린', country: 'KR', languages: ['ko'], faceVisibility: 'yes' },
    'applied',
    '2026-12-04',
    {
      samples: [
        {
          url: 'https://drive.google.com/file/d/sample103/view',
          addedOn: '2026-12-04',
          afterFeedback: false,
        },
      ],
    },
  ),
  base(
    'a-104',
    {
      handle: 'suah',
      name: '김수아',
      country: 'KR',
      languages: ['ko', 'en'],
      faceVisibility: 'yes',
    },
    'reviewing',
    '2026-12-03',
    {
      samples: [
        {
          url: 'https://drive.google.com/file/d/sample104/view',
          addedOn: '2026-12-03',
          afterFeedback: false,
        },
        {
          url: 'https://drive.google.com/file/d/sample104b/view',
          addedOn: '2026-12-05',
          afterFeedback: true,
        },
      ],
      feedbacks: [
        {
          id: 'fb-1',
          authorName: '박지훈',
          body: '후킹 문구를 3초 안으로 줄여 줄 수 있나요?',
          at: '2026-12-04T10:00',
          readAt: '2026-12-04T21:30',
        },
      ],
      notes: [
        {
          id: 'n-1',
          authorName: '박지훈',
          body: '샘플 퀄리티 좋음. 선정 후보로 보자.',
          at: '2026-12-03T16:20',
        },
      ],
    },
  ),
  base(
    'a-105',
    {
      handle: 'jason-p',
      name: 'Jason P.',
      country: 'US',
      languages: ['en'],
      faceVisibility: 'yes',
    },
    'reviewing',
    '2026-12-02',
    {
      answers: [
        ...DEFAULT_ANSWERS,
        {
          question: QUESTION_IDEA,
          answer:
            'I would open with my real gym log from the week, then show how the app turns it into a clean progress chart in about three seconds.',
          lang: 'en',
        },
      ],
      samples: [
        {
          url: 'https://drive.google.com/file/d/sample105/view',
          addedOn: '2026-12-02',
          afterFeedback: false,
        },
      ],
    },
  ),
  base(
    'a-106',
    { handle: 'minseo', name: '박민서', country: 'KR', languages: ['ko'], faceVisibility: 'yes' },
    'reviewing',
    '2026-12-02',
  ),
  base(
    'a-107',
    {
      handle: 'maria-s',
      name: 'Maria S.',
      country: 'US',
      languages: ['en', 'es'],
      faceVisibility: 'any',
    },
    'selected',
    '2026-11-30',
    {
      answers: [
        ...DEFAULT_ANSWERS,
        {
          question: QUESTION_IDEA,
          answer:
            'A "30 days, one app" story: each day I log a different workout and react to my streak. I can film everything on an iPhone with natural light.',
          lang: 'en',
        },
      ],
      selectedOn: '2026-12-02',
      samples: [
        {
          url: 'https://drive.google.com/file/d/sample107/view',
          addedOn: '2026-11-30',
          afterFeedback: false,
        },
      ],
    },
  ),
  base(
    'a-108',
    { handle: 'hanul', name: '박하늘', country: 'KR', languages: ['ko'], faceVisibility: 'yes' },
    'rejected',
    '2026-11-29',
    {
      requirements: { failed: ['language'] },
      rejection: { code: 'not_matching', note: null, at: '2026-12-05T11:00' },
    },
  ),
  base(
    'a-109',
    { handle: 'junho', name: '배준호', country: 'KR', languages: ['ko'], faceVisibility: 'yes' },
    'rejected',
    '2026-11-28',
    {
      requirements: { failed: ['question'] },
      answers: [
        { question: QUESTION_ACCOUNT, answer: '아니요' },
        { question: QUESTION_DAILY, answer: '1' },
      ],
      rejection: {
        code: 'other',
        note: '전용 계정 운영이 어렵다고 답했어요.',
        at: '2026-12-01T09:00',
      },
    },
  ),
];

const JOB_004: Applicant[] = [
  base(
    'a-401',
    {
      handle: 'taeyang',
      name: '오태양',
      country: 'KR',
      languages: ['ko', 'en'],
      faceVisibility: 'no',
    },
    'applied',
    '2026-12-05',
    {
      samples: [
        {
          url: 'https://drive.google.com/file/d/sample401/view',
          addedOn: '2026-12-05',
          afterFeedback: false,
        },
      ],
    },
  ),
  base(
    'a-402',
    {
      handle: 'dahye',
      name: '임다혜',
      country: 'KR',
      languages: ['ko', 'en'],
      faceVisibility: 'yes',
    },
    'reviewing',
    '2026-12-04',
  ),
];

const JOB_002: Applicant[] = [
  base(
    'a-201',
    {
      handle: 'suah',
      name: '김수아',
      country: 'KR',
      languages: ['ko', 'en'],
      faceVisibility: 'yes',
    },
    'selected',
    '2026-11-30',
    {
      selectedOn: '2026-12-02',
    },
  ),
  base(
    'a-202',
    {
      handle: 'yuki-t',
      name: 'Yuki T.',
      country: 'JP',
      languages: ['ja', 'en'],
      faceVisibility: 'any',
    },
    'applied',
    '2026-12-05',
  ),
];

const APPLICANTS_BY_JOB: Record<string, Applicant[]> = {
  'job-001': JOB_001,
  'job-004': JOB_004,
  'job-002': JOB_002,
};

export async function listApplicants(jobId: string): Promise<Applicant[]> {
  return APPLICANTS_BY_JOB[jobId] ?? [];
}

export async function getApplicantById(id: string): Promise<Applicant | null> {
  return (
    Object.values(APPLICANTS_BY_JOB)
      .flat()
      .find((item) => item.id === id) ?? null
  );
}

export function isRejectionUndoable(rejectedAt: string) {
  const elapsed = Date.parse(`${APPLICANT_MOCK_NOW}:00Z`) - Date.parse(`${rejectedAt}:00Z`);
  return elapsed < 24 * 60 * 60 * 1000;
}

export const APPLICANT_MOCK_DAY = NOW_DAY;
