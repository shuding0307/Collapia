import type { MyFeedback } from '../model/types';

// TODO(9단계): feedback 테이블에서 내 의견만 조회로 바꾼다 (운영팀 내부 메모는 열지 않는다). 지금은 화면 퍼블리싱용 목업이다.
const BY_VIEWER: Record<string, MyFeedback[]> = {
  'c-1': [
    {
      id: 'fb-1',
      kind: 'bug',
      status: 'new',
      createdOn: '2026-12-06',
      body: '샘플 영상 링크를 붙여넣고 제출을 누르면 "링크를 확인해 주세요"가 계속 떠요. 구글 드라이브 공유 설정은 링크가 있는 모든 사용자로 해 두었어요.',
      screenshotCount: 2,
      replies: [],
    },
    {
      id: 'fb-old-1',
      kind: 'suggestion',
      status: 'planned',
      createdOn: '2026-11-30',
      body: '지원 현황에서 마감이 임박한 공고에 알림을 받고 싶어요.',
      screenshotCount: 0,
      replies: [
        {
          id: 'rep-2',
          at: '2026-12-01',
          text: '좋은 제안이에요. 알림 기능을 만들 때 함께 넣을게요.',
        },
      ],
    },
  ],
  'o-1': [
    {
      id: 'fb-o-1',
      kind: 'inconvenience',
      status: 'done',
      createdOn: '2026-11-27',
      body: '인증 신청 후에 어떤 상태인지 알기 어려웠어요.',
      screenshotCount: 0,
      replies: [
        {
          id: 'rep-3',
          at: '2026-11-29',
          text: '상태 카드에 진행 단계를 보이도록 고쳤어요. 알려 주셔서 고마워요.',
        },
      ],
    },
  ],
  'm-1': [
    {
      id: 'fb-2',
      kind: 'suggestion',
      status: 'reviewing',
      createdOn: '2026-12-05',
      body: '지원자 목록에서 선정한 사람만 모아 보는 필터가 있으면 좋겠어요. 지금은 열 칸 보드에서 직접 찾아야 해요.',
      screenshotCount: 0,
      replies: [
        {
          id: 'rep-m-1',
          at: '2026-12-06',
          text: '확인 중이에요. 필터에 선정만 보기를 넣는 방향으로 볼게요.',
        },
      ],
    },
  ],
};

export async function listMyFeedback(viewerId: string): Promise<MyFeedback[]> {
  return (BY_VIEWER[viewerId] ?? []).map((item) => ({ ...item, replies: [...item.replies] }));
}
