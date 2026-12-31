# COLLAPIA 개발 계획 · 착수 전 수정 사항

> 작성일 2026-12-04 · 상태: 초안 · 변경: 2026-12-05 회사 인증 선택화([ADR-0009](./adr/0009-optional-company-verification.md)) 반영
> 기준: [기능 명세](./spec/README.md) · [정책](./policy/README.md) · [ARCHITECTURE](./architecture/ARCHITECTURE.md) · [API](./architecture/API.md) · [SECURITY](./architecture/SECURITY.md) · [CONVENTIONS](./CONVENTIONS.md) · [ADR](./adr/README.md) · `wireframe/` 13개 화면

이 문서는 세 가지를 다룬다.
1. 코드를 쓰기 전에 고칠 설계 문제와 문서 사이 충돌 (1~4장)
2. 개발 순서 (5장)
3. 아직 정해야 할 것 (6장)
4. 배포 후 대시보드에서 할 일 (7장)

스키마는 나중에 바꾸기 가장 비싼 부분이라 **1장은 마이그레이션 작성 전에 끝낸다.**

---

## 0. 전체 판단

구조 자체는 확장하기 좋게 잡혀 있다.

- 입구(Server Action · Route Handler) / 로직(`*.service.ts`) / 규칙(RPC + RLS) 3층 분리 → 나중에 `/api/v1`이나 모바일 앱이 생겨도 같은 규칙을 탄다.
- 선정 이후 단계(계약·납품·정산)를 `applications.status` 에 섞지 않고 별도 테이블로 빼 두었다.
- 금액을 정수(최소 단위)로 저장, 상태 이력 테이블, 에러코드와 HTTP 코드 매핑.

남은 문제는 구조가 아니라 **스키마 세부와 문서끼리의 불일치**다.

---

## 1. 착수 전 수정 (스키마 · 권한) — 중요도 순

> **0단계에서 반영 완료 (2026-12-05)**: 아래 체크한 항목은 ARCHITECTURE 5·6장, API, SECURITY, ADR-0013(RPC 전용 쓰기)에 옮겼다. 마이그레이션은 이제 ARCHITECTURE 5·6장을 기준으로 쓴다. 이 장은 반영 기록으로 남긴다. 체크하지 않은 항목은 보류(1-2, 1-4, 1-9)뿐이다.

### 1-1. 브랜드 연결 · 인증 배지 스키마 (ADR-0009) 🔴

- **배경**: 회사 인증은 게시 조건이 아니라 선택 배지가 됐다. 이전 안(매니저 멤버십별 인증 → 인증 멤버만 게시)은 폐기한다. 대신 "남의 org 이름으로 게시"는 **멤버 연결 수락**으로 막는다.
- **수정**
  - [x] `org_members.status` 에 `requested` 추가 (invited | requested | active), `role_title`(직원 | 외부 매니저·에이전시), `description` 추가
  - [x] `is_org_member(org_id)` 는 `status='active'` 일 때만 참. 게시·지원자 관리·채팅 권한은 이것 하나로 판단 (인증 여부 무관)
  - [x] 연결 요청은 본인이 `requested` 로만 insert, `active` 전환은 해당 org owner/admin 만 (RPC 또는 `with check`)
  - [x] `publish_job` RPC: 미인증 org 면 동시 open 공고 3개 제한, org 행 `for update` 잠금으로 동시 게시 경쟁 방지 → `ORG_POST_LIMIT`
  - [x] `organizations.name_normalized` + 인증된 org 와 같은 이름으로 생성·변경 차단 (트리거 또는 RPC)
  - [x] `verification_requests` 는 org 단위 그대로. `organizations.verification_status` 는 배지·게시 제한에만 사용
- **결정 (2026-12-05)**: 소유자 없는 org 를 실제 브랜드가 넘겨받는 흐름은 MVP 이후. 지금은 아래만 대비
  - [x] `org_members` 에 owner 가 없는 org 허용, `organizations.created_by` 기록
  - [x] owner 가 없는 동안 만든 매니저가 org 편집 (RLS: `owner 없음 and created_by = auth.uid()`)

### 1-2. 채팅 원문을 별도 테이블로 분리 ⏸ 보류

- **보류 (2026-12-05)**: MVP 는 채팅 연락처를 가리지 않기로 해서 `messages.body` 하나만 둔다. 나중에 가리기로 하면 아래 방식으로 한다.
- **문제**: `messages` 한 행에 `body`(원문)와 `body_masked` 가 같이 있다. RLS 는 행 단위라 참여자가 원문 컬럼을 그대로 읽을 수 있고, Realtime `postgres_changes` 도 행 전체를 보낸다 (공식 문서로 재확인 필요).
- **수정**
  - [ ] `messages` 에는 `body_masked` 만 저장
  - [ ] 원문은 `message_originals(message_id, body)` 에 두고 관리자만 읽기 (RLS: `is_admin()`)
  - [ ] 마스킹 + 두 테이블 저장은 `send_message` RPC 한 트랜잭션으로

### 1-3. 여러 테이블을 건드리는 쓰기는 RPC 로만 허용 🔴

- **문제**: ARCHITECTURE 6장의 `applications` insert 정책은 크리에이터가 직접 insert 하는 것을 허용한다. 그러면 채팅방 없는 지원, 상태를 건너뛴 변경이 가능해진다.
- **수정**
  - [x] `applications`, `conversations`, `messages`, `application_status_history`, `offers` 에는 **insert/update 정책을 두지 않는다**
  - [x] 쓰기는 `apply_to_job`, `change_application_status`, `withdraw_application`, `send_offer`, `respond_to_offer` RPC (security definer, 내부에서 `auth.uid()` 확인) 로만
  - [x] ARCHITECTURE 6장 권한표의 해당 칸을 "RPC 전용"으로 수정
  - [x] ADR 추가: "다중 테이블 쓰기는 RPC 전용"

