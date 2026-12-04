# ADR-0013: 여러 테이블에 걸친 쓰기는 DB 함수(RPC)로만 허용

- 상태: 승인 (2026-12-05, dev-plan 0단계 정리)
- 날짜: 2026-12-05

## 배경
지원 한 번에 지원서·샘플 링크·질문 답변·포트폴리오 첨부·채팅방·참여자·시스템 메시지·알림이 함께 생긴다. 기존 권한표(ARCHITECTURE 6장)는 크리에이터가 `applications` 에 직접 insert 하는 것을 허용해서, 브라우저에서 supabase-js 로 바로 넣으면 채팅방 없는 지원이나 상태를 건너뛴 변경이 생길 수 있었다. RLS 는 행 하나씩만 검사하므로 "여러 테이블이 함께 맞아야 하는 규칙"은 지키지 못한다.

## 결정
- 아래 테이블에는 **insert/update 정책을 두지 않는다**. 쓰기는 `security definer` DB 함수(RPC)로만 하고, 함수 안에서 `auth.uid()` 로 권한과 규칙을 다시 확인한다.
  - `applications`, `application_samples`, `application_answers`, `application_portfolio_items`, `application_status_history`
  - `conversations`, `messages` (채팅방은 브랜드 ↔ 크리에이터 단위, ADR-0015)
  - `offers`, `reviews`
  - `org_members` 의 `active` 전환, `jobs` 의 `open` 전환
- RPC 목록: `apply_to_job`, `withdraw_application`, `change_application_status`, `send_offer`, `respond_to_offer`, `send_chat_request`, `respond_to_chat_request`, `send_message`, `submit_review`, `accept_member`, `publish_job` (세부는 API 3장)
- 한 테이블만 바꾸는 단순한 쓰기(프로필 수정, 관심 공고 저장, 메모 등)는 RLS 정책으로 허용한다.
- 모든 RPC 는 `set search_path = ''`, `anon` 실행 권한 회수 (SECURITY 3장).

## 검토한 대안
- 모든 쓰기를 RLS 정책으로: 테이블마다 정책은 단순하지만 테이블끼리 맞아야 하는 규칙(지원 = 채팅방 열기, 상태 전이 순서, 브랜드 ↔ 크리에이터 채팅방 1개)을 강제할 수 없다.
- Server Action 에서만 규칙 확인: 브라우저나 나중의 모바일 앱이 Supabase 를 직접 부르면 우회된다 (ADR-0006 원칙 위반).

## 결과
- 어떤 입구(Server Action, 나중의 REST API, 모바일 앱)로 와도 같은 규칙이 적용된다.
- 감수: 규칙이 SQL 함수에 들어가 TypeScript 보다 테스트·수정이 번거롭다 → pgTAP 테스트로 보완 (dev-plan 2단계).
