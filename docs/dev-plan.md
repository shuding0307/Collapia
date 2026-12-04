# COLLAPIA 개발 계획 · 착수 전 수정 사항

> 작성일 2026-12-04 · 상태: 초안 · 변경: 2026-12-05 회사 인증 선택화([ADR-0008](./adr/0008-optional-company-verification.md)) 반영
> 기준: [mvp-spec.md](./mvp-spec.md) · [ARCHITECTURE](./architecture/ARCHITECTURE.md) · [API](./architecture/API.md) · [SECURITY](./architecture/SECURITY.md) · [CONVENTIONS](./CONVENTIONS.md) · [ADR](./adr/README.md) · `wireframe/` 13개 화면

이 문서는 세 가지를 다룬다.
1. 코드를 쓰기 전에 고칠 설계 문제와 문서 사이 충돌 (1~4장)
2. 개발 순서 (5장)
3. 아직 정해야 할 것 (6장)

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

### 1-1. 브랜드 연결 · 인증 배지 스키마 (ADR-0008) 🔴

- **배경**: 회사 인증은 게시 조건이 아니라 선택 배지가 됐다. 이전 안(매니저 멤버십별 인증 → 인증 멤버만 게시)은 폐기한다. 대신 "남의 org 이름으로 게시"는 **멤버 연결 수락**으로 막는다.
- **수정**
  - [ ] `org_members.status` 에 `requested` 추가 (invited | requested | active), `role_title`(직원 | 외부 매니저·에이전시), `description` 추가
  - [ ] `is_org_member(org_id)` 는 `status='active'` 일 때만 참. 게시·지원자 관리·채팅 권한은 이것 하나로 판단 (인증 여부 무관)
  - [ ] 연결 요청은 본인이 `requested` 로만 insert, `active` 전환은 해당 org owner/admin 만 (RPC 또는 `with check`)
  - [ ] `publish_job` RPC: 미인증 org 면 동시 open 공고 3개 제한, org 행 `for update` 잠금으로 동시 게시 경쟁 방지 → `ORG_POST_LIMIT`
  - [ ] `organizations.name_normalized` + 인증된 org 와 같은 이름으로 생성·변경 차단 (트리거 또는 RPC)
  - [ ] `verification_requests` 는 org 단위 그대로. `organizations.verification_status` 는 배지·게시 제한에만 사용
- **결정 (2026-12-05)**: 소유자 없는 org 를 실제 브랜드가 넘겨받는 흐름은 MVP 이후. 지금은 아래만 대비
  - [ ] `org_members` 에 owner 가 없는 org 허용, `organizations.created_by` 기록
  - [ ] owner 가 없는 동안 만든 매니저가 org 편집 (RLS: `owner 없음 and created_by = auth.uid()`)

### 1-2. 채팅 원문을 별도 테이블로 분리 🔴

- **문제**: `messages` 한 행에 `body`(원문)와 `body_masked` 가 같이 있다. RLS 는 행 단위라 참여자가 원문 컬럼을 그대로 읽을 수 있고, Realtime `postgres_changes` 도 행 전체를 보낸다 (공식 문서로 재확인 필요).
- **수정**
  - [ ] `messages` 에는 `body_masked` 만 저장
  - [ ] 원문은 `message_originals(message_id, body)` 에 두고 관리자만 읽기 (RLS: `is_admin()`)
  - [ ] 마스킹 + 두 테이블 저장은 `send_message` RPC 한 트랜잭션으로

### 1-3. 여러 테이블을 건드리는 쓰기는 RPC 로만 허용 🔴

- **문제**: ARCHITECTURE 6장의 `applications` insert 정책은 크리에이터가 직접 insert 하는 것을 허용한다. 그러면 채팅방 없는 지원, 상태를 건너뛴 변경이 가능해진다.
- **수정**
  - [ ] `applications`, `conversations`, `conversation_participants`, `application_status_history`, `offers` 에는 **insert/update 정책을 두지 않는다**
  - [ ] 쓰기는 `apply_to_job`, `change_application_status`, `withdraw_application`, `send_offer`, `respond_to_offer` RPC (security definer, 내부에서 `auth.uid()` 확인) 로만
  - [ ] ARCHITECTURE 6장 권한표의 해당 칸을 "RPC 전용"으로 수정
  - [ ] ADR 추가: "다중 테이블 쓰기는 RPC 전용"

### 1-4. 샘플 영상 Storage 경로 수정 🟠

