import type { JobDetail, JobQuestion, JobSummary, ReferenceVideo } from '../model/types';

// 화면 목업용 상세 데이터. 5단계에서 Supabase 조회로 바꾸고 지운다.

const MOCK_NOW = Date.parse('2026-12-05T00:00:00Z');
const DAY = 24 * 60 * 60 * 1000;

interface Extra {
  brief: string;
  translation?: { title: string; brief: string };
  usageRights?: JobDetail['usageRights'];
  videosPerCreator?: number;
  selectedCount?: number;
  managerId?: string;
  status?: JobDetail['status'];
  questions?: JobQuestion[];
}

const DEVICE_QUESTION: JobQuestion = {
  id: 'q-device',
  kind: 'multi_choice',
  label: '촬영 가능한 기기를 골라 주세요',
  required: false,
  options: ['아이폰', '갤럭시'],
};

const DOMESTIC_QUESTION: JobQuestion = {
  id: 'q-domestic',
  kind: 'yes_no',
  label: '제품을 받을 수 있는 주소가 국내인가요?',
  required: true,
};

// 캔버스 UGC 는 전용 계정 운영 가능 여부가 자동으로 들어간다 (spec/jobs.md 07).
const CANVAS_QUESTIONS: JobQuestion[] = [
  {
    id: 'q-account',
    kind: 'yes_no',
    label: '이 앱 전용 계정을 새로 만들어 운영할 수 있나요?',
    required: true,
  },
  { id: 'q-daily', kind: 'number', label: '하루에 몇 개까지 업로드할 수 있나요?', required: true },
  DEVICE_QUESTION,
];

// 지원서 질문 제목의 목업 번역문 (질문 id 기준). 실제로는 공고 본문과 함께 translateText 로 만든다.
const QUESTION_TRANSLATIONS: Record<string, string> = {
  'q-account': 'Can you set up and run a new account dedicated to this app?',
  'q-daily': 'How many videos can you upload per day?',
  'q-device': 'Which devices can you film with?',
  'q-domestic': 'Is your address for receiving the product in Korea?',
  'q-skin': 'Select your skin type',
};

const EXTRAS: Record<string, Extra> = {
  'job-001': {
    brief:
      '앱 첫 화면과 운동 기록 기능을 3초 안에 보여주는 후킹 영상이에요.\n전용 계정을 새로 만들어 제공하는 템플릿대로 게시해 주세요. 하루 1개씩 30일 동안 올리는 캔버스 방식이고, 영상마다 첫 3초 후킹과 앱 화면 녹화가 들어가야 해요.\n자막은 영어로 넣어 주세요. 음원은 플랫폼 상업용 라이브러리에서만 골라 주세요.',
    translation: {
      title: 'App review canvas UGC · 30 videos',
      brief:
        'A hook video that shows the app’s home screen and workout log within the first 3 seconds.\nCreate a new dedicated account and post with the template we provide. This is a canvas format: one video a day for 30 days, and every video needs a 3-second hook and an app screen recording.\nUse English captions. Pick music only from the platform’s commercial library.',
    },
    usageRights: 'ads_90d',
    videosPerCreator: 30,
    selectedCount: 1,
    managerId: 'm-1',
    questions: CANVAS_QUESTIONS,
  },
  'job-002': {
    brief:
      '선크림 3종을 직접 써 보고 질감, 백탁, 밀림을 솔직하게 말해 주세요.\n언박싱 장면은 포장 상태가 보이게 촬영하고, 얼굴이 나오는 사용 장면이 꼭 필요해요. 제품은 선정 후 배송해 드려요.',
    translation: {
      title: 'Sunscreen unboxing review',
      brief:
        'Try the three sunscreens yourself and give an honest take on texture, white cast and pilling.\nFilm the unboxing so the packaging is visible, and include a scene of you wearing it on camera. We ship the products after selection.',
    },
    usageRights: 'ads_30d',
    questions: [
      {
        id: 'q-skin',
        kind: 'single_choice',
        label: '피부 타입을 골라 주세요',
        required: true,
        options: ['건성', '지성', '복합성'],
      },
      DOMESTIC_QUESTION,
    ],
  },
  'job-003': {
    brief:
      '간식 구독 서비스를 소개하는 60초 이내 숏폼이에요. 얼굴 없이 손과 제품만 나와도 괜찮아요.\n첫 박스를 열 때부터 맛 평가, 구독 방법까지 한 흐름으로 보여 주세요. 상시 모집이라 마감 없이 지원할 수 있어요.',
    translation: {
      title: 'Snack subscription short-form video',
      brief:
        'A short-form video of up to 60 seconds that introduces a snack subscription service. Hands and product only, with no face, is fine.\nShow one flow from opening the first box to tasting and how to subscribe. This job is open-ended, so you can apply any time.',
    },
    usageRights: 'organic',
    questions: [DEVICE_QUESTION],
  },
};

const DEFAULT_QUESTIONS: Record<JobSummary['jobType'], JobQuestion[]> = {
  canvas_ugc: CANVAS_QUESTIONS,
  single_ugc: [DEVICE_QUESTION],
  review_unboxing: [DOMESTIC_QUESTION],
};

function buildDefaultBrief(job: JobSummary) {
  return `${job.title} 공고예요. 첫 3초 안에 핵심을 보여 주고, 제공하는 가이드를 따라 촬영해 주세요.\n자막과 음원은 플랫폼 정책을 지켜 주세요. 궁금한 점은 지원 후 채팅으로 물어볼 수 있어요.`;
}

function buildReferences(job: JobSummary): ReferenceVideo[] {
  const platform = job.platforms[0] ?? 'tiktok';
  const count = job.jobType === 'canvas_ugc' ? 2 : 1;
  return Array.from({ length: count }, (_, index) => ({
    platform,
    url: `https://example.com/references/${job.id}/${index + 1}`,
  }));
}

// 브랜드 페이지의 매니저 목록(`entities/org` 목업)과 같은 id 를 쓴다.
const MANAGER_IDS: Record<string, string> = {
  박지훈: 'm-1',
  'Mark Lee': 'm-2',
  이서윤: 'm-3',
  'Dana Kim': 'm-4',
};

export function toMockJobDetail(job: JobSummary): JobDetail {
  const extra = EXTRAS[job.id];
  return {
    ...job,
    status: extra?.status ?? 'open',
    contentLang: 'ko',
    usageRightsText: null,
    videosPerCreatorText: null,
    brief: extra?.brief ?? buildDefaultBrief(job),
    translation: extra?.translation
      ? { ...extra.translation, questions: QUESTION_TRANSLATIONS }
      : null,
    referenceVideos: buildReferences(job),
    usageRights: extra?.usageRights ?? 'ads_30d',
    videosPerCreator: extra?.videosPerCreator ?? 1,
    deadline: job.daysLeft === null ? null : new Date(MOCK_NOW + job.daysLeft * DAY).toISOString(),
    selectedCount: extra?.selectedCount ?? 0,
    managerId:
      extra?.managerId ?? (job.managerName ? (MANAGER_IDS[job.managerName] ?? null) : null),
    questions: extra?.questions ?? DEFAULT_QUESTIONS[job.jobType],
  };
}