### 1-4. 샘플 영상 Storage 경로 수정 ⏸ 보류

- **보류 (2026-12-05)**: MVP 는 샘플을 구글 드라이브 링크로 받아 `application-samples` 버킷을 쓰지 않는다 (ADR-0011). 샘플 직접 업로드를 다시 열 때 아래대로 한다.
- **문제**: `application-samples/{job_id}/{application_id}/…` 인데, 업로드는 지원서 제출 **전**에 일어나서 `application_id` 가 아직 없다. 경로 규칙도 ARCHITECTURE 7장 / SECURITY 4장 / API 5장이 서로 다르다.
- **수정 (나중)**
  - 경로를 `application-samples/{job_id}/{creator_id}/{uuid}.{ext}` 로 통일
  - Storage RLS: 읽기 = `creator_id = auth.uid()` 또는 `job_id` 의 org 멤버(`active`) / 쓰기 = 본인 경로만

### 1-5. 역할 판단을 `account_type` 에 묶지 않기 🟠

- **결정 (2026-12-05 캔버스와 맞춤)**: 한 계정 여러 역할·역할 전환은 **MVP 제외, 나중에 확장**. MVP 는 한 계정 한 역할이고 바꿀 수 없다. 다만 권한을 `account_type` 단일 컬럼으로 판단하면 나중에 넓히기 어려우므로 판단 방식만 지금 맞춰 둔다.
- **수정**
  - [x] 권한은 **`creator_profiles` / `manager_profiles` / `org_members` 행이 있는지**로 판단
  - [x] `account_type` 은 "가입 시 고른 유형" 기록과 화면 분기 기본값으로만 사용
  - [x] 관리자는 `account_type` 대신 별도 `admins` 테이블 또는 JWT custom claim 검토
  - (나중에 확장) `addRole` Server Action, 상단 메뉴 역할 전환, 자기 org 공고 지원 차단

### 1-6. 통화가 섞인 정렬 · 필터 🟠

- **문제**: 와이어프레임 08 목록에 `₩30,000` 과 `$35` 가 함께 있다. "단가 높은순" 정렬과 금액 범위 필터가 통화를 무시하게 된다.
- **수정**
  - [x] `jobs.pay_usd_equiv`(정렬·필터용 환산값) 컬럼 추가, 게시·수정 시 고정 환율표로 계산
  - [x] 통화별 최소 단위 규칙 명시: USD·EUR = cent, KRW = 원 (소수 없음) → `shared/lib/money.ts`
  - [x] 공고 목록은 **페이지 번호 방식**(1 2 3 다음)으로 확정 (2026-12-05, API 1-4). 정렬은 `(정렬키, id)` 로 고정해 페이지 사이 중복·누락 방지

### 1-7. 한국어 검색 방식 🟡

- **문제**: Postgres 기본 tsvector 는 한국어 형태소 분석이 없어 "핏플랜을" 로 "핏플랜" 이 잡히지 않는다.
- **수정**
  - [x] MVP 는 `pg_trgm` + `ILIKE` (제목·브랜드명 GIN trigram 인덱스)
  - [x] ARCHITECTURE 1장·SECURITY 6장의 `websearch_to_tsquery` 언급 수정
  - [x] 확장 포인트(11장): 검색량이 늘면 Meilisearch 등

### 1-8. 누락 · 보완할 스키마 🟡

API 8장 목록에 아래를 추가한다.

- [x] `manager_profiles` (profile_id, agency_name, manager_type, countries[], specialties[]) — API 에 `updateManagerProfile` 은 있는데 테이블이 없음
- [x] `organizations`: `cover_path`, `description`, `industry` (03 화면)
- [x] `applications.portfolio_item_ids uuid[]` → **연결 테이블 `application_portfolio_items`** 로 변경 (배열은 FK 가 안 걸려 포트폴리오 삭제 시 깨짐). 지원 시점 스냅샷이 필요하면 제목·썸네일도 복사
- [x] `offers`: `unique(job_id, creator_id)`, 제안 후 지원하면 **기존 채팅방 재사용** (채팅방은 브랜드 ↔ 크리에이터 단위, ADR-0015)
- [x] `conversations`: `unique(org_id, creator_id)` (브랜드 ↔ 크리에이터 방 하나, ADR-0015. 처음엔 공고 단위였다가 2026-12-05 변경), 방 단위 차단 `blocked_by`
- [x] `applications`: 부분 유니크 인덱스 `(job_id, creator_id) where status not in ('withdrawn','expired')`. 취소·만료는 재지원 가능, 불합격은 `apply_to_job` 에서 차단, 재지원 시 기존 채팅방 재사용 (2026-12-05 확정)
- [x] `jobs.usage_rights`: enum 4종(`organic | ads_30d | ads_90d | unlimited`) + 상세용 nullable jsonb
- [x] `profiles.status` (`active | suspended`) — SECURITY 7장에서 참조
- [x] 지원서 질문: `job_questions` · `application_answers` · `question_presets` (API 반영 완료). 캔버스 UGC 자동 질문도 여기로
- [x] `jobs.is_rolling` (상시모집, deadline null), 플랫폼 enum 5개 (`tiktok | instagram | youtube | facebook | naver_clip`) (→ 12-05 3개로 축소, policy/README 결정 기록)
- [x] `social_accounts.label`·`description`, `experiences` + `experience_social_accounts` (경험에 SNS 계정 연결)
- [x] 조회수 컬럼은 **두지 않는다** (2026-12-05, 조회수 전부 삭제)
- [x] `applications.status` 에 `expired` 추가 (상시모집 90일 무응답), `application_samples` (드라이브 링크 `url`, `delete_after`. 샘플 보관 규칙, API 5장), `push_subscriptions` (웹 푸시, NOTIFICATIONS 1-1장)
- [x] `verification_requests`: `approved_via` (admin | domain_auto), `post_reviewed_at` (도메인 자동 승인 사후 확인)
- [x] 협업·웜업 (2026-12-05): `collaborations`, `collaboration_steps`, `job_warmup_steps`, `warmup_templates`, 버킷 `warmup-proofs` (ARCHITECTURE 5장, API 3-11장, ADR-0018)
- [x] 피드백·후기 (2026-12-05): `reviews`, `application_notes`, `service_feedback`, `applications.rejection_reason_code`, `messages.kind` 에 `brand_feedback`, 버킷 `feedback-attachments` (ARCHITECTURE 5장, API 3-9장)