- **문제**: `application-samples/{job_id}/{application_id}/…` 인데, 업로드는 지원서 제출 **전**에 일어나서 `application_id` 가 아직 없다. 경로 규칙도 ARCHITECTURE 7장 / SECURITY 4장 / API 5장이 서로 다르다.
- **수정**
  - [ ] 경로를 `application-samples/{job_id}/{creator_id}/{uuid}.{ext}` 로 통일
  - [ ] Storage RLS: 읽기 = `creator_id = auth.uid()` 또는 `job_id` 의 org 멤버(`active`) / 쓰기 = 본인 경로만
  - [ ] 세 문서의 경로 표기 통일

### 1-5. 역할 판단을 `account_type` 에 묶지 않기 🟠

- **결정 (2026-12-05)**: 한 사람이 크리에이터와 회사·매니저를 함께 하는 것을 **허용**. 그래서 이 항목은 선택이 아니라 필수다. 권한을 `account_type` 단일 컬럼으로 판단하면 RLS·화면이 한 역할만 가정하게 된다.
- **수정**
  - [ ] 권한은 **`creator_profiles` / `manager_profiles` / `org_members` 행이 있는지**로 판단
  - [ ] `account_type` 은 "가입 시 고른 유형" 기록과 화면 분기 기본값으로만 사용
  - [ ] 관리자는 `account_type` 대신 별도 `admins` 테이블 또는 JWT custom claim 검토
  - [ ] `addRole` Server Action 추가 (API 3-1), 상단 메뉴 역할 전환 (3단계)
  - [ ] `apply_to_job`·`send_offer` 에서 자기가 `active` 멤버인 org 의 공고면 차단 (자기 공고 지원·자기 자신과 채팅 방지)

### 1-6. 통화가 섞인 정렬 · 필터 🟠

- **문제**: 와이어프레임 08 목록에 `₩30,000` 과 `$35` 가 함께 있다. "단가 높은순" 정렬과 금액 범위 필터가 통화를 무시하게 된다.
- **수정**
  - [ ] `jobs.pay_usd_equiv`(정렬·필터용 환산값) 컬럼 추가, 게시·수정 시 고정 환율표로 계산
  - [ ] 통화별 최소 단위 규칙 명시: USD·EUR = cent, KRW = 원 (소수 없음) → `shared/lib/money.ts`
  - [x] 공고 목록은 **페이지 번호 방식**(1 2 3 다음)으로 확정 (2026-12-05, API 1-4). 정렬은 `(정렬키, id)` 로 고정해 페이지 사이 중복·누락 방지

### 1-7. 한국어 검색 방식 🟡

- **문제**: Postgres 기본 tsvector 는 한국어 형태소 분석이 없어 "핏플랜을" 로 "핏플랜" 이 잡히지 않는다.
- **수정**
  - [ ] MVP 는 `pg_trgm` + `ILIKE` (제목·브랜드명 GIN trigram 인덱스)
  - [ ] ARCHITECTURE 1장·SECURITY 6장의 `websearch_to_tsquery` 언급 수정
  - [ ] 확장 포인트(11장): 검색량이 늘면 Meilisearch 등

### 1-8. 누락 · 보완할 스키마 🟡

API 8장 목록에 아래를 추가한다.

- [ ] `manager_profiles` (profile_id, agency_name, manager_type, countries[], specialties[]) — API 에 `updateManagerProfile` 은 있는데 테이블이 없음
- [ ] `organizations`: `cover_path`, `description`, `industry` (03 화면)
- [ ] `portfolio_items`: `view_count` (02 화면 "조회수 12.4K")
- [ ] `applications.portfolio_item_ids uuid[]` → **연결 테이블 `application_portfolio_items`** 로 변경 (배열은 FK 가 안 걸려 포트폴리오 삭제 시 깨짐). 지원 시점 스냅샷이 필요하면 제목·썸네일도 복사
- [ ] `offers`: `unique(job_id, creator_id)`, 제안 후 지원하면 **기존 채팅방 재사용** ("공고당 채팅방 1개")
- [ ] `conversations`: `unique(job_id, creator_id)` 성격의 제약
- [ ] `applications` 의 `unique(job_id, creator_id)`: 지원 취소 후 재지원 허용 여부 결정 → 허용하면 `withdrawn` 제외 부분 유니크 인덱스 (6장)
- [ ] `jobs.usage_rights`: enum 4종(`organic | ads_30d | ads_90d | unlimited`) + 상세용 nullable jsonb
- [ ] `profiles.status` (`active | suspended`) — SECURITY 7장에서 참조
- [ ] `jobs.application_questions jsonb` — 캔버스 UGC 자동 질문을 공고에 저장 (지원서 질문이 공고마다 늘어날 대비)
- [ ] `applications.status` 에 `expired` 추가 (상시모집 90일 무응답), `application_videos.delete_after` (샘플 보관 규칙, API 5장)
- [ ] `verification_requests`: `approved_via` (admin | domain_auto), `post_reviewed_at` (도메인 자동 승인 사후 확인)

