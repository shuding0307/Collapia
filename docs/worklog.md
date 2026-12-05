# 작업 기록

> 날짜별로 한 일 · 정한 것 · 남은 것을 적는다. 새 날짜가 위.
> 지금 지켜야 할 규칙과 숫자는 [policy/](./policy/README.md) 가 기준이고, 여기는 "그날 무슨 일이 있었나"만 남긴다. 바뀐 내용의 세부는 git 이력과 [ADR](./adr/README.md) 에 있다.
> 쓰는 법: 작업을 마칠 때 오늘 날짜 항목에 추가한다. 코드 변경 목록처럼 git 으로 알 수 있는 건 길게 적지 않고, **결정 · 이유 · 남은 일**을 적는다. 예전 기록은 당시 기준이라 고치지 않고, 바뀌었으면 새 날짜에 "변경"으로 적는다.

---

## 2026-12-05

### 정한 것

- **문서 구조**: 한 파일이던 MVP 명세를 화면별 [spec/](./spec/README.md) 과 규칙·숫자 중심의 [policy/](./policy/README.md) 로 나눔. 옛 명세는 [archive](./archive/mvp-spec-2026-12-05.md) 로 보관.
- **디자인**: 메인 컬러 `#3563EB`(파랑). 보라·그라데이션·글로우 금지. 다크 모드는 MVP 제외 ([DESIGN.md](./DESIGN.md)).
- **Git 흐름**: `main` 배포용 / `dev` 테스트용, 기능마다 브랜치 → `dev` 로 PR, 일반 merge(squash 금지), 리뷰 승인 필수 아님 ([CONVENTIONS 8장](./CONVENTIONS.md)).
- **제품 규칙**: 한 계정 한 역할 / 회사 인증은 선택 / 선정 뒤 계약·정산 제외 / 채팅 연락처 가리지 않음 / 채팅 요청 14일 만료 / 취소·만료는 재지원 가능·불합격은 불가 / 조회수 없음 / 크리에이터 국가는 거주 국가 하나. 전체는 [결정 기록](./policy/README.md#정한-것).
- **기술 결정 (ADR)**
  - [0009](./adr/0009-optional-company-verification.md) 회사 인증 선택 (번호 중복 정리로 0008 → 0009)
  - [0010](./adr/0010-crawling-scope.md) 검색엔진 색인 범위, AI·수집 봇 차단
  - [0011](./adr/0011-mvp-video-links.md) MVP 영상은 링크로 (직접 업로드 없음)
  - [0012](./adr/0012-mvp-notifications-minimal.md) 메일 3종만, 새 메시지는 웹 푸시. iPhone 은 홈 화면 추가 안내 필요
  - [0013](./adr/0013-multi-table-writes-via-rpc.md) 여러 테이블 쓰기는 RPC 전용
  - [0014](./adr/0014-scheduled-jobs-pg-cron.md) 예약 작업은 pg_cron
  - [0015](./adr/0015-chat-room-per-brand-creator.md) 채팅방은 브랜드 ↔ 크리에이터 단위
  - [0016](./adr/0016-ui-ko-en-locale-prefix.md) UI 한국어·영어, 영어는 `/en`
  - [0017](./adr/0017-user-content-translation.md) 채팅·공고 본문 "번역 보기"
  - [0018](./adr/0018-collaboration-warmup-stage.md) 선정 이후 협업·웜업 단계
  - [0019](./adr/0019-static-csp-without-nonce.md) nonce 없는 정적 CSP
- **운영**: 서버 위치 서울(Supabase `ap-northeast-2`, Vercel `icn1`). 관리자 계정은 환경변수 `ADMIN_EMAILS` 로 지정. 사업자 등록은 당분간 하지 않음 (알림톡·결제·애드센스는 등록 뒤).
- **환경**: `dev` = 개발(Supabase `collapia-dev`, Vercel Preview), `main` = 운영(`collapia-prod`, Vercel Production). 첫 클라우드 프로젝트가 시드니로 만들어져 서울에 다시 만듦.
- **개발 순서 변경**: 2단계 뒤에 화면 목업(가짜 데이터)을 먼저 만들고, 3단계(가입·로그인)부터 실제 DB 를 붙인다 ([dev-plan 5장](./dev-plan.md#5-개발-순서)).
- **DB 권한 방식**: 새 테이블·함수는 권한 없이 시작해 필요한 것만 grant, 바꾸면 안 되는 값·숨길 값은 컬럼 권한으로 막음, DB 함수 오류는 ErrorCode 문자열로 ([ARCHITECTURE 6장 구현 메모](./architecture/ARCHITECTURE.md#구현-메모-2026-12-05-2단계-마이그레이션)).
- **로컬 Supabase 포트**: 5532x (다른 로컬 프로젝트와 동시 실행).
- **와이어프레임 검토 뒤 변경**: 플랫폼을 TikTok·Instagram·YouTube 3개로 줄이고 공고는 기타 플랫폼 직접 입력 / 크리에이터 handle 은 활동명으로 자동 생성 / SNS 계정은 프로필 정보에서만, 설명 300자 / 프로필의 직접 업로드 영상 칸 삭제 / 인증 배지는 인증된 브랜드에만, 사람 이름 옆에는 없음 ([결정 기록](./policy/README.md#정한-것)). DB 는 새 마이그레이션으로 반영.

### 한 것

- 와이어프레임 25개 화면 기준으로 기능 명세·정책·아키텍처·API 문서 정리, 0단계(문서 정리) 완료.
- 협업 단계(웜업 → 확인 → 활동 중 → 종료), 후기·의견, 번역·언어 전환, 크리에이터 관리 화면 설계 추가.
- **1단계 프로젝트 기본 구성**: Next.js 16.5 + TypeScript strict + Prettier, FSD 레이어 lint 규칙, 한국어·영어 라우팅과 첫 화면, 정적 CSP·보안 헤더, Supabase 클라이언트·환경변수 검증, 로컬 Supabase 설정, CI(lint·typecheck·format·메시지 키·RLS·build·audit), Vercel 함수 서울 리전. Supabase 키 환경변수 이름을 publishable·secret 으로 변경.
- `CLAUDE.md` 작성 (문서 위치, 디자인·Git 작업 규칙).
- 사이드 비즈니스 메모를 [business/side-business.md](./business/side-business.md) 로 정리.
- **2단계 스키마·RLS**: 마이그레이션 11개(테이블 49개, DB 함수 24개, Storage 버킷 5개), pgTAP 권한 테스트 94개, 로컬 시드, DB 타입 생성, CI 에 DB 테스트 작업 추가. 클라우드 `collapia-dev` 에 적용하고 API 로 권한 확인.
- 화면 목업 시작: 공용 UI 컴포넌트, 역할별 헤더·푸터 (PR #14, 다른 세션).
- **08 공고 검색 목업** (`/jobs`): 가짜 데이터 24개로 키워드 검색·정렬·필터(PC 사이드바, 모바일 바텀시트+적용 칩)·페이지 번호. 필터 상태는 주소 쿼리가 원본이라 `getJobs(filters)` 만 Supabase 쿼리로 바꾸면 된다(5단계). 모바일 하단 탭(`spec/mobile.md`)과 공용 바텀시트·금액 포맷도 같이 추가.
- **09 공고 상세 목업** (`/jobs/[id]`): 조건표 9칸, 브리프(모바일은 3줄 접기), 레퍼런스 영상 타일, 지원서 질문, 미인증 브랜드 주의 안내, "번역 보기" 토글. 오른쪽 카드(PC)·하단 고정 바(모바일)의 버튼은 보는 사람과 지원 상태로 달라짐: 비로그인 / 크리에이터(지원하기·내 지원서 보기·다시 지원하기·다시 지원할 수 없어요·마감) / 회사·매니저(지원자 보기·수정·마감) / 관리자.

### 논의 · 확인 필요

- 필터의 보수 범위는 `pay_usd_equiv`(달러 환산) 기준이라 화면에 "달러 환산 기준" 안내를 넣음. 와이어프레임 M2 의 플랫폼 5개·PC 의 Reels/Shorts 칩은 12-05 결정(3개)에 맞춰 TikTok·Instagram·YouTube 로 그림.
- 모바일 하단 탭에 "크리에이터 찾기"가 없음(`spec/mobile.md` 5탭 기준). 회사·매니저가 모바일에서 크리에이터 찾기로 가는 길을 어디에 둘지 정해야 함.
- 공고 상세 목업의 남은 것: 저장·마감 버튼은 동작 없음(5단계 `saveJob`·`closeJob`), 레퍼런스는 새 탭 링크(플레이어 임베드는 4단계 링크 파이프라인), 없는 공고 id 는 스트리밍 때문에 HTTP 200 + not-found 화면이라 5단계 ISR 에서 404 상태 코드와 JSON-LD 를 확인. 신고 링크 `/report` 는 아직 없는 화면.
- 모바일 상세는 와이어프레임 M3 의 전용 상단 바(‹ 공고 상세 · 공유) 대신 공용 헤더 + "공고 목록" 링크를 씀. 하단 고정 바가 하단 탭 위를 덮는 방식이라 탭 숨김은 별도 처리 없음.
- 목업 `entities/job` 의 `index.ts` 에 클라이언트·서버 코드가 섞여 있어, 5단계에서 Supabase 서버 쿼리를 붙일 때 클라이언트 번들에 끌려오지 않게 쿼리 진입점을 나눠야 함.
- 메인 컬러 후보 비교(파랑 `#3563EB` / 보라 `#7655E8` / 주황 `#F47738` / 분홍): 보라는 AI 느낌의 대표 색이라 제외하고, 주황은 흰 배경 대비가 약 2.8:1 이라 흰 글자 버튼에 못 쓰는 점을 확인한 뒤 파랑으로 확정.
- 사업자 등록 없이 무료로 모으는 단계: 애드센스(수익), 카카오 로그인 이메일 동의항목의 비즈 앱 요건, Vercel Hobby 의 비상업 조건을 출시 전에 확인.
- 웹 푸시: iPhone 은 홈 화면 앱에서만 받음. Safari 가 아닌 브라우저와 최신 iOS 동작은 실기기로 확인 ([NOTIFICATIONS 1-2장](./architecture/NOTIFICATIONS.md)).
- 테스트 형식(pgTAP · Vitest · Testing Library · Playwright) 안은 제안만 했고 문서에는 아직 없음. (같은 날 pgTAP 은 2단계에서 도입, `npm run test:db`)
- 아직 안 만든 DB 함수: 크리에이터 찾기, 인증 승인·도메인 자동 승인·연락처 열람(9단계), 예약 작업·관리자 통계(10단계), 번역(5단계).
- `collapia-dev` DB 비밀번호가 대화에 한 번 노출됨 → 대시보드에서 재설정 필요.
- 클라우드 DB 적용은 지금 수동(`supabase db push`). 운영 배포 전에 자동화 여부를 다시 정한다.

---

## 2026-12-04

> 당시 기준 기록. 이후 바뀐 것은 괄호에 적었다.

- 로그인 방식 확정: 이메일 + 카카오 (구글은 보류).
- 영상 제한 확정: 최대 1분 30초, 200MB (→ 12-05 MVP 는 직접 업로드 없이 링크로, [ADR-0011](./adr/0011-mvp-video-links.md)).
- 알림 정책 확정: 인앱 + 이메일, 카카오 알림톡은 사업자 등록 후, 수신 동의 분리 (→ 12-05 웹 푸시를 MVP 에 넣고 메일은 3종으로 줄임, [ADR-0012](./adr/0012-mvp-notifications-minimal.md)).
- 지원 상태에서 "최종 후보" 제거, 채팅 연락처 가리지 않음, 상시모집, 플랫폼 5개(TikTok · Instagram · YouTube · Facebook · 네이버 클립) 확정.
- 회사 인증을 필수에서 선택으로 변경 ([ADR-0009](./adr/0009-optional-company-verification.md)).
- 아키텍처 문서 작성: API, NOTIFICATIONS, SECURITY, ADR 0001~0008.
- MVP 기능 명세 초안 작성.
- 와이어프레임 보완: 크리에이터 찾기, 프로필 보기 공용 페이지, 경험 항목, 관리자 화면(공고·회원·신고·대시보드·통계).

## 2026-12-03

- 서비스 이름 COLLAPIA 로 결정 (후보 Collink 제외). `.com` 도메인은 확보 전.
- 기술 스택·프론트엔드 규칙 결정: Next.js + Supabase, FSD, SSR/SSG.
- MVP 와이어프레임 13개 화면 제작.
- 사이드 비즈니스 기획안 작성, 크리에이터 5명 파일럿으로 시작하기로 결정 ([side-business](./business/side-business.md)).
- UGC 크리에이터 프로그램을 운영하는 회사 28곳 리서치.
