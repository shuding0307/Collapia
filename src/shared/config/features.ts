// 기능 켜고 끄기 (출시 범위). 코드는 남겨 두고 화면에서만 숨긴다.

// 사용자 글 "번역 보기" (채팅 메시지·공고 본문·지원서 답변, ADR-0017). MVP 이후로 미룸 (2026-12-09, 수현).
// 켜려면 번역 API(Azure) 연결과 사용자당 하루 한도를 먼저 붙인다 (policy/language-and-translation).
export const TRANSLATION_ENABLED = false;

// 관심 공고 저장 (공고 상세의 저장 버튼과 저장한 공고 목록). MVP 이후 (dev-plan 6-1, 2026-12-06 수현 결정을 2026-12-09 다시 확인).
// 저장 액션·saved_jobs 는 남겨 두고 버튼만 숨긴다. 켜려면 저장한 공고를 모아 보는 화면을 함께 만든다.
export const SAVED_JOBS_ENABLED = false;

// 후기 (협업 후 서로 쓰는 별점·후기, 브랜드 페이지·크리에이터 프로필·브랜드 카드의 후기 표시). MVP 이후 (2026-12-09, 수현).
// 후기 RPC·테이블·쓰기 화면은 남겨 두고 버튼·표시·후기 알림만 숨긴다. 켜려면 한쪽만 쓴 후기 공개 예약 작업(process_reviews)을 함께 등록하고,
// 협업 안내 문구(collabs.stage.endBody, myCollabs.list.note · detail.singleNote · guide)에 후기 안내를 되살린다.
export const REVIEWS_ENABLED = false;

// 협업 조건 변경 (동의한 조건을 협업 중에 바꾸자고 제안하는 화면). MVP 이후 (2026-12-18, 수현).
// 변경 RPC·테이블은 남겨 두고 화면의 변경 제안 구역만 숨긴다.
export const AGREEMENT_CHANGE_ENABLED = false;

// 브랜드 둘러보기 · 크리에이터 찾기의 필터 (업종·국가·인증·언어 등). MVP 이후 (2026-12-18, 수현).
// 이름 검색과 정렬은 남기고 필터만 숨긴다. 필터 파싱은 그대로라 주소의 쿼리는 계속 읽는다.
export const DIRECTORY_FILTERS_ENABLED = false;

// 크리에이터 프로필 편집의 "설정" 구역 ("검색엔진에 내 프로필 노출"). 프로필이 로그인 뒤 화면이 되어 효과가 없어서 숨김 (2026-12-19, 수현).
// 저장 액션·search_indexable 값은 남겨 둔다. 켜려면 크리에이터 프로필을 로그인 없이 열고(guest-access) robots·sitemap 에 다시 넣는다.
export const SEARCH_SETTING_ENABLED = false;

// 회사 owner 의 MFA (브랜드 설정 · 담당 매니저 관리 · 인증 신청 화면에서 요구하는 2단계 인증). 지금은 끔 (2026-12-19, 수현).
// 앱 가드(`requireOwnerMfa`)만 건너뛴다. 관리자 MFA 는 이 스위치와 무관하게 DB(`is_admin` 의 aal2)와 화면이 계속 요구한다. 켜기 전에 owner 가 인증 앱을 등록할 수 있는지(/me/security) 확인한다.
export const COMPANY_MFA_ENABLED = false;

// 공고 목록의 필터 (협업 형태·카테고리·보상 등 필터 패널과 모바일 필터). MVP 이후 (2026-12-19, 수현).
// 검색과 정렬은 남기고 필터만 숨긴다. 필터 파싱·countJobs 액션은 그대로라 주소의 쿼리는 계속 읽는다.
export const JOB_FILTERS_ENABLED = false;

// 공고 작성 "지원서 질문"의 "템플릿 불러오기"(기본 질문 묶음). 화면에서 뺌 (2026-12-22, 수현).
// 기본 질문 만들기(`model/presets`)는 남겨 둔다. 웜업의 "브랜드 기본 템플릿 불러오기"는 그대로 둔다.
export const JOB_QUESTION_PRESET_ENABLED = false;

// 크리에이터의 "희망 단가" (프로필 편집 입력 · 프로필 카드 · 크리에이터 요약 · 공개 프로필 머리). 화면에서 뺌 (2026-12-22, 수현).
// 저장된 값(rate_amount · currency)과 편집 화면의 상태는 그대로 두어서 다시 켜도 값이 남고, 저장해도 지워지지 않는다.
export const CREATOR_RATE_ENABLED = false;

// 샘플 영상 보관 · 삭제 · 만료 안내 (지원서 샘플 칸의 "보관 기간", 내 지원의 "샘플 보관 · 만료 규칙", 만료된 지원 카드의 샘플 삭제일,
// 공고 작성의 상시 모집 규칙 중 샘플 삭제 문장). 화면에서 뺌 (2026-12-22, 수현). 영상 업로드 기능을 만든 뒤에 다시 보이게 한다.
// 규칙 자체(삭제 예약 · 90일 만료 · 재지원)는 서버가 그대로 지킨다. 다시 켜기 전에 문구를 정책(policy/jobs-and-applications)과 맞춰 본다.
export const SAMPLE_RETENTION_NOTICE_ENABLED = false;

// 영상 관리 구독 안내 (회사·매니저 화면 위쪽 배너와 안내 페이지 /notices/subscription). 2026-12-30 수현 요청.
// 약관 제16조의4 의 30일 사전 고지용이라 고지 기간이 끝나고 구독이 시작되면 끈다. 끄면 배너만 숨고 안내 페이지 주소는 그대로 열린다.
export const SUBSCRIPTION_NOTICE_ENABLED = true;