### 1-9. 일반인 게시 확장 대비 🟡

- **배경**: MVP 이후 일반인(개인 앱 개발자, 1인 셀러 등)도 공고를 올릴 수 있게 열 계획 (mvp-spec 5장).
- **수정** (지금은 컬럼과 원칙만, 화면·가입 유형은 나중)
  - [ ] `organizations.kind` enum(`brand | individual`, 기본 `brand`)
  - [ ] `jobs.org_id` 는 NOT NULL 유지. 개인은 나중에 개인용 org 를 자동 생성해 붙인다 → 공고·지원·채팅 RLS 를 바꿀 필요 없음
  - [ ] 권한은 1-5 원칙대로 `org_members` 로 판단 (`account_type in ('company','manager')` 같은 조건을 RLS·RPC 에 쓰지 않기)
  - [ ] 화면 문구에서 "브랜드"를 컴포넌트 안에 하드코딩하지 말고 `org.kind` 로 표시명 분기할 수 있게

---

## 2. 문서끼리 충돌 — 하나로 맞추기

| 항목 | 현재 | 맞출 값 (추천) | 고칠 문서 |
|---|---|---|---|
| 비밀번호 최소 길이 | 스펙 8자 / API·SECURITY 10자 | **10자** | mvp-spec, 와이어프레임 01 |
| 로그인 후 라우트 | ARCHITECTURE `/company/…`, `/creator/…` / API `/studio/…`, `/me/…` | **API 쪽** (`/me`, `/studio`) | ARCHITECTURE 4장, CONVENTIONS 5장 예시 |
| 역할 선택 시점 | 와이어프레임: 가입 화면 / ARCHITECTURE: `/onboarding` | **가입 화면**. 카카오는 OAuth 전에 역할을 쿠키에 저장 → 콜백에서 반영, 없으면 `/onboarding` | ARCHITECTURE 9장 |
| `offers` 범위 | ERD "나중" / API "MVP 포함" | **MVP 포함** | ARCHITECTURE 5장 |
| `usage_rights` 타입 | ARCHITECTURE jsonb / API enum | enum + nullable jsonb (1-8) | 둘 다 |
| `ActionResult.error` 타입 | CONVENTIONS `string` / API `ErrorCode` | **`ErrorCode`** | CONVENTIONS 6장 |
| 도메인 메일 인증 | ARCHITECTURE "자동 승인 가능" / 스펙 "수동" | **자동 승인 + 관리자 사후 확인** (2026-12-05 확정, 반영 완료) | - |
| 샘플 영상 경로 | 세 문서가 다름 | 1-4 참고 | ARCHITECTURE 7장, SECURITY 4장, API 5장 |
| `face_visible` | ARCHITECTURE bool / API 3단계 | **3단계** (`yes | no | any`) | ARCHITECTURE 5장 |

---

## 3. 와이어프레임 대비 API 누락

| 화면 | 필요한 것 | 추가할 API |
|---|---|---|
| 13 지원자 관리 | 카드 클릭 → 지원서 상세 패널 | ② `getApplicationDetail(applicationId)` 🏢 |
| 12 내 지원 현황 | "내 지원서" 버튼 | ② `getMyApplication(applicationId)` 🎨 |
| 06 관리자 | 상단 메뉴 "공고 관리 · 회원" | 페이지 `/admin/jobs`, `/admin/users` + `adminListJobs`, `adminListUsers` |
| 01 가입 | 이메일 인증 안내·재발송 | 페이지 `/verify-email` + ③ `resendVerificationEmail` |
| 13 지원자 관리 | 공고 선택 드롭다운 | `listMyJobs` 재사용 (명시만) |

---

## 4. 환경 · 외부 서비스 확인 필요

직접 검증하지 못한 항목. 1단계 스캐폴딩 때 확인한다.