### 1-9. 일반인 게시 확장 대비 ⏸ 보류

- **결정 (2026-12-05)**: 일반인(개인 앱 개발자, 1인 셀러 등)이 올리는 것은 **공고가 아니라 게시물**이다 (spec/README "MVP 이후"). 게시물은 공고·지원·선정 흐름과 별개 기능이라 나중에 별도 테이블로 추가한다.
- 그래서 이전 안(개인용 org 를 자동으로 만들어 공고에 붙이기, `organizations.kind`)은 **하지 않는다**. MVP 스키마에서 미리 할 것은 없다.
- 남는 원칙: 권한은 1-5 대로 역할 행으로 판단하고, `account_type in ('company','manager')` 같은 조건을 RLS·RPC 에 쓰지 않는다 (나중에 "개인" 유형을 더하기 쉽게).

---

## 2. 문서끼리 충돌 — 하나로 맞추기

| 항목 | 현재 | 맞출 값 (추천) | 고칠 문서 |
|---|---|---|---|
| 비밀번호 최소 길이 | 스펙 8자 / API·SECURITY 10자 | **10자** (반영 완료 2026-12-05) | - |
| 로그인 후 라우트 | ARCHITECTURE `/company/…`, `/creator/…` / API `/studio/…`, `/me/…` | **API 쪽** (`/me`, `/studio`) (반영 완료 2026-12-05) | - |
| 가입 순서 | 와이어프레임 초안: 가입 화면에서 역할 선택 / ARCHITECTURE: `/onboarding` | **계정 만들기(이메일·카카오) → `/onboarding` 역할 선택 → 정보 입력(회사·매니저도) → 회사 인증 단계(건너뛰기 가능), 매니저는 인증 선택 안내** (2026-12-05 확정, 반영 완료) | - |
| `offers` 범위 | ERD "나중" / API "MVP 포함" | **MVP 포함** (반영 완료 2026-12-05) | - |
| `usage_rights` 타입 | ARCHITECTURE jsonb / API enum | enum + nullable jsonb (반영 완료 2026-12-05) | - |
| `ActionResult.error` 타입 | CONVENTIONS `string` / API `ErrorCode` | **`ErrorCode`** (반영 완료 2026-12-05) | - |
| 도메인 메일 인증 | ARCHITECTURE "자동 승인 가능" / 스펙 "수동" | **자동 승인 + 관리자 사후 확인** (2026-12-05 확정, 반영 완료) | - |
| 샘플 영상 경로 | 세 문서가 다름 | MVP 는 드라이브 링크라 해당 없음 (1-4 보류) | - |
| `face_visible` | ARCHITECTURE bool / API 3단계 | **3단계** (`yes | no | any`) (반영 완료 2026-12-05) | - |
| 인증 필요 범위 | API `🏢✅` 가 게시·지원자 관리에도 붙어 있음 / ADR-0009 는 인증 선택 | 인증은 크리에이터 찾기·프로필 전체·제안·프로필 채팅 요청에만 (반영 완료 2026-12-05) | - |

---

## 3. 와이어프레임 대비 API 누락

API 에 모두 추가함 (2026-12-05).

| 화면 | 필요한 것 | 추가할 API |
|---|---|---|
| 13 지원자 관리 | 카드 클릭 → 지원서 상세 패널 | ② `getApplicationDetail(applicationId)` 🏢 |
| 12 내 지원 현황 | "내 지원서" 버튼 (MVP 이후, 2026-12-05) | ② `getMyApplication(applicationId)` 🎨 |
| 06 관리자 | 상단 메뉴 "공고 관리 · 회원" | 페이지 `/admin/jobs`, `/admin/users` + `adminListJobs`, `adminListUsers` |
| 01 가입 | 이메일 인증 안내·재발송 | 페이지 `/verify-email` + ③ `resendVerificationEmail` |
| 13 지원자 관리 | 공고 선택 드롭다운 | `listMyJobs` 재사용 (명시만) |

---

## 4. 환경 · 외부 서비스 확인 필요

직접 검증하지 못한 항목. 1단계 스캐폴딩 때 확인한다.

