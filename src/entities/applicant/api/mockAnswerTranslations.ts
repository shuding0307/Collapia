// 지원서 답변의 목업 번역문 (지원 id → 답변 순서 → 번역문). 실제로는 translateText (ADR-0017) 로 만든다.
const TRANSLATIONS: Record<string, Record<'ko' | 'en', Record<number, string>>> = {
  'a-102': {
    ko: {},
    en: {
      2: 'I want to show my 5-minute commute workout log and use the moment the app organizes it automatically as the hook.',
    },
  },
  'a-105': {
    ko: {
      2: '이번 주에 실제로 쓴 헬스 기록으로 시작해서, 앱이 3초쯤 만에 깔끔한 진행 그래프로 바꿔 주는 모습을 보여 줄게요.',
    },
    en: {},
  },
  'a-107': {
    ko: {
      2: '"30일, 앱 하나" 이야기로 만들 거예요. 매일 다른 운동을 기록하고 연속 기록에 반응해요. 아이폰으로 자연광에서 전부 촬영할 수 있어요.',
    },
    en: {},
  },
};

export async function getMockAnswerTranslations(applicationId: string, targetLang: 'ko' | 'en') {
  return TRANSLATIONS[applicationId]?.[targetLang] ?? null;
}