- [ ] **Next.js 버전**: 16 부터 `middleware.ts` → `proxy.ts` 로 이름이 바뀐 것으로 알고 있음. 쓸 버전 문서로 확인 후 ARCHITECTURE·API 표기 수정
- [ ] **Vercel Cron**: Hobby 플랜은 하루 1회 제한으로 알고 있음. 마감 판정을 크론에만 맡기지 않고, `apply_to_job` 과 목록 쿼리에서 항상 `deadline > now()` 확인
- [ ] **Supabase Storage**: 서버가 경로를 정하는 업로드 토큰(`createSignedUploadUrl`)과 TUS 이어올리기를 함께 쓸 수 있는지
- [ ] **Supabase 플랜**: 파일 1개 200MB 허용 여부
- [ ] **Realtime**: `postgres_changes` 가 RLS 를 적용하는지, 행 전체를 보내는지 (1-2 와 관련)
- [ ] **카카오**: `account_email` 필수 동의에 비즈 앱 전환이 필요한지

---

## 5. 개발 순서

ARCHITECTURE 13장의 순서(공고 → 지원 → 지원자 → 채팅 → 인증)를 따른다.
이유: 인증은 선택 배지라 공고 게시의 선행 조건이 아니고(ADR-0008), **지원을 만들면 채팅방이 함께 생성**되므로 지원 → 채팅 순이 자연스럽다.

1인 개발 기준으로 화면 하나를 DB부터 UI까지 끝내고 다음으로 넘어간다.

| 단계 | 화면 | 내용 | 완료 기준 |
|---|---|---|---|
| **0. 문서 정리** | - | 1~3장 반영, ADR 추가 (다중 테이블 쓰기 RPC 전용), 6장 결정. 회사 인증 선택화는 ADR-0008 로 반영 완료 | 문서끼리 충돌 없음 |
| **1. 기반** | - | Next.js 생성, TS strict, eslint boundaries, Prettier, Tailwind + shadcn, Pretendard 폰트, Supabase 로컬(CLI), Supabase 클라이언트 3종(서버 세션용 / 쿠키 안 읽는 공개용 / `server-only` admin), `ActionResult`·`ErrorCode`, 보안 헤더, CI (lint · typecheck · RLS 꺼진 테이블 검출) | 빈 앱이 CI 통과 |
| **2. 스키마 · RLS** | - | MVP 전체 테이블 + RLS + RPC 마이그레이션, Storage 버킷·정책, `supabase gen types`, pgTAP 테스트, 시드(인증·미인증 브랜드, 매니저, 공고, 크리에이터) | "남의 샘플 영상 조회 → 0건", "미인증 브랜드 4번째 공고 open → 실패", "연결 요청 중(`requested`) 매니저가 그 브랜드로 공고 작성 → 실패" 테스트 통과 |
| **3. 가입 · 로그인** | 01 | 이메일 가입·로그인, 카카오 OAuth + 콜백, 역할 저장, 이메일 인증 안내, `getViewer`, 보호 경로, 역할별 헤더 + 역할 전환·역할 추가(`addRole`) | 세 역할로 가입해 각자 첫 화면 진입 |
| **4. 크리에이터 프로필 + 업로드** | 02 | 프로필 편집, SNS 계정 다중 등록, **업로드 파이프라인** (`/api/uploads/sign`·`complete`, 매직바이트·90초 검사), 포트폴리오, 공개 프로필(ISR) | 포트폴리오 영상 업로드 → 공개 프로필에서 재생 |
| **5. 브랜드 · 공고** | 03, 04, 07, 09, 08 | org 생성·편집(같은 이름의 인증 org 차단), 매니저 프로필·대행 브랜드 등록, 연결 요청·수락, 앱 내 매니저 초대, 공고 임시저장·게시·수정·마감(미인증 동시 게시 제한, "미인증 브랜드" 표시·주의 안내), 공고 상세(ISR + `revalidateTag`, JSON-LD), 목록·필터·검색·정렬, 관심 공고 | 미인증 브랜드로 게시 → 목록에 "미인증 브랜드"로 노출, 수정하면 상세 즉시 갱신 |
| **6. 지원** | 10, 12 | `apply_to_job` RPC (지원 + 샘플 + 채팅방·참여자·시스템 메시지 행 생성), 지원서 폼, 지원 취소, 내 지원 현황, 공고 상세의 "이미 지원함" | 지원 → 내 지원 현황에 표시 |
| **7. 지원자 관리** | 13 | 보드·목록 보기, 필터, `change_application_status` RPC, 상태 이력, 지원서 상세 패널, 인앱 알림, 모집 인원 도달 시 마감 안내 | 상태 변경이 크리에이터 화면에 반영 |
| **8. 채팅 · 제안** | 11, 12, 13 | 대화 목록·방, Realtime 구독, `send_message` RPC + 연락처 마스킹, 미인증 브랜드 주의 안내 고정, 파일 첨부, 읽음 처리, 차단·신고, 제안 보내기·수락·거절 | 지원자와 대화, 전화번호가 ●●●로 표시 |
| **9. 인증 배지 · 관리자 승인** | 05, 06 | 도메인 메일 코드 인증 + 자동 승인, 사업자등록증·기타 증빙 업로드, 신청·재신청, 관리자 목록·상세·승인·반려·추가자료, "자동 승인 · 확인 필요" 탭과 배지 취소, 감사 로그, 관리자 MFA | 신청 → 승인 → 배지 표시, 게시 제한 해제, "인증된 브랜드만" 필터에 노출 |
| **10. 출시 준비** | - | 메일 알림(Resend), 초대 메일, 크론(마감·정리·샘플 삭제·상시모집 만료), 관리자 공고·회원·신고·숨김, 레이트리밋, Turnstile, 랜딩·sitemap·robots, 약관·개인정보처리방침, Sentry | SECURITY 12장 체크리스트 전부 통과 |