- [x] **Next.js 버전** (2026-12-05 1단계 확인): **16.5.0**. `middleware.ts` → **`proxy.ts`** 맞음 (함수 이름 `proxy`, 이벤트 객체 대신 `request` 를 받는 새 형식). `cacheComponents`·`partialPrefetching` 이 기본으로 켜져 있어 캐시는 `'use cache'`·`cacheTag` 로 만든다. nonce CSP 는 캐시와 맞지 않아 정적 CSP 로 (ADR-0019). 코드 전에 `node_modules/next/dist/docs/` 확인 (AGENTS.md)
- [x] **Vercel Cron**: Hobby 는 하루 1회로 알고 있어 예약 작업을 **Supabase pg_cron** 으로 옮김 (ADR-0014, API 4-1장). 마감 판정은 예약 작업에만 맡기지 않고 `apply_to_job` 과 목록 쿼리에서 항상 `deadline > now()` 확인
- [x] **Vercel 요금제** (2026-12-05 공식 문서·약관 확인): Hobby 는 약관 4조 "personal or non-commercial use" 전용인데 "commercial" 의 정의는 약관·요금 문서에 없다. 블로그(roundfigure.tistory.com/177, 2026-11-15)에 따르면 Vercel 도움말 "Why has my account or deployment been paused?" 가 "any deployment used for financial gain" 으로 정의하고 예시로 결제 수령·광고 게재·유료 제작/호스팅·제휴 링크가 주목적인 사이트를 든다 (원문 미확인). 기준은 사업자 등록 여부가 아니라 사용 목적이다. **결정 (2026-12-05)**: 수익이 없는 동안은 공개 운영도 **Hobby** 로 하고, 아래 중 하나가 생기면 **Pro($20/월, 개발자 1명 기준, $20 사용 크레딧 포함)** 로 올린다. ① 구글 애드센스 등 광고를 붙일 때 ② 수수료·결제 등 수익이 생길 때 ③ 사용자가 늘어 Hobby 한도(월 CDN 요청 100만, 데이터 전송 100GB, 함수 호출 100만)의 70% 에 가까워질 때 (Hobby 는 한도를 넘으면 추가 구매 없이 사이트가 멈춤). 공개 출시 전에 Vercel 지원팀에 무료 중개 서비스의 Hobby 사용 가능 여부를 한 번 확인한다. 기본 봇 차단(Bot Protection·AI Bots 규칙, BotID Basic)은 모든 요금제 포함. 사용자 방화벽 규칙은 Hobby 3개 / Pro 40개, 정밀 탐지(BotID Deep Analysis)는 Pro 에서 1,000회당 $1. Pro 포함량: CDN 요청 1,000만/월, 데이터 전송 1TB/월
- [ ] **Supabase Storage**: 서버가 경로를 정하는 업로드 토큰(`createSignedUploadUrl`) 사용 방법. TUS 이어올리기는 영상 직접 업로드를 다시 열 때 확인 (MVP 는 이미지·PDF 만)
- [ ] **번역 (ADR-0017)**: Azure 가입 시 카드 필요 여부, 무료(F0) 한도를 넘었을 때 차단인지 과금인지, 한국어↔영어 품질. Chrome 내장 Translator API 의 ko↔en 양방향 지원 실제 확인
- [x] **Supabase 플랜** (2026-12-05 공식 문서 확인): Free 는 파일 1개 50MB 상한·저장 1GB·전송 5GB·1주 미사용 시 일시정지, Pro($25/월~)는 저장 100GB·전송 250GB·MAU 10만·일시정지 없음. **MVP 는 영상을 업로드받지 않아(ADR-0011) Free 로 시작 가능**(이미지·PDF 는 50MB·1GB 로 충분). 다만 Free 는 자동 백업이 없는 것으로 알고 있어(확인 필요) 실제 사용자 데이터가 쌓이면 Pro 로 올린다
- [ ] **Realtime**: `postgres_changes` 가 RLS 를 적용하는지, 행 전체를 보내는지 (1-2 와 관련)
- [ ] **카카오**: `account_email` 필수 동의에 비즈 앱 전환이 필요한지

---

## 5. 개발 순서

ARCHITECTURE 13장의 순서(공고 → 지원 → 지원자 → 채팅 → 인증)를 따른다.
이유: 인증은 선택 배지라 공고 게시의 선행 조건이 아니고(ADR-0009), 채팅은 회사가 직접 걸어야 열려서(ADR-0020) 지원과 채팅은 서로 독립이다.

> **변경 (2026-12-05)**: 2단계(스키마·RLS) 뒤에 **화면 목업(퍼블리싱)을 먼저** 만든다. 와이어프레임 화면을 가짜 데이터로 먼저 다 만들어 보고, 3단계(가입·로그인)부터 아래 순서대로 실제 DB 를 붙인다. 목업의 가짜 로그인(`entities/viewer` 의 미리보기 역할 쿠키)은 3단계에서 Supabase 세션으로 바꾸고 지운다.

1인 개발 기준으로 화면 하나를 DB부터 UI까지 끝내고 다음으로 넘어간다.

