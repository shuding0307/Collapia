// 기능 켜고 끄기 (출시 범위). 코드는 남겨 두고 화면에서만 숨긴다.

// 사용자 글 "번역 보기" (채팅 메시지·공고 본문·지원서 답변, ADR-0017). MVP 이후로 미룸 (2026-12-09, 수현).
// 켜려면 번역 API(Azure) 연결과 사용자당 하루 한도를 먼저 붙인다 (policy/language-and-translation).
export const TRANSLATION_ENABLED = false;

// 관심 공고 저장 (공고 상세의 저장 버튼과 저장한 공고 목록). MVP 이후 (dev-plan 6-1, 2026-12-06 수현 결정을 2026-12-09 다시 확인).
// 저장 액션·saved_jobs 는 남겨 두고 버튼만 숨긴다. 켜려면 저장한 공고를 모아 보는 화면을 함께 만든다.
export const SAVED_JOBS_ENABLED = false;