메모
- 인증 배지(9)는 없어도 서비스가 돌아가므로 뒤로 뺐다. 처음엔 관리자 수동 승인과 도메인 메일 자동 승인을 함께 만든다. 미인증 공고 신고·숨김은 출시 전에 반드시 있어야 하므로 10단계에서 빠뜨리지 않는다.
- 6단계에서 채팅 **UI 없이** 채팅 행만 만들어 두면 8단계는 UI 작업만 남는다.
- 4단계 업로드 파이프라인은 샘플 영상(6) · 채팅 첨부(8) · 증빙(9)에서 그대로 재사용한다.

---

## 6. 결정 필요

착수 전에 정할 것 (스키마에 영향)

- [x] **소유자 없는 org 처리** → MVP 이후, 스키마만 대비 (2026-12-05, 1-1)
- [x] **복수 역할 허용 여부** → 허용 (2026-12-05, 1-5)
- [ ] **지원 취소 후 재지원 허용 여부** (1-8)
- [ ] **채팅 연락처 가림 여부 — 문서 충돌**: ARCHITECTURE 13장·API `sendMessage` 는 "가리지 않음"(2026-12-04), mvp-spec 11·와이어프레임 11 은 "●●● 자동 가림". 가리지 않으면 1-2 와 8단계의 마스킹 작업은 빠진다
- [ ] **선정 후 계약·정산 MVP 포함 여부** (영상당 $20 → 크리에이터 $12 / 플랫폼 $8). 제외하면 금액·통화 컬럼만 지금처럼 두면 된다

개발 중에 정해도 되는 것 (mvp-spec 4장, ARCHITECTURE 13장에서 가져옴)

- [ ] 프로필에서 회사가 건 채팅을 크리에이터가 수락해야 열리게 할지 (현재 기본값: 수락 필요, 7일 무응답 시 만료. ARCHITECTURE 13장)
- [ ] 모바일 웹 대응 규칙: 와이어프레임에 반응형이 없음. 필터 → 바텀시트, 상단 메뉴 → 하단 탭, 채팅 3단 → 목록/대화/정보 화면 이동 (화면 작업 전)
- [ ] 디자인 색상: 브랜드 색과 상태 색(대기·검토 중·선정·불합격·미인증). 와이어프레임은 흑백, 폰트는 Pretendard 확정 (화면 작업 전)
- [ ] 07 공고 등록의 영상 길이: 구간 선택(15초 이하/15~30/30~60) vs 초 단위 숫자. 업로드 상한은 90초인데 선택지는 60초까지
- [x] 샘플 영상 보관 → 지원 단위 삭제 (2026-12-05, API 5장)
- [x] 연습 계정 조회수 → MVP 는 직접 입력 (2026-12-05)
- [x] 도메인 메일 인증 → 자동 승인 + 관리자 사후 확인 (2026-12-05)
- [x] 미인증 브랜드 동시 게시 공고 수 → 3개 (2026-12-05)
- [x] 공고 검색 기본 정렬에서 인증 브랜드 우선 → 하지 않음 (2026-12-05)
- [ ] `.com` 도메인 확보
- [ ] ADR 번호 중복 정리: `0008-notification-channels`, `0008-optional-company-verification` 두 개가 0008. 회사 인증 쪽을 0009로