| 단계 | 화면 | 내용 | 완료 기준 |
|---|---|---|---|
| **0. 문서 정리** ✅ | - | 1~3장 반영, ADR-0013(다중 테이블 쓰기 RPC 전용)·ADR-0014(예약 작업 pg_cron) 추가, 6장 결정. 회사 인증 선택화는 ADR-0009 로 반영 (2026-12-05 완료) | 문서끼리 충돌 없음 |
| **1. 기반** ✅ | - | Next.js 16.5 + TS strict(`noUncheckedIndexedAccess`), next-intl 한국어·영어(`/en`, `proxy.ts`, 언어별 정적 생성), FSD 폴더·ESLint 레이어 규칙(boundaries + Public API), Prettier, Tailwind v4 + DESIGN 토큰 + Pretendard, shadcn 설정(`components.json`), Supabase 로컬(`supabase init`, Postgres 17), Supabase 클라이언트 4종(서버 세션 / 공개 캐시용 / 브라우저 / `server-only` admin), 환경변수 검증(zod), `ActionResult`·`ErrorCode`, 정적 CSP·보안 헤더(ADR-0019), CI(lint·typecheck·format·메시지 키·RLS·build·audit), `vercel.json` 서울 리전 (2026-12-05 완료) | `/`(한국어)·`/en` 정적 생성, 영어 브라우저 첫 방문 `/en` 리다이렉트, 보안 헤더 확인, 레이어 위반 린트 오류 확인 |
| **2. 스키마 · RLS** ✅ | - | MVP 전체 테이블 + RLS + RPC 마이그레이션, Storage 버킷·정책, `supabase gen types`, pgTAP 테스트, 시드(인증·미인증 브랜드, 매니저, 공고, 크리에이터), CI 에 DB 테스트 작업 추가 (2026-12-05 완료. 테이블 49개·pgTAP 94개. 크리에이터 찾기·인증 승인·예약 작업 함수는 해당 단계에서, ARCHITECTURE 6장 구현 메모) | "남의 샘플 영상 조회 → 0건", "미인증 브랜드 4번째 공고 open → 실패", "연결 요청 중(`requested`) 매니저가 그 브랜드로 공고 작성 → 실패", "크리에이터가 팀 내부 메모 조회 → 0건", "다른 브랜드가 웜업 인증 사진 조회 → 0건", "웜업 미승인 단계가 있는데 활동 시작 → 실패", "공개 전 상대 후기 조회 → 0건" 테스트 통과 |
| **3. 가입 · 로그인** (코드 완료 2026-12-06, 카카오 설정·Vercel 환경변수 대기) | 01, 01-1~3 | 이메일 가입·로그인, 카카오 OAuth + 콜백, 역할 저장, 이메일 인증 안내, `getViewer`, 보호 경로, 온보딩(역할 선택 → 정보 입력 → 회사 인증 단계 건너뛰기), 역할별 헤더, 우측 상단 프로필 메뉴 | 세 역할로 가입해 각자 첫 화면 진입 |
| **4. 크리에이터 프로필 + 업로드** (프로필 읽기·편집 DB 연결, 프로필 사진 업로드 파이프라인 완료 2026-12-06. 열람 기록·ISR 대기) | 02 | 프로필 편집, SNS 계정 다중 등록, **업로드 파이프라인** (이미지·PDF용 `/api/uploads/sign`·`complete`, 매직바이트 검사, 저장소 코드는 `shared/api/storage` 한 곳에 S3 방식으로), 포트폴리오 **링크** 추가(SNS·드라이브, 플랫폼 플레이어 임베드, CSP `frame-src`), 공개 프로필(기본 정보만 ISR·색인, 검색 노출 끄기 설정, 전체는 본인·인증된 회사·관리자만, 열람 기록) | 포트폴리오 링크 추가 → 공개 프로필에서 재생, 다른 크리에이터 계정으로는 기본 정보만 보임 |
| **5. 브랜드 · 공고** | 03, 04, 07, 09, 08 | org 생성·편집(같은 이름의 인증 org 차단), 매니저 프로필·대행 브랜드 등록, 연결 요청·수락, 앱 내 매니저 초대, 공고 임시저장·게시·마감(게시한 공고 수정은 없음, 2026-12-09 · 미인증 동시 게시 제한, "미인증 브랜드" 표시·주의 안내), 공고 상세(ISR + `revalidateTag`, JSON-LD), 목록·필터·검색·정렬, 관심 공고, 17 브랜드 둘러보기, 공고 제목·브리프 \"번역 보기\" (Chrome 내장 번역 → 서버 `translateText`·Azure, ADR-0017) | 미인증 브랜드로 게시 → 목록에 "미인증 브랜드"로 노출, 마감하면 상세 즉시 갱신 |
| **6. 지원** (DB 연결 완료 2026-12-06: 지원서 제출·내 지원 현황·지원 취소·제안 거절, 지원은 채팅방을 열지 않도록 `apply_to_job` 수정) | 10, 12 | `apply_to_job` RPC (지원 + 샘플 + 답변. 채팅방은 열지 않고, 방이 이미 있을 때만 시스템 메시지, ADR-0020. ~~2단계 DB 함수 수정 필요~~ 반영 완료: `apply_to_job`(2026-12-06)·`send_offer`(2026-12-08)는 방을 열지 않고, 선정한 크리에이터에게 방을 여는 `start_chat_with_selected` 추가(2026-12-08)), 지원서 폼, 지원 취소, 내 지원 현황, 공고 상세의 "이미 지원함" | 지원 → 내 지원 현황에 표시 |
| **7. 지원자 관리** (13 지원자 보드 DB 연결 2026-12-07: 상태 변경·팀 메모·브랜드 의견 `application_feedback`. 2026-12-08: 조건 확인·14 크리에이터 관리·15·16 협업·웜업 제출·인증 사진·후기 쓰기 DB 연결. 2026-12-09: 후기 표시, 07 브랜드 기본 웜업 템플릿. `process_reviews()` 는 10단계 예약 작업) | 13 | 보드·목록 보기, 필터, `change_application_status` RPC, 상태 이력, 지원서 상세 패널, 인앱 알림, 모집 인원 도달 시 마감 안내, 불합격 사유 선택, 팀 내부 메모, **협업·웜업**(선정 시 협업 생성: 단건은 바로 활동 중, 캔버스 UGC 장기는 플랫폼별 활동 계정 등록 + 웜업 단계 복사. 07 웜업 단계 설정·브랜드 기본 템플릿, 15 협업 상세·웜업 제출, 16 내 협업, 14 크리에이터 관리에서 승인·보완 요청·활동 시작·협업 종료, `warmup-proofs`, ADR-0018), 후기는 활동 중 언제든, 후기 쓰기(서로 모르게 작성 → 동시 공개, pg_cron `process_reviews()`), 브랜드 페이지·크리에이터 프로필의 후기 표시 | 상태 변경이 크리에이터 화면에 반영 |
| **8. 채팅 · 제안** (2026-12-08: 대화 목록·방·보내기·읽음·차단·요청 수락, Realtime, 첨부, 선정 크리에이터 채팅, 프로필 채팅 요청·제안 DB 연결, `send_offer` 방 안 열기. 웹 푸시·입력 중 표시 남음. 번역은 MVP 이후로 미룸) | 11, 12, 13 | 대화 목록·방, Realtime 구독, `send_message` RPC (연락처 가림 없음), 미인증 브랜드 주의 안내 고정, 프로필 채팅 요청(수락·거절·14일 만료, 받은 요청 메일), 파일 첨부(이미지·PDF), **새 메시지 웹 푸시**(Service Worker, `push_subscriptions`, 첫 대화 때 권한 요청, **iPhone 홈 화면 추가 안내·추가 방법 시트**, 웹 앱 매니페스트), 읽음 처리, 차단·신고, 제안 보내기·수락·거절, 지원자에게 주는 "브랜드 의견" 카드, 메시지 \"번역 보기\", 모바일 목록 → 대화 2단계 | 지원자와 대화, 모바일에서 대화 상단 "공고 보기"로 이동 |
| **9. 인증 배지 · 관리자 승인 · 의견함** (2026-12-09: 의견 보내기·의견함 A7, 서류 인증 신청·관리자 승인 A2 DB 연결. 도메인 메일 코드 인증·관리자 MFA 남음) | 05, 06, A7 | 도메인 메일 코드 인증 + 자동 승인, 사업자등록증·기타 증빙 업로드, 신청·재신청, 관리자 목록·상세·승인·반려·추가자료, "자동 승인 · 확인 필요" 탭과 배지 취소, 감사 로그, 관리자 MFA, **의견 보내기**(PC 오른쪽 아래 플로팅 버튼·모바일 프로필 메뉴·오류 화면, 스크린샷)와 관리자 A7 의견함·답변 | 신청 → 승인 → 배지 표시, 게시 제한 해제, "인증된 브랜드만" 필터에 노출, 의견 보내기 → 관리자 답변 → 사용자 알림 |
| **10. 출시 준비** | - | **로그인 경계 (2026-12-09 수현)**: ~~브랜드 페이지 후기는 로그인한 사람에게만 보이게~~ (후기를 MVP 이후로 미뤄 지금은 할 일 없음, 2026-12-09)(공고·브랜드 정보는 그대로 공개, [policy/feedback-and-reviews](./policy/feedback-and-reviews.md#누가-보나) 고침), 비로그인 지원 막힘 재확인(지원 화면·액션·RPC 모두 로그인 필요, 2026-12-09 확인)과 로그인 뒤 보던 공고로 돌아오기. 메일 알림(Resend), 초대 메일, 예약 작업(pg_cron: 마감·만료·후기·샘플 링크 정리, Edge Function: 파일 정리. API 4-1장), 관리자 공고·회원·신고·숨김, 레이트리밋(공개 페이지 IP 제한 포함), Turnstile, 랜딩·sitemap(공고·브랜드만)·robots(AI·수집 크롤러 차단)·방화벽 봇 차단 (policy/crawling.md), 약관(크롤링 금지 조항 포함)·개인정보처리방침, Sentry | SECURITY 12장 체크리스트 전부 통과 |

메모
- 인증 배지(9)는 없어도 서비스가 돌아가므로 뒤로 뺐다. 처음엔 관리자 수동 승인과 도메인 메일 자동 승인을 함께 만든다. 미인증 공고 신고·숨김은 출시 전에 반드시 있어야 하므로 10단계에서 빠뜨리지 않는다.
- 6단계에서 채팅 **UI 없이** 채팅 행만 만들어 두면 8단계는 UI 작업만 남는다.
- 4단계 업로드 파이프라인(이미지·PDF)은 채팅 첨부(8) · 증빙(9)에서 그대로 재사용한다. 영상은 MVP 에서 링크로만 받는다 (ADR-0011).

---

## 6. 결정 필요

착수 전에 정할 것 (스키마에 영향)

- [x] **소유자 없는 org 처리** → MVP 이후, 스키마만 대비 (2026-12-05, 1-1)
- [x] **복수 역할 허용 여부** → MVP 제외, 나중에 확장 (2026-12-05, 1-5)
- [x] **지원 취소 후 재지원** → 취소·만료는 가능, 불합격은 불가 (2026-12-05, 1-8)
- [x] **채팅 연락처 가림** → MVP 는 가리지 않음 (2026-12-05). 수수료 도입 시 다시 정함 (policy/chat.md). 1-2 보류
- [x] **선정 후 계약·정산** → MVP 제외 (2026-12-05). 금액·통화 컬럼만 지금처럼 둔다

개발 중에 정해도 되는 것 (ARCHITECTURE 13장 등에서 가져옴. 제품·운영 결정의 기준 목록은 [policy/README 결정 기록](./policy/README.md#결정-기록))

- [x] 프로필에서 회사가 건 채팅 → 크리에이터 수락 필요, 14일 무응답 시 만료 (2026-12-05)
- [x] 모바일 웹 규칙 → 필터 바텀시트, 하단 탭, 채팅 목록 → 대화(상단에 "공고 보기") (2026-12-05, spec/mobile.md)
- [x] 디자인 색상 → `docs/DESIGN.md` 로 결정 (메인 #3563EB, 중립색, 상태색. 2026-12-05). 남은 디자인 결정(다크 모드, 로고, 화면별 톤, 대비 검증)은 DESIGN.md 7장
  - 변경 (2026-12-06): 메인 색을 바이올렛 `#6D42F5` 로 바꾸고 로고·파비콘을 확정함 ([DESIGN.md](./DESIGN.md) 5장·8장)
- [x] 07 영상 길이 → 초 단위 직접 입력 (1~90초, 15·30·60초 빠른 선택) (2026-12-05)
- [x] 샘플 영상 보관 → 지원 단위 삭제 (2026-12-05, API 5장)
- [x] 조회수 → 전부 삭제, 입력·표시 없음 (2026-12-05)
- [x] 도메인 메일 인증 → 자동 승인 + 관리자 사후 확인 (2026-12-05)
- [x] 미인증 브랜드 동시 게시 공고 수 → 3개 (2026-12-05)
- [x] 공고 검색 기본 정렬에서 인증 브랜드 우선 → 하지 않음 (2026-12-05)
- [ ] `.com` 도메인 확보
- [x] ADR 번호 중복 정리: 회사 인증 ADR 을 `0009-optional-company-verification` 으로 변경 (2026-12-05)

---

### 6-1. MVP 이후로 넘긴 것 (2026-12-06, 수현)

5단계 구현 중 "지금은 없어도 된다"고 정한 것. 필요해지면 그때 기획해서 넣는다.

- **관심 공고 저장**: 공고 상세의 "관심 공고 저장" 버튼과 저장한 공고 목록. 명세에는 버튼 한 줄뿐이고 모아 보는 화면이 없다. (`saved_jobs` 테이블은 남겨 둔다) — 2026-12-09 (수현): 원래 결정대로 MVP 이후. #106 에서 연결한 저장 버튼은 `SAVED_JOBS_ENABLED = false` 로 숨김 (저장 액션·`saved_jobs` 는 남김). 켤 때 저장 목록 화면을 함께 만든다.
- **초대 메일, 연결 요청·초대 알림**: 매니저 연결 요청·초대를 받는 쪽 알림(서비스 안·이메일). MVP 메일은 3종만 ([ADR-0012](./adr/0012-mvp-notifications-minimal.md)).
- **연결 요청 거절 기록과 다시 요청 7일 대기**: 거절하면 요청 행이 지워지고 대기 기간은 적용하지 않는다.
- **담당 해제 때 담당 공고 이관**: 해제해도 이미 올린 공고는 그대로 남는다.
- **COLLAPIA 아이디로 매니저 초대**: 이메일로만 초대한다. 가입자 검색이 생기면 추가.
- **사용자 글 "번역 보기"** (2026-12-09, 수현): 채팅 메시지·공고 본문·지원서 답변의 번역 버튼을 출시 때 숨긴다 (`shared/config/features` 의 `TRANSLATION_ENABLED = false`, 코드는 남김). 다시 켤 때 번역 API(Azure) 연결·사용자당 하루 한도·번역문 캐시를 붙인다 ([policy/language-and-translation](./policy/language-and-translation.md#번역-보기), [ADR-0017](./adr/0017-user-content-translation.md)). UI 언어(한국어·영어)는 그대로.
- **후기** (2026-12-09, 수현): 협업 후기 쓰기·표시·후기 알림을 출시 때 숨긴다 (`REVIEWS_ENABLED = false`, 테이블·RPC·쓰기 화면은 남김). 다시 켤 때 `process_reviews()` 예약 작업 등록, 브랜드 페이지 후기 로그인 경계, 협업 안내 문구의 후기 안내를 함께 한다 ([policy/feedback-and-reviews](./policy/feedback-and-reviews.md#후기)).
- **게시한 공고 수정** (2026-12-09, 수현): 넣지 않는다. 공고 상세의 "수정" 버튼을 뺐고, 바꿔야 하면 마감하고 새로 올린다. 만들어 둔 수정 화면·`update_open_job` RPC 는 머지하지 않았다 (닫은 PR #119). 다시 넣을 때 지원자 알림·지원자가 있을 때 막을 칸을 정한다.
- **광고 표기 규칙** (2026-12-07, 수현): 광고 표기를 끌 수 없는 기본 규칙으로 두지 않는다. 가입·공고 게시 고지와 동의 체크의 광고 표기 문구, 회사용 안내 페이지(`/guide/brands/ad-disclosure`), 조건서 4조(광고 표기)와 크리에이터 표기 체크, 신고 사유 2개(광고 표기 없음·삭제 요구)와 위반 처리, 이용약관 제17~19조를 뺐다. 다시 검토할 때 이전 초안은 [policy/ad-disclosure](./policy/ad-disclosure.md), 결정은 [ADR-0021 변경 기록](./adr/0021-collaboration-agreement-and-ad-disclosure.md#변경-기록). 협업 계약(조건 확인)은 그대로 MVP 에 있다.
- **공고 브리프 마크다운** (2026-12-22, 수현): 브리프에 `##` 소제목 · `**굵게**` · `-` 목록 같은 마크다운을 쓰게 하는 것은 MVP 이후. 지금은 일반 글자로만 보이고(줄바꿈만 유지) 마크다운 라이브러리도 없다. 만들 때: 허용 문법을 소제목 · 굵게 · 목록으로 제한하고 링크 · 이미지 · 표 · HTML 은 막는다(스팸 · 피싱 방지). 공고 상세의 브리프 표시와 3줄 접힘, 작성 화면 안내(필요하면 미리보기), 목록 카드 · 검색엔진용 설명(기호 벗기기), 운영팀 번역 · 원문 보기가 같은 렌더러를 쓰게 맞추고, 허용 문법은 `docs/policy/jobs-and-applications.md` 에 적는다.

### 6-2. 나중에 할 일 (2026-12-08, 수현)

급하지 않지만 잊지 않으려고 적어 둔 정리 작업.

- **협업 조건 용어 정리**: 조건 동의는 정식 계약서가 아닌데(2026-12-08 결정, [policy/collaboration-agreement](./policy/collaboration-agreement.md#무엇인가)), 문서·화면·메시지가 여전히 "협업 계약", "이 계약의 당사자" 라고 부른다. "협업 조건" 쪽으로 바꿀지 출시 전 변호사 검토 때 함께 정하고, 정하면 정책·약관·명세·`messages` 를 한 번에 바꾼다.
- **메시지 파일 나누기**: `messages/ko.json`·`en.json` 이 한 파일에 3,300줄이라 찾기·충돌이 잦다. 화면·기능 위치별 파일(예: `messages/ko/collabs.json`)로 나누고 `src/shared/i18n/request.ts` 에서 합친다. 메시지 타입(`src/shared/i18n/types.d.ts`)과 `check:messages` 스크립트도 맞춘다. 공용 파일을 크게 바꾸는 작업이라 다른 브랜치가 열려 있지 않을 때 단독 PR 로.

---

## 7. 배포 후 할 일 (대시보드 설정)

코드가 아니라 각 서비스 대시보드에서 하는 일. 처음 운영 환경에 배포한 뒤, 출시 전에 끝낸다.

### 7-1. Vercel 방화벽 (Firewall 탭)

기준: [policy/crawling.md](./policy/crawling.md). 새 규칙은 **기록만(log) → 미리보기 환경에서 차단 → 운영 환경에서 차단** 순서로 켠다. 실제 사용자나 검색엔진이 막히지 않는지 Firewall 트래픽 화면에서 확인하고 다음 단계로 넘어간다.

- [ ] **AI Bots 규칙** 켜기: 기록 → 차단(deny)
- [ ] **Bot Protection 규칙** 켜기: 기록 → 확인 화면(challenge). 검증된 검색엔진 봇은 자동 통과하는지 확인
- [ ] 사용자 규칙 ① **공개 페이지 IP 한도**: 로그인 안 한 요청, IP 당 1분 60페이지(초안) 초과 시 확인 화면. 몇 주 기록 후 숫자 조정
- [ ] 사용자 규칙 ② **로그인·가입·비밀번호 찾기 한도**: IP 당 1분 5회
- [ ] 사용자 규칙 ③ **업로드 요청 한도** (`/api/uploads/sign`)
- [ ] BotID 를 크리에이터 찾기·프로필 열람에 연결 (기본 무료, 정밀 탐지는 1,000회당 $1 이라 필요할 때만)
- [ ] 비상시 Attack Mode 켜는 방법 익혀 두기 (대시보드에서 직접 켬)

### 7-2. 검색엔진 등록

- [ ] Google Search Console, 네이버 서치어드바이저에 사이트 등록, `sitemap.xml` 제출
- [ ] `robots.txt` 에서 AI 크롤러 차단이 적용됐는지 확인

### 7-3. 요금제 · 외부 서비스

- [ ] Vercel 은 Hobby 로 운영하다 광고(애드센스)·수익이 생기거나 사용량이 Hobby 한도의 70% 에 가까워지면 Pro 로 올리기 (4장). 공개 전에 Vercel 지원팀 확인. Supabase 는 Free 로 시작하고 사용자 데이터가 쌓이면 Pro
- [ ] Vercel 사용량 화면(Usage)을 주 1회 확인하거나 사용량 알림 설정 (Hobby 한도 초과 시 사이트가 멈추므로)
- [ ] (애드센스를 붙일 때) Vercel Pro 전환, CSP 에 애드센스 도메인 추가 (SECURITY 9장), 개인정보처리방침에 광고 쿠키 고지
- [ ] Supabase 클라우드 프로젝트 2개를 **서울(`ap-northeast-2`)** 에: `collapia-dev`(`dev` 브랜치용), `collapia-prod`(`main` 브랜치용). 리전은 만든 뒤 바꿀 수 없음 — 첫 프로젝트가 시드니(`ap-southeast-2`)로 만들어져 다시 만들고 삭제 (2026-12-05). `vercel.json` 의 `icn1` 이 쓰는 요금제에서 적용되는지 배포 로그로 확인
- [ ] Vercel 환경변수 등록: Production(=`main`)에는 `collapia-prod` 값, Preview 의 `dev` 브랜치에는 `collapia-dev` 값 — `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `ADMIN_EMAILS` (`.env.example`). 로컬 `.env.local` 은 로컬 DB 또는 `collapia-dev`
- [ ] Supabase 버킷별 파일 크기·형식 제한 설정 (이미지·PDF, 영상 MIME 없음)
- [ ] **협업 영상 관리를 켜기 전(2027-01 유료 출시, 2026-12-25)**: Supabase **Pro 로 올리기** (Free 는 파일당 50MB·저장 1GB 라 200MB 영상 못 받음), 협업 영상 버킷(비공개, MP4·MOV 200MB) 설정, 이어올리기(TUS) 확인 (위 4장), `features.ts` 의 영상 관리 스위치 켜기, 결제·가격 정하기 ([policy 열린 결정](./policy/README.md#열린-결정))
- [ ] Supabase Auth 메일 발송을 Resend SMTP 로 연결 (기본 발송기는 개발용으로 알고 있음)
- [ ] 웹 푸시 VAPID 키 생성·환경변수 등록 (코드는 2026-12-22 구현. 개발용 키는 로컬 `.env.local` 에 있고, Vercel Production · Preview 에 `NEXT_PUBLIC_VAPID_PUBLIC_KEY` · `VAPID_PRIVATE_KEY` · `VAPID_SUBJECT` 를 등록해야 동작한다)
- [ ] 웹 앱 매니페스트(`display: standalone`)·앱 아이콘(180×180 포함) 준비, iPhone 홈 화면 추가 안내 그림 4장 제작 (NOTIFICATIONS 1-2장)
- [ ] iPhone 실기기로 확인: 홈 화면 추가 → 로그인 → 푸시 허용 → 알림 수신, Safari 가 아닌 브라우저에서의 동작
- [ ] 카카오 디벨로퍼스·Supabase Auth 에 운영 도메인 리다이렉트 주소 등록
- [ ] **Supabase Auth > URL Configuration (3단계 로그인에 필요, 2026-12-06)**: Site URL 과 Redirect URLs 에 `http://localhost:3000/api/auth/callback`, 그 프로젝트의 Vercel 주소(`https://<주소>/api/auth/callback`)를 등록한다. 등록하지 않으면 비밀번호 재설정·가입 인증 메일 링크가 로그인으로 돌아오지 못한다. `Confirm email` 은 켠 채로 둔다 (지금 켜져 있음)
- [ ] Resend 발송 도메인 인증 (SPF·DKIM). 무료는 하루 100통·월 3,000통이라 출시 전 사용량 보고 Pro($20/월, 5만 통) 결정
- [ ] Azure AI Translator 무료(F0) 리소스 만들기, `AZURE_TRANSLATOR_KEY` 서버 환경변수 등록, 비용 알림 설정
- [ ] 비용 알림 설정 (Vercel 사용량 알림, Supabase 지출 한도)
