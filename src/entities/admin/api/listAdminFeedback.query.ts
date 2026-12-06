import type { AdminFeedback } from '../model/feedback';

// TODO(6단계): feedback 테이블 조회로 바꾼다. 스크린샷은 비공개 버킷의 서명 URL. 지금은 화면 퍼블리싱용 목업이다.
const FEEDBACK: AdminFeedback[] = [
  {
    id: 'fb-1',
    kind: 'bug',
    sender: { name: '김하늘', role: 'creator' },
    pageUrl: '/jobs/job-003/apply',
    browser: 'Safari 18 · iOS 18',
    createdOn: '2026-12-06',
    status: 'new',
    body: '샘플 영상 링크를 붙여넣고 제출을 누르면 "링크를 확인해 주세요"가 계속 떠요. 구글 드라이브 공유 설정은 링크가 있는 모든 사용자로 해 두었어요.',
    screenshots: ['지원-오류.png', '드라이브-공유설정.png'],
    internalNote: '',
    replies: [],
  },
  {
    id: 'fb-2',
    kind: 'suggestion',
    sender: { name: '박지훈', role: 'manager' },
    pageUrl: '/studio/jobs/job-001/applicants',
    browser: 'Chrome 131 · macOS',
    createdOn: '2026-12-05',
    status: 'new',
    body: '지원자 목록에서 선정한 사람만 모아 보는 필터가 있으면 좋겠어요. 지금은 열 칸 보드에서 직접 찾아야 해요.',
    screenshots: [],
    internalNote: '',
    replies: [],
  },
  {
    id: 'fb-3',
    kind: 'inconvenience',
    sender: { name: 'Emma Park', role: 'creator' },
    pageUrl: '/messages/c-3',
    browser: 'Chrome 131 · Windows 11',
    createdOn: '2026-12-05',
    status: 'new',
    body: '번역 보기를 누르면 메시지가 한 번에 바뀌는데, 원문과 번역을 같이 보고 싶어요.',
    screenshots: ['번역-보기.png'],
    internalNote: '',
    replies: [],
  },
  {
    id: 'fb-4',
    kind: 'bug',
    sender: { name: '이은서', role: 'company' },
    pageUrl: '/studio/jobs/new',
    browser: 'Chrome 131 · macOS',
    createdOn: '2026-12-03',
    status: 'reviewing',
    body: '공고 등록에서 질문을 열 개 넘게 복제하면 아무 안내 없이 버튼이 눌리지 않아요.',
    screenshots: ['질문-복제.png', '버튼-비활성.png', '질문-목록.png'],
    internalNote: '질문 10개 한도 안내 문구가 없음. 공고 등록 화면 수정 때 같이 보자.',
    replies: [
      { id: 'rep-1', at: '2026-12-04', text: '확인 중이에요. 한도 안내가 보이도록 고칠게요.' },
    ],
  },
  {
    id: 'fb-5',
    kind: 'suggestion',
    sender: { name: '김수아', role: 'creator' },
    pageUrl: '/me/applications',
    browser: 'Safari 18 · iOS 18',
    createdOn: '2026-11-30',
    status: 'planned',
    body: '지원 현황에서 마감이 임박한 공고에 알림을 받고 싶어요.',
    screenshots: [],
    internalNote: '웹 푸시 도입 때 같이 (6단계 이후).',
    replies: [
      {
        id: 'rep-2',
        at: '2026-12-01',
        text: '좋은 제안이에요. 알림 기능을 만들 때 함께 넣을게요.',
      },
    ],
  },
  {
    id: 'fb-6',
    kind: 'inconvenience',
    sender: { name: '정우진', role: 'company' },
    pageUrl: '/me/verify',
    browser: 'Chrome 131 · macOS',
    createdOn: '2026-11-27',
    status: 'done',
    body: '인증 신청 후에 어떤 상태인지 알기 어려웠어요.',
    screenshots: [],
    internalNote: '인증 상태 카드에 단계 표시 추가 (배포됨).',
    replies: [
      {
        id: 'rep-3',
        at: '2026-11-29',
        text: '상태 카드에 진행 단계를 보이도록 고쳤어요. 알려 주셔서 고마워요.',
      },
    ],
  },
  {
    id: 'fb-7',
    kind: 'other',
    sender: { name: 'Daniel Cho', role: 'manager' },
    pageUrl: '/',
    browser: 'Firefox 133 · Windows 11',
    createdOn: '2026-11-25',
    status: 'closed',
    body: '해외 결제도 되는지 궁금해요.',
    screenshots: [],
    internalNote: '결제 기능은 MVP 에 없음. 안내만 보냄.',
    replies: [
      {
        id: 'rep-4',
        at: '2026-11-26',
        text: '지금은 결제 기능 없이 공고와 지원, 채팅만 제공해요.',
      },
    ],
  },
];

export async function listAdminFeedback(): Promise<AdminFeedback[]> {
  return FEEDBACK.map((item) => ({
    ...item,
    screenshots: [...item.screenshots],
    replies: [...item.replies],
  }));
}
