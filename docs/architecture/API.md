# COLLAPIA API · 엔드포인트 명세 (초안 v0.1)

> 작성일 2026-12-04 · 상태: 초안 (검토 후 확정)
> 알림 상세: [NOTIFICATIONS](./NOTIFICATIONS.md)
> 기준: [기능 명세](../spec/README.md) (캔버스 25개 화면) · [정책](../policy/README.md) · [ARCHITECTURE](./ARCHITECTURE.md) · [SECURITY](./SECURITY.md) · [ADR-0002](../adr/0002-nextjs-without-separate-backend.md)

---

## 0. 먼저 읽기: COLLAPIA 의 "API" 는 5종류

별도 백엔드 서버가 없으므로(ADR-0002) 전통적인 REST API 대신 아래 5가지로 나눈다.

| 종류 | 어디에 | 언제 쓰나 | 표기 |
|---|---|---|---|
| **① 페이지 라우트** | 루트 `app/**/page.tsx` | 화면 URL. 서버에서 데이터 조회 후 렌더 | `GET /jobs/[id]` |
| **② 조회 쿼리 (Query)** | `src/entities/*/api/*.query.ts` | 서버 컴포넌트에서 Supabase 로 읽기 (RLS 적용) | `getJobById(id)` |
| **③ Server Action (변경)** | `src/features/*/api/*.action.ts` | 폼 제출·버튼 클릭 등 모든 쓰기 | `applyToJob(input)` |
| **④ DB 함수 (RPC)** | `supabase/migrations` 의 Postgres 함수 | 여러 테이블을 한 번에 바꾸거나 규칙을 DB 가 강제해야 할 때. Server Action 이 호출 | `rpc('change_application_status')` |
| **⑤ Route Handler** | `app/api/**/route.ts` | 외부가 HTTP 로 불러야 하는 것만: OAuth 콜백, 웹훅, 파일 서명 (예약 작업은 pg_cron, 4-1장) | `POST /api/webhooks/...` |
| (+) **Realtime 채널** | 클라이언트 구독 | 채팅·알림 실시간 수신 | `conversation:{id}` |

원칙
- 쓰기는 **Server Action 만** 통한다. 브라우저에서 supabase-js 로 직접 insert/update 하지 않는다. (예외: Storage 업로드, Realtime 구독)
- 읽기는 서버 컴포넌트에서 쿼리 함수로. 클라이언트에서 다시 불러야 하면(무한 스크롤 등) 읽기 전용 Server Action 또는 `GET /api/...` 를 만든다.
- **확장 대비 3층 구조**: Server Action·Route Handler 는 얇은 입구일 뿐, 실제 로직은 프레임워크와 무관한 **순수 함수**(`*.service.ts`, `(supabase, input) => result`)에 둔다. 규칙 자체는 DB 함수(④)와 RLS 에 둔다.
  ```
  [입구]   Server Action  ·  Route Handler(/api/v1, 나중)  ·  모바일 앱(supabase-js)
               ↓                    ↓                              ↓
  [로직]   features/*/api/*.service.ts   ← 같은 함수 재사용
               ↓
  [규칙]   Postgres 함수(RPC) + RLS      ← 어떤 입구로 와도 동일하게 적용
  ```
  나중에 모바일 앱이나 외부 연동이 생기면 `app/api/v1/**` Route Handler 를 추가해 같은 service 함수를 호출하면 REST API 가 된다. 별도 Node 서버로 옮길 때도 service 폴더만 옮기면 된다.
- 모든 Server Action: ① zod 검증 → ② `getUser()` 로 로그인·역할 확인 → ③ DB 작업 (RLS 가 최종 확인) → ④ `revalidateTag`/`revalidatePath` → ⑤ `ActionResult` 반환.

---

## 1. 공통 규약

### 1-1. 응답 형식 (Server Action)

```ts
type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: ErrorCode; message: string; fieldErrors?: Record<string, string> };
```

### 1-2. 에러 코드

| 코드 | 의미 | HTTP (Route Handler 일 때) |
|---|---|---|
| `VALIDATION_FAILED` | 입력값 오류 (`fieldErrors` 포함) | 400 |
| `UNAUTHENTICATED` | 로그인 필요 | 401 |
| `EMAIL_NOT_VERIFIED` | 이메일 인증 필요 | 403 |
| `FORBIDDEN` | 권한 없음 (역할·소속 불일치) | 403 |
| `ONBOARDING_REQUIRED` | 온보딩(역할·정보·동의) 미완료 | 403 |
| `ORG_NOT_VERIFIED` | 인증된 브랜드만 쓰는 기능 (크리에이터 찾기, 프로필 채팅 요청) | 403 |
| `ORG_POST_LIMIT` | 미인증 브랜드의 동시 게시 한도(3개) 초과 | 409 |
| `NOT_FOUND` | 없거나 볼 권한 없음 (존재 여부를 숨김) | 404 |
| `CONFLICT` | 중복 (이미 지원함 등) | 409 |
| `INVALID_TRANSITION` | 허용되지 않은 상태 변경 | 409 |
| `JOB_CLOSED` | 마감된 공고 | 409 |
| `CONSENT_REQUIRED` | 광고성 알림을 켜려면 수신 동의 필요 | 403 |
| `RATE_LIMITED` | 요청 과다 | 429 |
| `TRANSLATION_UNAVAILABLE` | 번역 하루 한도 초과 또는 이달 무료 한도 도달 (브라우저 번역 안내) | 429 |
| `INTERNAL` | 서버 오류 (상세는 로그만) | 500 |

DB 함수(④)는 오류를 낼 때 `message` 에 위 코드를 담는다 (예: `{ code: 'P0001', message: 'ORG_POST_LIMIT' }`). 서비스 코드는 이 값을 그대로 `error` 로 쓰고, 목록에 없는 오류는 `INTERNAL` 로 바꾼다 (2026-12-05).

### 1-3. 권한 표기

| 표기 | 뜻 |
|---|---|
| 🌐 공개 | 로그인 없이 가능 |
| 👤 로그인 | 로그인 + 이메일 인증 + 온보딩 완료 |
| 🎨 크리에이터 | `creator_profiles` 가 있는 사용자 (MVP 는 한 계정 한 역할. 권한은 `account_type` 이 아니라 역할 행 존재로 판단해 나중에 복수 역할로 넓히기 쉽게) |
| 🏢 브랜드 멤버 | 해당 org 의 `active` owner/admin/manager. 인증 여부와 상관없이 공고 게시·지원자 관리·채팅 가능 (ADR-0009, 미인증은 동시 게시 3개 제한) |
| 🏢✅ 인증 브랜드 멤버 | 위 + org 인증 완료. 크리에이터 찾기, 크리에이터 프로필 전체 보기, 먼저 제안하기, 프로필 채팅 요청에만 필요 |
| 👑 owner | 해당 org 의 owner/admin |
| 🛡 관리자 | `admins` 테이블에 있는 계정 + MFA |

### 1-4. 목록 조회 공통

- 페이지네이션은 두 가지:
  - **페이지 번호 방식** (1, 2, 3…): 검색 결과처럼 사용자가 페이지를 오가는 목록 — **공고 검색(08)**, **크리에이터 찾기**. `?page=1&pageSize=20` (최대 50), 응답 `{ items: T[], page, pageSize, totalCount, totalPages }`. 페이지 번호는 URL 에 남겨 뒤로 가기·공유가 되게 한다.
    - 정렬은 항상 `(정렬키, id)` 로 고정해 페이지 사이 중복·누락을 막는다 (같은 단가·마감일이 많음).
    - `totalCount` 는 `.select(..., { count: 'exact' })` + `.range()`. 목록이 커져 느려지면 `count: 'estimated'` 로 바꾼다.
    - `page` 가 `totalPages` 를 넘으면 마지막 페이지로 리다이렉트, 숫자가 아니면 1페이지.
    - 페이지 이동은 일반 링크(`/jobs?page=2&...`)로 서버 렌더링한다. 필터를 바꾸면 `page` 는 1로 초기화.
  - **커서 방식**: 계속 쌓이는 목록 — 채팅 메시지, 알림. `?cursor=<마지막 항목의 정렬키>&limit=20`, 응답 `{ items: T[], nextCursor: string | null }`
- 정렬: `?sort=latest|pay_desc|deadline`

### 1-5. 레이트리밋 (SECURITY 7장)

가입·로그인·비번찾기 IP당 5회/분 · 지원 20건/시간 · 메시지 30건/분 · 업로드 20건/시간 · 제안 30건/일

---

## 2. 페이지 라우트 (①) 와 렌더링

| URL | 화면 | 권한 | 렌더링 | 사용하는 쿼리 |
|---|---|---|---|---|
| `/` | 랜딩 | 🌐 | SSG | — |
| `/signup` · `/login` | 01 가입·로그인 (이메일 또는 카카오만) | 🌐 | SSG | — |
| `/onboarding` | 가입 후 역할 선택 → 정보 입력·동의 (2단계) | 로그인 + 온보딩 미완료 | SSR | `getViewer` |
| `/verify-email` | 이메일 인증 안내 · 재발송 | 로그인 + 이메일 미인증 | SSR | — (`resendVerificationEmail`) |
| `/jobs` | 08 공고 검색 (페이지 번호 1, 2, 3…) | 🌐 | 필터 없는 1페이지 ISR(60초) / 필터·2페이지 이후 SSR | `listJobs` |
| `/jobs/[id]` | 09 공고 상세 | 로그인 (2026-12-19) (초안은 멤버만) | ISR + 태그 갱신 | `getJobById`, (클라) `getMyApplicationForJob` |
| `/creators?page=2&…` | 크리에이터 찾기 (페이지 번호 1, 2, 3…) | 🏢✅ (인증 회사·매니저만) | SSR, `noindex` | `searchCreators` |
| `/creators/[handle]` | 06-1 크리에이터 프로필 (보는 사람마다 다름) | 로그인: 기본 정보 (2026-12-19) · 🎨 본인: 전체 + 편집 버튼 · 🏢✅ 회사·매니저: 전체 + 채팅 걸기 · 🛡 관리자: 전체 + 인증 상태·신고 기록·경고/정지 + 연락처 "보기" | 공개 부분 ISR + 보는 사람별 부분은 로그인 후 채움. 기본 정보만 색인, 크리에이터가 검색 노출을 끄면 `noindex` (ADR-0010). 전체 정보는 본인·인증된 회사·매니저·관리자만, 그 외(비로그인, 다른 크리에이터, 미인증 회사)는 기본 정보만. 지원·채팅 관계 없는 프로필 열람은 하루 열람 한도에 세고 열람 기록을 남김 (policy/crawling) | `getCreatorByHandle`, `listPortfolio`, `listExperiences`, `getCreatorForBrand`, `adminGetCreatorModeration` |
| `/brands` | 17 브랜드 둘러보기 (페이지 번호) | 로그인 (2026-12-19) | 필터 없는 1페이지 ISR / 필터 SSR | `listBrands` |
| `/brands/[slug]` | 03 브랜드 페이지 | 로그인 (2026-12-19) | ISR | `getOrganization`, `listOrgJobs`, `listOrgManagers` |
| `/managers/[id]` | 04 매니저 프로필 | 로그인 (2026-12-19) | ISR, `noindex` (ADR-0010) | `getManagerProfile`, `listManagerBrands` |
| `/me/profile` | 02/04 내 프로필 편집 | 👤 | SSR | `getMyProfile` |
| `/me/applications` | 12 내 지원 현황 | 🎨 | SSR | `listMyApplications`, `listMyOffers` |
| `/me/collaborations` | 16 내 협업 (크리에이터의 회사 목록) | 🎨 | SSR | `listMyCollaborations` |
| `/me/collaborations/[id]` | 15 협업 상세 · 웜업 진행 | 🎨 (본인 협업만) | SSR | `getCollaboration` |
| `/studio/creators` | 14 크리에이터 관리 | 🏢 | SSR | `listCollaborations`, `getCollaboration` |
| `/me/saved` | 관심 공고 | 🎨 | SSR | `listSavedJobs` |
| `/me/verify` | 05 인증 신청 | 🏢 | SSR | `listMyVerificationRequests` |
| `/me/brands` | 05-2 브랜드 연결 · 초대 받기 | 매니저 | SSR | `listMyOrgInvites`, `listMyConnectionRequests`, `searchBrands` |
| `/me/brands/new` | 05-2 새 브랜드 등록 | 매니저 | SSR | `createOrganization` |
| `/studio/jobs` | 내/브랜드 공고 목록 | 🏢 | SSR | `listMyJobs` |
| `/studio/jobs/new` | 07 공고 등록 (`?draft={id}` 면 임시저장 이어서 작성) | 🏢 | SSR | `listMyOrgsForPosting`, `loadJobDraft` |
| `/studio/jobs/[id]/applicants` | 13 지원자 관리 | 🏢 | SSR | `listApplicants`, `getJobStats` |
| `/studio/brands/[orgId]/managers` | 05-1 담당 매니저 관리 (초대·연결 요청·담당 매니저) | 👑 | SSR | `listOrgMembers`, `listOrgInvites` |
| `/studio/brands/[orgId]/settings` | 브랜드 정보·기본 웜업 템플릿 | 👑 | SSR | `getOrganization`, `listOrgMembers`, `getWarmupTemplate` |
| `/messages` · `/messages/[conversationId]` | 11 채팅 | 👤 (참여자) | SSR + Realtime | `listConversations`, `getConversation`, `listMessages` |
| `/notifications` | 알림 | 👤 | SSR + Realtime | `listNotifications` |
| `/me/settings/notifications` | 알림·수신 동의 설정 | 👤 | SSR | `getNotificationSettings`, `getMyConsents` |
| `/me/feedback` | 의견 보내기 · 내가 보낸 의견 | 👤 | SSR | `listMyServiceFeedback` |
| `/admin` | A1 관리자 대시보드 | 🛡 | SSR | `adminGetDashboardSummary` |
| `/admin/verifications` | 06 관리자 인증 승인 | 🛡 | SSR | `adminListVerifications`, `adminGetVerification` |
| `/admin/jobs` | A3 공고 관리 | 🛡 | SSR | `adminListJobs` |
| `/admin/users` | A4 회원 관리 | 🛡 | SSR | `adminListUsers`, `adminGetCreatorModeration` |
| `/admin/stats` | A6 통계 | 🛡 | SSR (+ 기간 변경은 클라이언트) | `adminGetStats` |
| `/admin/reports` | 신고 처리 | 🛡 | SSR | `adminListReports` |
| `/admin/feedback` | A7 의견함 | 🛡 | SSR | `adminListServiceFeedback` |

**언어 (ADR-0016)**: 위 주소는 한국어 기준이다. 영어는 앞에 `/en` 을 붙인다 (`/en/jobs/[id]`, `/en/me/applications`). `app/[locale]/` 아래에 같은 라우트를 두고, 한국어는 접두사를 생략한다.

로그인 필요 경로(`/me`, `/studio`, `/messages`, `/notifications`, `/admin`, 영어는 `/en/…`)는 `middleware.ts` 에서 1차 차단, 모두 `noindex`. 로그인했지만 온보딩 미완료면 이 경로들은 `/onboarding` 으로 보낸다.

---

## 3. 도메인별 명세 (② 조회 · ③ 변경 · ④ DB 함수)

### 3-1. 인증 · 계정 (Auth)

| 종류 | 이름 | 권한 | 입력 | 설명 |
|---|---|---|---|---|
| ③ | `signUpWithEmail` | 🌐 | email, password(≥10자) | **로그인 계정만 만든다.** 이메일 인증 메일 발송 → ⑤ 콜백 → `/onboarding`. 트리거가 빈 `profiles`(account_type null) 생성 |
| ③ | `signIn` | 🌐 | email, password | 실패 메시지 통일 |
| ③ | `signInWithKakao` | 🌐 | — | 카카오 OAuth → ⑤ 콜백. 처음이면 `/onboarding` 으로, 이미 온보딩했으면 원래 가려던 곳으로 |
| ③ | `completeOnboarding` | 로그인 + 미완료 | 1단계 accountType(creator\|company\|manager) → 2단계 정보 입력: 공통 displayName, country, email?(카카오가 이메일을 안 준 경우만), consents{ age14, terms, privacy, overseasTransfer (필수) · marketingUse?, jobInfoEmail?, marketingEmail? (선택) } + 역할별: 크리에이터(활동명·언어·카테고리, handle 은 DB 가 임의로 생성(`creator_` + 임의 문자, 프로필 편집에서 변경)) / 회사(회사명·웹사이트·업종·국가) / 매니저(이름·소속 에이전시·유형) | 역할·정보·동의를 한 번에 저장 + `onboarded_at` 기록 + 역할별 레코드 생성. 이메일은 로그인 계정 이메일 자동 사용. **계정 유형은 이후 변경 불가 (MVP 는 한 계정 한 역할)**. 완료 후 이동: 크리에이터 → 프로필 편집 / 회사 → **3단계 인증 화면**(건너뛰기 가능, 미인증이면 동시 게시 3개 제한) / 매니저 → 대행 브랜드 등록 + 인증은 선택 안내 |
| (나중) | `addRole` | 👤 | role + 역할별 최소 정보 | **MVP 제외, 나중에 확장** (2026-12-05 수현): 한 계정 여러 역할 + 상단 메뉴 역할 전환. 권한을 역할 행 존재로 판단해 두었으므로 이 액션과 화면만 추가하면 됨 |
| (보류) | `signInWithGoogle` | 🌐 | — | 해외 사용자 늘면 추가 (2026-12-04 보류) |
| ③ | `signOut` | 👤 | — | |
| ③ | `resendVerificationEmail` | 로그인 + 이메일 미인증 | — | 가입 인증 메일 다시 보내기. 1분에 1번, 하루 5번 (메일 발송량 절약, ADR-0012) |
| ③ | `requestPasswordReset` / `updatePassword` | 🌐 / 👤 | email / newPassword | 변경 시 다른 세션 로그아웃 |
| ③ | `deleteAccount` | 👤 | confirmText | 탈퇴: 프로필·영상 삭제 예약 (SECURITY 8장) |
| ③ | `enrollMfa` / `verifyMfa` | 👤 | factorId, code | 관리자·owner 필수. 구현(2026-12-10): `startMfaEnroll` · `confirmMfaEnroll` · `verifyMfaCode` 서버 액션 (Supabase Auth MFA TOTP), 관리자 RPC 는 `is_admin` 이 aal2 를 요구 |
| ② | `getViewer` | 👤 | — | 로그인 사용자 + 역할 + 소속 org 목록 + `locale` (모든 로그인 화면 공통) |
| ③ | `updateLocale` | 🌐 / 👤 | locale(ko\|en) | 비로그인은 쿠키만, 로그인은 `profiles.locale` 에도 저장. 같은 화면의 다른 언어 주소로 이동 |

### 3-2. 프로필 · 포트폴리오 (02, 04)

| 종류 | 이름 | 권한 | 입력 / 반환 | 설명 |
|---|---|---|---|---|
| ② | `getCreatorByHandle` | 🌐 | handle → 공개 프로필 | 연락처 필드는 절대 포함 X |
| ② | `getMyProfile` | 👤 | → 내 프로필 전체 | |
| ③ | `updateCreatorProfile` | 🎨 | avatar, displayName, headline, bio(≤300자), country, languages[], faceVisibility(yes\|no\|any), rateAmount, currency(USD\|KRW\|EUR), categories[] | handle 변경은 30일 1회 |
| ③ | `addSocialAccount` / `updateSocialAccount` / `removeSocialAccount` | 🎨 | platform(tiktok\|instagram\|youtube), url, label(계정 이름, 예: "앱 전용 계정", ≤30자), description?(≤300자), isDedicatedAppAccount / id, … / id | 프로필 설정에서 크리에이터가 직접 입력. 플랫폼마다 여러 개 |
| (나중) | `addPortfolioVideo` | 🎨 | videoPath(업로드 완료 경로), title, platform | 직접 업로드한 영상. **MVP 제외** (ADR-0011) |
| ③ | `addPortfolioLink` | 🎨 | url, platform?(tiktok\|instagram\|youtube, 드라이브면 생략), title? | **MVP 의 유일한 포트폴리오 추가 방법.** 계정·영상 링크. **허용 도메인만**(tiktok.com, instagram.com, youtube.com, youtu.be, `drive.google.com`), https 만. 서버가 그 URL 을 가져오지 않음. 화면에서는 각 플랫폼 플레이어(iframe)로 재생하고, 플레이어가 없는 플랫폼은 링크 버튼으로 |
| ③ | `addExperience` / `updateExperience` / `deleteExperience` | 🎨 | companyName, projectName?, startMonth(YYYY-MM), endMonth?, isCurrent, description(≤1000자), socialAccountIds[]?(내 SNS 계정 중 이 경험에 쓴 것, 최대 10개) / id, … / id | 프로필 "경험" 섹션. 최대 30개, 시작 ≤ 종료 검사 |
| ② | `listExperiences` | 🌐 | creatorId | 최근 순, 연결된 SNS 계정(플랫폼·핸들·링크) 포함 |
| ③ | `updatePortfolioItem` / `deletePortfolioItem` / `reorderPortfolio` | 🎨 | id, … / id / ids[] | 삭제 시 Storage 파일도 삭제 |
| ② | `getManagerProfile` | 🌐 | managerId | |
| ③ | `updateManagerProfile` | 👤(manager) | avatar, name, agencyName, managerType(individual\|agency), countries[], languages[], specialties[] | |
| ② | `searchCreators` | 🏢✅ | q, countries[], languages[], categories[], faceVisibility, platforms[](tiktok\|instagram\|youtube), rateMin, rateMax, currency, sort(recent\|rate_asc\|rate_desc), page, pageSize(기본 20) → `{ items, page, totalCount, totalPages }` | 크리에이터 찾기 화면 + 13 "먼저 제안하기". **목록 카드 반환 필드는 최소로**: handle, 사진, 활동명, 한 줄 소개, 국가, 언어, 카테고리, 얼굴 노출, 플랫폼만 (조회수·선정 횟수·단가·영상·저장 기능 없음, 카드를 누르면 프로필 페이지로). 인증된 회사·매니저만, 페이지당 20명·하루 50페이지 상한 (스크래핑 방지). `is_public=false` 크리에이터는 제외. `search_creators` RPC (2026-12-09), 모바일 필터의 "n명 보기"는 한도에 안 세는 `count_creators`. 보수 필터·정렬은 MVP 에 없음 |
| ② | `getCreatorForBrand` | 🏢✅ | handle | 브랜드 전용 정보: 비공개 포트폴리오 제외한 전체, 이 브랜드 공고 지원 이력, 기존 대화방 여부. 연락처는 여전히 제외 |

### 3-3. 브랜드 · 멤버 (03)

| 종류 | 이름 | 권한 | 입력 | 설명 |
|---|---|---|---|---|
| ② | `getOrganization` | 🌐 | slug | 인증 배지·요약 수치(진행 공고, 누적 선정, 평균 응답시간) |
| ② | `listOrgJobs` / `listOrgManagers` | 🌐 | orgId | |
| ② | `listBrands` | 🌐 | q?, industry?, country?, verifiedOnly?, hasOpenJobs?, sort(open_jobs\|recent), page | 17 브랜드 둘러보기. 카드: 로고, 이름, 인증 여부, 업종·국가, 진행 중 공고 수, 평균 별점(후기 3개 이상) |
| ③ | `createOrganization` | 👤(company/manager) | name, website, industry, country | 생성자를 owner(회사) 또는 manager(대행)로 등록, 상태 `unverified` |
| ③ | `updateOrganization` | 👑 | logo, cover, description, website, industry | |
| ③ | `inviteManager` | 👑✅ | email 또는 managerId | 초대 메일 발송. **인증된 브랜드가 초대한 매니저는 수락 즉시 인증** |
| ③ | `respondToInvite` | 👤 | inviteId, accept | ④ `accept_org_invite` |
| ③ | `removeMember` | 👑 | profileId | 진행 중 공고 담당자는 다른 멤버로 이관 후 삭제 |
| ④ | `accept_org_invite(invite_id)` | | | 멤버 등록 + 인증 상태 상속을 한 트랜잭션으로 |

### 3-4. 인증 신청 · 관리자 (05, 06)

| 종류 | 이름 | 권한 | 입력 | 설명 |
|---|---|---|---|---|
| ③ | `submitVerification` | 🏢 | orgId(또는 새 브랜드 정보), role(employee\|external_manager), methods[]: domain_email · business_registration · brand_invite · other_proof, evidencePaths[] | 상태 `pending`. 하나 이상 방법 필수 |
| ③ | `sendDomainEmailCode` / `confirmDomainEmailCode` | 🏢 | workEmail / code | 브랜드 웹사이트와 도메인 일치 + 무료메일 차단. 코드 확인 후 ④ `auto_approve_domain_verification` 로 **자동 승인** (2026-12-05): 같은 도메인을 쓰는 인증 org 없음 + 같은 이름(`name_normalized`)의 인증 org 없음이면 즉시 배지(`approved_via='domain_auto'`), 아니면 `pending` 으로 관리자 검토 |
| ③ | `requestBrandInvite` | 🏢 | orgId | 인증된 브랜드 owner 에게 요청 알림 |
| ③ | `resubmitVerification` | 🏢 | requestId, 추가 증빙 | 반려·추가자료요청 후 재제출 |
| ② | `listMyVerificationRequests` | 🏢 | — | 상태·반려 사유 |
| ② | `adminListVerifications` | 🛡 | status(pending\|approved\|rejected\|needs_info\|auto_review\|all), cursor | `auto_review` = 자동 승인됐지만 관리자가 아직 확인 안 한 건 ("자동 승인 · 확인 필요" 탭) |
| ② | `adminGetVerification` | 🛡 | id | 증빙은 5분 서명 URL, 같은 브랜드 중복 계정 경고 포함 |
| ③ | `adminApproveVerification` | 🛡 | id, checklist{domainMatch, docNameMatch, noDuplicate} | ④ `approve_verification` |
| ③ | `adminRejectVerification` | 🛡 | id, reason(필수) | 알림 메일 |
| ③ | `adminRequestMoreInfo` | 🛡 | id, message | 상태 `needs_info` |
| ③ | `adminConfirmAutoApproval` / `adminRevokeVerification` | 🛡 | id / id, reason(필수) | 자동 승인 사후 확인(`post_reviewed_at` 기록) / 배지 취소 → org `unverified`, 미인증 게시 제한(3개) 다시 적용, 신청자 알림, 감사 로그 |
| ④ | `approve_verification(id, reviewer)` | service role | | org(또는 매니저-브랜드) 인증 + 감사 로그 + 알림 |

### 3-5. 공고 (07, 08, 09)

| 종류 | 이름 | 권한 | 입력 / 반환 | 설명 |
|---|---|---|---|---|
| ② | `listJobs` | 🌐 | q, sort, jobType[], platforms[], faceRequirement, languages[], countries[], payType, payMin, payMax, currency, productShipping, noSampleRequired, verifiedOnly, rollingOnly?, page, pageSize | `status=open` 만. 카드에 지원자 수·D-day (상시모집은 "상시모집" 표시). 마감 임박순 정렬에서 상시모집은 맨 뒤 |
| ② | `getJobById` | 🌐 | id | open 은 공개, draft/closed 는 멤버만. 캐시 태그 `job:{id}` |
| ② | `listMyJobs` | 🏢 | status? | 내가 멤버인 모든 브랜드 공고. 13 지원자 관리의 공고 선택 드롭다운에도 씀 |
| ② | `listMyOrgsForPosting` | 🏢 | — | 공고 브랜드 선택 목록 (인증 여부 표시) |
| ③ | `saveJobDraft` | 🏢 | jobId?, orgId, titleEn?, titleKo? (영어 · 한국어 중 하나 이상, 2026-12-15), jobType(canvas_ugc\|single_ugc\|review_unboxing), headcount, payType(per_video\|fixed), payAmount(정수, 최소단위), currency, videosPerCreator, videoLengthSec(최대 길이, 1~90초 정수), isRolling(상시모집), deadline(isRolling=false 일 때 필수, 오늘 이후), faceRequirement(required\|not_allowed\|any), platforms[](tiktok\|instagram\|youtube), languages[], countries[], productShipping, sampleRequired, usageRights(organic\|ads_30d\|ads_90d\|unlimited), briefEn?, briefKo? (쓴 언어는 제목과 함께. 대표 title · brief 는 DB 트리거가 채움), referenceVideoUrls[], attachmentPaths[], questions[](아래 지원서 질문), warmupSteps[]?(캔버스 UGC 일 때만, { title, description, platform?, requireAccountLink, requirePhoto, requireNote }, ≤10, 3-11장) | 인증 전에도 가능. 부분 저장 허용 |
| ③ | `publishJob` | 🏢 | jobId | 전체 필드 검증 후 `open`. ④ `publish_job` |
| ② | `listQuestionPresets` | 🏢 | jobType? | 질문 템플릿 목록 (예: canvas_ugc → "전용 계정 운영 가능?", "하루 업로드 가능 개수") |
| ③ | `saveJobQuestions` | 🏢 | jobId, questions[]: { id?, kind, label, helpText?, options?[], required, knockout?, sortOrder } (최대 10개) | 공고 등록 화면의 "지원서 질문" 편집. 지원자가 1명이라도 생기면 기존 질문 수정·삭제 불가, 선택 질문 추가만 가능 |
| ② | `getJobQuestionsForApplicant` | 👤 | jobId | 지원 화면용. **자동 불합격 조건(knockout)은 빼고** 질문만 반환 |
| ③ | `updateOpenJob` | 🏢 | jobId, `saveJobDraft` 와 같은 값 (orgId 는 바꿀 수 없음) | 게시 중이고 **지원이 하나도 없는** 공고만 통째로 고친다 (2026-12-19, 수현. 2026-12-09 "고칠 수 없음"을 바꿈). 게시할 때와 같은 필수 항목을 다시 확인. 지원이 있으면 `CONFLICT`(has applications), 마감 · 임시저장이면 `INVALID_TRANSITION`, 운영팀이 숨긴 공고면 `FORBIDDEN`, 다른 브랜드면 `NOT_FOUND`. ④ `update_open_job` ([정책](../policy/jobs-and-applications.md#공고)) |
| ③ | `closeJob` | 🏢 | jobId | `closed`, 남은 지원자에게 안내 |
| ③ | `deleteJobDraft` | 🏢 | jobId | draft 만 삭제 가능 |
| ③ | `saveJob` / `unsaveJob` | 🎨 | jobId | 관심 공고 |
| ② | `listSavedJobs` | 🎨 | cursor | |
| ④ | `publish_job(job_id)` | | | org 인증 확인(RLS 이중) + status 변경 + published_at |
| ④ | `update_open_job(job_id, job, questions, warmup_steps)` | | | 게시 중 · 숨김 아님 · 지원 0건인 공고를 통째로 고침 (2026-12-19). 공고 행을 `for update` 로 잠가 동시에 들어오는 지원(FK key share 잠금)과 겹치지 않게 하고, 필수 항목은 `publish_job` 과 같은 `private.job_missing_fields` 로 확인. 질문 · 웜업 단계를 지우고 다시 넣음 |
| ③ | `setJobTranslation` | 🛡 | jobId, lang(en\|ko), title, brief (둘 다 비우면 번역 삭제) | **A3 운영팀 번역 (2026-12-15)**. 회사가 쓰지 않은 언어만, 게시 중 · 마감 · 숨김 공고만 (임시저장 · 회사가 쓴 버전은 `INVALID_TRANSITION`). 제목 · 브리프 짝이 안 맞으면 `VALIDATION_FAILED`. ④ `set_job_translation`: 관리자 확인, 출처 admin, audit_logs (`job.translation_set` / `_removed`) |

### 3-6. 지원 · 제안 · 선정 (10, 12, 13)

| 종류 | 이름 | 권한 | 입력 | 설명 |
|---|---|---|---|---|
| ③ | `applyToJob` | 🎨 | jobId, portfolioItemIds[](≤3), sampleUrls[](구글 드라이브 링크만, 공고가 필수면 ≥1, ADR-0011), answers[]: { questionId, value }, message | ④ `apply_to_job`: 필수 질문 답변 검사(형식은 질문 kind 기준) → 지원 생성 + 답변 저장 + knockout 판정 + 브랜드와의 채팅방 열기·재사용(ADR-0015) + 시스템 메시지 + 알림. 진행 중인 지원이 있으면 `CONFLICT`, 같은 공고에서 불합격된 적이 있으면 `CONFLICT`(재지원 불가), 이전 지원이 `withdrawn`·`expired` 면 새 지원으로 생성하고 기존 채팅방 재사용 (2026-12-05), 마감 `JOB_CLOSED`. |
| ③ | `withdrawApplication` | 🎨 | applicationId | `withdrawn` (선정 전만, **브랜드 의견을 받은 지원은 불가** `INVALID_TRANSITION`) |
| ③ | `sendApplicationFeedback` | 🏢 | applicationId, body(≤1000자) | ④ `send_application_feedback`: 지원 완료·검토 중만 → `application_feedback` 에 행 추가, 크리에이터에게 `application.feedback_received` (메일은 같은 지원에 하루 1통) |
| ③ | `markApplicationFeedbackRead` | 🎨 | applicationId | ④ `mark_application_feedback_read`: 이 지원의 안 읽은 의견에 `read_at` 기록 (처음 한 번만) |
| ③ | `addApplicationSample` | 🎨 | applicationId, url(구글 드라이브 링크만) | ④ `add_application_sample`: 의견을 받은 지원이고 마지막 의견 뒤 1개까지, 지원 완료·검토 중만 → `application_samples` 에 행 추가, 보관 기간 재계산, 회사에 `application.sample_added` |
| ② | `listMyApplications` | 🎨 | tab(all\|active\|selected\|closed) | 진행 바용 상태 포함 |
| ② | `getMyApplicationForJob` | 🎨 | jobId | 공고 상세의 "이미 지원함" 표시 (클라이언트에서 호출) |
| ② | `getMyApplication` | 🎨 (본인 지원만) | applicationId | **MVP 이후** (내 지원서 보기 화면을 열 때). 12 "내 지원서": 제출한 포트폴리오·샘플 링크·질문 답변, 상태 이력, 불합격 사유(있으면) |
| ② | `getApplicationDetail` | 🏢 (그 공고 org 멤버) | applicationId | 13 지원서 상세 패널: 프로필(연락처 제외), 첨부 포트폴리오, 샘플 링크, 질문 답변과 조건 충족 여부, 상태 이력, 팀 메모 수. 열람 한도에 세지 않음 (지원자이므로) |
| ② | `listApplicants` | 🏢 | jobId, view(board\|list), faceVisibility?, language?, hasSample?, meetsRequirements?, answerFilters?[] | 연락처 제외, 샘플은 드라이브 링크(이 공고 브랜드 멤버에게만 반환), 질문 답변과 조건 충족 여부 포함 |
| ② | `getJobStats` | 🏢 | jobId | 선정 n / 모집 m, 상태별 수 |
| ③ | `changeApplicationStatus` | 🏢 | applicationId, toStatus(reviewing\|selected\|rejected), rejectionReasonCode?(not_matching\|sample_mismatch\|headcount_filled\|other, other 는 직접 쓴 사유), rejectionReason?(≤300자) | ④ `change_application_status`. 시스템 메시지 + 알림. 선정 = 모집 인원이면 마감 안내. 불합격 사유는 선택 (policy/feedback-and-reviews) |
| ③ | `sendOffer` | 🏢✅ | jobId, creatorId, message | 제안 저장 + 알림. **채팅방은 열지 않는다**(ADR-0020). 방이 이미 있으면 거기에 공고 이름이 붙은 제안 카드를 넣고, 차단된 방이면 `FORBIDDEN`. 하루 30건 제한 |
| ③ | `respondToOffer` | 🎨 | offerId, action(accept_and_apply\|decline) | 수락 시 지원서 작성 화면으로 → `applyToJob` 에 offerId 연결 (④ `apply_to_job` 의 `p_offer_id`). 거절은 ④ `decline_offer` |
| ② | `listMyOffers` | 🎨 | — | "받은 제안" 탭 |
| ④ | `apply_to_job(...)` | | | 한 트랜잭션: application + videos + conversation + participants + system message |
| ④ | `change_application_status(app_id, to, reason)` | | | 허용 전이만 통과 (아래 표), history 기록 |

지원서 질문 (LinkedIn Easy Apply 방식)

| 질문 형식 `kind` | 답변 `value` | 자동 불합격 조건 `knockout` 예시 |
|---|---|---|
| `yes_no` | `true/false` | `{ "equals": true }` (아니오면 불합격) |
| `single_choice` | 선택지 id | `{ "in": ["opt_a", "opt_b"] }` |
| `multi_choice` | 선택지 id[] | `{ "includesAll": ["opt_a"] }` |
| `number` | 숫자 | `{ "min": 3 }` (예: 하루 업로드 3개 이상) |
| `short_text` / `long_text` | 문자열 (≤200 / ≤2000자) | 없음 |
| `url` | https URL | 없음 |

- 조건에 맞지 않는 지원은 **바로 `rejected` 로 바꾸지 않고** `meets_requirements = false` 로 표시해 지원자 관리 화면에서 "조건 미충족" 칸으로 따로 모은다. 브랜드가 한 번에 불합격 처리하거나 살릴 수 있다. (공고 설정 `autoRejectOnKnockout = true` 이면 지원 즉시 불합격 + 부드러운 안내 문구)
- knockout 조건은 크리에이터에게 보이지 않는다 (조건을 보고 답을 맞추는 것 방지). RLS 로 `job_questions.knockout` 컬럼은 브랜드 멤버만 조회.

허용 상태 전이

상태 흐름: 지원 완료(applied) → 검토 중(reviewing) → 선정(selected) / 불합격(rejected). "최종 후보" 단계는 없음 (2026-12-04 수현 결정).

| 현재 → | reviewing | selected | rejected | withdrawn | expired |
|---|---|---|---|---|---|
| applied | 브랜드 | 브랜드 | 브랜드 | 크리에이터 | 시스템 (상시모집, 90일 변화 없음) |
| reviewing | — | 브랜드 | 브랜드 | 크리에이터 | 시스템 (상시모집, 90일 변화 없음) |
| selected | — | — | — | — | — |
| rejected | 브랜드(되돌리기 24시간 내) | — | — | — | — |

`expired`(만료)는 크리에이터에게 "응답 없이 만료됐어요"로 알린다. 샘플 영상 삭제 시점은 5장 끝 참고.

### 3-7. 채팅 (11)

| 종류 | 이름 | 권한 | 입력 | 설명 |
|---|---|---|---|---|
| ② | `listConversations` | 👤 | cursor, orgId?(여러 브랜드를 맡은 매니저용 필터) | 브랜드 ↔ 크리에이터 방 목록 (ADR-0015): 상대, 마지막 메시지(보낸 사람), 진행 중 공고 수, 안 읽은 수 |
| ② | `getConversation` | 참여자 | id | 오른쪽 패널: 상대 정보, **이 상대와 진행 중인 공고 목록**(지원·제안 상태, `/jobs/[id]` 링크). 공유 파일 모아보기는 없음 (메시지 안 첨부만) |
| ② | `listMessages` | 참여자 | conversationId, before?, limit | 위로 스크롤 시 이전 메시지. 메시지마다 `job_id` 가 있으면 공고 이름 포함 |
| ③ | `sendMessage` | 참여자 | conversationId, body(≤2000자), attachments[]?(≤5개, `{path, name, type, size}`: 경로는 서버가 만든 UUID, 원래 파일명은 메타데이터로) | ④ `send_message`. 원문 그대로 저장·표시 (연락처 자동 가림 없음, 2026-12-04 결정). `pending` 방에서 회사 추가 메시지, 차단된 방이면 `FORBIDDEN` |
| ③ | `markConversationRead` | 참여자 | conversationId | `conversation_reads.last_read_at` 갱신 (사람마다) |
| ③ | `blockConversation` / `unblockConversation` | 참여자 | conversationId | 방 단위 차단. 크리에이터 또는 브랜드 멤버 누구나, 푼 사람·시각 기록. 해제는 차단한 쪽만 |
| ③ | `sendChatRequest` | 🏢✅ | creatorId, orgId, message(≤1000자), jobId? | **크리에이터 프로필 페이지에서만** "채팅 걸기" (목록 카드에는 버튼 없음). 크리에이터 수락 필요 (2026-12-05 확정). 그 브랜드와 방이 없거나 거절·만료된 방이면 `pending` 으로 만들고 첫 메시지 1개만 전달. 이미 `active` 방이 있으면 요청 없이 그 방으로 (`CONFLICT` + conversationId 반환), 대기 중 요청이 있으면 `CONFLICT`. 브랜드당 하루 20건 |
| ③ | `startChatWithSelected` | 🏢 | collaborationId, message(≤2000자) | ④ `start_chat_with_selected`: 14 크리에이터 관리의 "채팅". **선정한 크리에이터**에게 그 브랜드의 회사·매니저가 첫 메시지를 보내면 수락 없이 `active` 방이 열린다 (미인증 브랜드도, ADR-0020 길 2). 대기 중인 프로필 요청 방도 그대로 연다. 이미 열린 방이면 `CONFLICT`, 차단된 방이면 `FORBIDDEN`. 크리에이터에게 `chat.started` |
| ③ | `respondToChatRequest` | 🎨 | conversationId, accept | 수락 → `active`, 거절 → `declined` (회사에는 "응답하지 않았어요"처럼 부드럽게) |
| 예약 작업 | 채팅 요청 만료 | | | **14일** 동안 응답 없으면 `expired` 로 닫힘 (pg_cron `expire_chat_requests()`, 매시간, 4-1장) |
| 대화방 생성 | (직접 생성 API 없음) | | | `sendChatRequest`(프로필 요청, 수락 필요)와 `startChatWithSelected`(선정 뒤)에서만 열고 (지원·제안은 방을 열지 않음, ADR-0020), 그 브랜드와 크리에이터의 방이 이미 있으면 이어서 씀 |

### 3-8. 알림 · 신고

| 종류 | 이름 | 권한 | 입력 | 설명 |
|---|---|---|---|---|
| ② | `listNotifications` | 👤 | cursor | TanStack Query 로 캐시, Realtime 새 알림 시 갱신 |
| ② | `getUnreadNotificationCount` | 👤 | — | 헤더 종 아이콘 배지 |
| ③ | `markNotificationsRead` | 👤 | ids[] 또는 all | |
| ② | `getNotificationSettings` | 👤 | — | 그룹×채널 설정 + 현재 동의 상태 |
| ③ | `updateNotificationSettings` | 👤 | group, channel(in_app\|email), enabled | 광고 그룹은 동의 없으면 `CONSENT_REQUIRED` |
| ③ | `updateConsent` | 👤 | consentType(marketing_use\|job_info_email\|marketing_email), granted | `consent_records` 기록 + 처리 결과 통지(`consent.changed`) |
| ② | `getMyConsents` | 👤 | — | 동의 항목별 최신 상태·일시 |
| ③ | `acceptLegalDocuments` | 👤 | documentIds[] | 약관 개정 시 재동의 |
| ④ | `notify(type, recipient_ids, payload)` | 내부 | | 모든 알림의 단일 입구. notifications + outbox 를 같은 트랜잭션에 기록 (NOTIFICATIONS 3장) |
| ③ | `reportContent` | 👤 | targetType(user\|job\|message\|organization\|review), targetId, reason(scam\|external_contact\|external_payment\|inappropriate\|impersonation\|other), detail | 하루 10건 제한 |
| ② | `adminListReports` | 🛡 | status | 신고된 메시지는 원문 열람 (감사 로그) |
| ③ | `adminResolveReport` | 🛡 | reportId, action(dismiss\|warn\|suspend\|hide_job\|hide_review), note, suspendDays?(7\|30, 없으면 기간 없음) | `resolve_report` RPC (2026-12-09). 대상에 맞는 처리만, 처리한 신고는 다시 못 바꿈. 경고 기록·정지·숨김 반영, 신고자 `report.resolved`·대상 `account.warned`/`account.suspended` 알림, 감사 로그. 목록은 service role 로 신고된 부분만 읽음 (`report_subjects`) |
| ③ | `adminModerateUser` | 🛡 | userId, action(warn\|suspend\|unsuspend\|revoke_verification), note, suspendDays?(7\|30) | `moderate_user` RPC (2026-12-09). 관리자 계정은 처리 안 함. 상태에 맞는 처리만(정지된 회원은 경고·정지 불가, 인증된 브랜드가 없으면 인증 취소 불가). 사유는 회원에게 알림(`account.warned`/`account.suspended`/`verification.revoked`)으로 그대로 감, 감사 로그 `user.*`. 목록은 service role 로 읽음 (`admin_user_facts`) |
| ③ | `adminRevealUserContact` | 🛡 | userId, reason(1~200자) | `reveal_user_contact` RPC (2026-12-09). 사유 필수, 관리자당 시간당 20회(`RATE_LIMITED`), `contact_reveal_logs` + 감사 로그. MFA(aal2) 세션 필수 (`is_admin` 이 확인, 2026-12-10) |
| ③ | `adminStats` | 🛡 | from, to (서울 기준 날짜, 최대 1년) | `admin_stats` RPC (2026-12-09). 관리자만, 개수·비율만. 조회수는 아직 안 모아서 공고 성과의 조회·전환은 비어 있음 |
| ③ | `adminViewReportedSample` | 🛡 | reportId, reason(1~200자) | `view_reported_sample` RPC (2026-12-10). 협업 분쟁 신고의 지원 샘플 링크만, 사유 필수, 관리자당 시간당 20회, 감사 로그 `report.view_sample`. 팀 메모는 안 열림 |
| ③ | `openCreatorProfile` | 🔑 | handle | `open_creator_profile` RPC (2026-12-10). 인증된 회사·매니저가 관계 없는 크리에이터 프로필 전체를 읽기 전에 부름. 'ok' 면 오늘 열람 기록이 생겨 전체 정보가 읽히고, 'limited' 면 하루 100명·1분 20명 한도 도달. `can_view_full_creator` 가 열람 기록을 확인 |
| ③ | `adminHideJob` | 🛡 | id, reason | |
| ② | `adminListJobs` | 🛡 | status?, reported?(신고된 것만), q?, page | A3 공고 관리: 브랜드, 인증 여부, 게시일, 지원자 수, 신고 수 |
| ② | `adminListUsers` | 🛡 | q?, accountType?, status?(active\|suspended), page | A4 회원 관리: 가입일, 역할, 경고 수, 신고 수. 연락처는 `adminRevealContact` 로만 |
| ③ | `adminWarnUser` | 🛡 | profileId, reason, relatedReportId? | 경고 기록 + 사용자에게 알림. 경고 3회면 정지 검토 표시 |
| ③ | `adminSuspendUser` / `adminUnsuspendUser` | 🛡 | profileId, reason, until?(기간 정지) | `profiles.status = suspended` → RLS 로 쓰기 차단, 공개 프로필·공고 숨김 |
| ② | `adminGetCreatorModeration` | 🛡 | profileId | 프로필 화면 관리자 패널: 인증 상태, 신고 기록, 경고·정지 이력 |
| ③ | `adminRevealContact` | 🛡 + MFA | profileId, reason(필수) | 연락처(이메일·전화번호)는 기본 숨김, "보기" 누를 때만 반환. ④ `reveal_contact` 가 **열람 기록**(누가, 언제, 누구의, 사유)을 `contact_reveal_logs` 에 남김. 시간당 20회 제한 |
| ② | `adminGetDashboardSummary` | 🛡 | — | A1: 인증 대기 수, 미처리 신고 수, 오늘 가입·공고·지원 수 |
| ② | `adminGetStats` | 🛡 | range(7d\|30d\|90d\|custom), from?, to?, groupBy(day\|week\|month) | A6 통계: 가입자(역할별), 인증된 브랜드 수, 공고 게시·마감 수, 지원 수, 공고당 평균 지원자, 선정률, 채팅 개설 수, 채팅 요청 수락률, 신고 수, (나중) 결제액. 지표별 기간 합계 + 시계열 |

### 3-9. 피드백 · 후기 (2026-12-05, [spec/feedback](../spec/feedback.md), [policy/feedback-and-reviews](../policy/feedback-and-reviews.md))

| 종류 | 이름 | 권한 | 입력 | 설명 |
|---|---|---|---|---|
| ③ | `sendServiceFeedback` | 👤 | category(bug\|inconvenience\|suggestion\|other), body(≤2000자), screenshotPaths[](≤3, 이미지), pageUrl, userAgent | 하루 10건. 스크린샷은 `feedback-attachments` 버킷(관리자만 읽기) |
| ② | `listMyServiceFeedback` | 👤 | — | "내가 보낸 의견": 상태, 답변 |
| ② | `adminListServiceFeedback` | 🛡 | status(new\|reviewing\|planned\|done\|closed\|all), category?, page | A7 의견함 |
| ③ | `adminUpdateServiceFeedback` | 🛡 | id, status, internalNote?, reply? | reply 가 있으면 `feedback.replied` 서비스 안 알림 |
| (3-11) | 협업 종료 | | | `endCollaboration` 이 후기 쓰기를 연다 (이전 `markCollaborationComplete` 대체, ADR-0018) |
| ② | `listMyPendingReviews` | 👤 | — | 내가 쓸 수 있는 후기 (12·13 "후기 쓰기" 버튼용) |
| ③ | `submitReview` | 👤 (그 협업의 크리에이터 또는 브랜드 멤버) | applicationId, rating(1~5), body(≤500자), paymentReceived?(received\|not_yet\|not_received, 크리에이터만) | ④ `submit_review`: 협업이 `active` 이거나 종료 후 14일 안일 때만, 방향별 1개, 공개 전까지 덮어쓰기. 양쪽 다 쓰면 즉시 공개 |
| ② | `listOrgReviews` | 🌐 | orgId, page | 브랜드 페이지용, 공개된 크리에이터→브랜드 후기. 평균 별점은 3개 이상일 때만 반환 |
| ② | `listCreatorReviews` | 본인·🏢✅·🛡 | creatorId, page | 크리에이터 프로필용, 공개된 브랜드→크리에이터 후기. 열람 한도 대상 아님 (프로필 열람에 포함) |
| ③ | `adminHideReview` | 🛡 | reviewId, reason | 숨김 + 평균에서 제외 + 감사 로그 |
| ③ | `sendApplicationFeedback` | 🏢 | applicationId, body(≤1000자) | 지원 완료·검토 중일 때만. 그 브랜드와의 채팅방에 `kind = brand_feedback`, `job_id` 를 붙여 넣음 (새 메시지 웹 푸시 규칙 그대로) |
| ③ | `addApplicationNote` / `deleteApplicationNote` | 🏢 (그 org 멤버) | applicationId, body(≤1000자) / noteId(본인 것만) | 팀 내부 메모. 크리에이터에게 어떤 API 로도 반환하지 않음 |
| ② | `listApplicationNotes` | 🏢 (그 org 멤버) | applicationId | 지원서 상세 패널 |
| 예약 작업 | 후기 공개 | | | 매일: 종료 후 14일 지난 협업의 한쪽만 쓴 후기 공개(`review.published`) — pg_cron `process_reviews()`, 4-1장 |

### 3-10. 번역 보기 (2026-12-05, [ADR-0017](../adr/0017-user-content-translation.md), [policy/language-and-translation](../policy/language-and-translation.md))

| 종류 | 이름 | 권한 | 입력 | 설명 |
|---|---|---|---|---|
| (클라이언트) | Chrome 내장 Translator API | — | — | PC Chrome·Edge 에서 먼저 시도. 사용자 기기 안에서 번역하고 서버로 보내지 않음. 지원 안 되는 브라우저면 아래 서버 번역 |
| ③ | `translateText` | 원문을 볼 수 있는 사람 (채팅 참여자 · 공고를 볼 수 있는 사람) | sourceType(message\|job), sourceId, targetLang(ko\|en) | ① 권한 확인 ② `translations` 캐시에 있으면 바로 반환 ③ 사용자 하루 한도(초안 100회)·월 사용량(200만 자의 90%) 확인, 넘으면 `TRANSLATION_UNAVAILABLE` ④ Azure Translator 호출 → 캐시 저장 → 사용량 더함. 공고는 제목·브리프를 함께 번역 |

- 원문 언어(`messages.lang`, `jobs.content_lang`)는 저장할 때 한글 포함 여부로 정한다. 보는 사람의 `locale` 과 다를 때만 화면에 "번역 보기" 를 보여준다.
- Azure 키(`AZURE_TRANSLATOR_KEY`)는 서버 전용 환경변수.

### 3-11. 크리에이터 관리 · 웜업 (2026-12-05, [ADR-0018](../adr/0018-collaboration-warmup-stage.md), [policy/collaboration](../policy/collaboration.md))

| 종류 | 이름 | 권한 | 입력 | 설명 |
|---|---|---|---|---|
| ② | `getWarmupTemplate` / ③ `saveWarmupTemplate` | 👑 | orgId / orgId, steps[] (≤10) | 브랜드 기본 웜업 템플릿. 공고 등록(07)에서 불러옴 |
| ② | `listCollaborations` | 🏢 | orgId?, jobId?, stage?(warmup\|review\|active\|ended), page | 14 크리에이터 관리 목록: 크리에이터, 공고, 단계, 웜업 진행(승인 n/전체), 계정 링크, 활동 시작일 |
| ② | `listMyCollaborations` | 🎨 | status?(ongoing\|ended) | 16 내 협업: 브랜드별로 묶은 협업 목록, 해야 할 일(활동 계정 등록·웜업 제출·보완 요청), 12 선정 카드의 단계 표시 |
| ② | `getCollaboration` | 그 크리에이터 · 그 org 멤버 | id | 웜업 단계별 제출물·상태, 인증 사진은 서명 URL(10분) |
| ③ | `submitWarmupStep` | 🎨 (본인 협업) | stepId, accountUrl?, photoPaths[]?(≤3), note?(≤500자), addToProfile?(bool) | ④ `submit_warmup_step`: 켜진 제출물만 받음, 허용 SNS 링크만, `submitted` 로. 웜업 단계를 모두 내고 `activity_account` 를 하나 이상 내면 협업을 `review` 로 (2026-12-25, 이전: 모든 단계). `addToProfile` 이면 `social_accounts` 에도 추가 |
| ③ | `reviewWarmupStep` | 🏢 | stepId, decision(approve\|request_revision), reviewNote?(보완 요청이면 필수) | ④ `review_warmup_step`. 보완 요청이면 협업을 `warmup` 으로 되돌림 |
| ③ | `activateCollaboration` | 🏢 | collaborationId | ④ `activate_collaboration`: **장기 협업만**. 제출된 단계가 모두 `approved`(웜업 단계는 전부, `activity_account` 는 하나 이상, 2026-12-25 변경) 이고 단계가 `review` 일 때만 → `active`, `activated_at`·`activated_by`, 채팅에 "정식 활동 시작" 시스템 메시지, 크리에이터 알림 |
| ③ | `endCollaboration` | 🏢 | collaborationId | ④ `end_collaboration`: `active` → `ended`, 아직 후기를 안 쓴 쪽에 `review.requested`, 인증 사진 삭제 예정일 기록 (장기·단건 공통) |

| ③ | ~~`saveBrandIdentity`~~ (2026-12-18 화면에서 제거, RPC 는 남아 있음) | 🏢 (그 org 멤버) | orgSlug, kind(business\|individual), name, phone, representative?, address?, registrationNumber?(000-00-00000) | ④ `save_brand_identity`: 브랜드마다 한 행. 사업자는 대표자·주소·등록번호 필수. 이미 보낸 조건서에는 스냅샷이라 영향 없음 |
| ③ | `acceptAgreement` / `declineAgreement` | 🎨 (본인 협업) | agreementId | ④ `accept_agreement` / `decline_agreement`: 처음 조건서(7일 안)만. 동의 → 단건 `active`·장기 `warmup`, 거절 → 협업 `ended`(`agreement_declined`), 지원은 "선정" 그대로 |
| ③ | `proposeAgreementChange` | 🏢 · 🎨 (당사자) | collaborationId, payType, payAmount, videoCount, maxLengthSec, usageRights, productShipping, additional?(≤2000자), note(필수 ≤500자) | ④ `propose_agreement_change`: 동의가 끝났고 끝나지 않은 협업. 플랫폼·통화는 바꿀 수 없음. 응답 대기 중이면 `CONFLICT`(pending), 거절당한 같은 내용 7일 안이면 `CONFLICT`(repeat), 바뀐 게 없으면 `VALIDATION_FAILED`(terms). 응답 기한 3일 |
| ③ | `respondAgreementChange` / `withdrawAgreementChange` | 상대 쪽 / 제안한 쪽 | agreementId, accept(bool) / agreementId | ④ `respond_agreement_change`(동의하면 버전 +1) / `withdraw_agreement_change` |

- 선정(`change_application_status` → `selected`)이 협업을 **`agreement`(조건 확인)** 로 만든다 (ADR-0021). 신원정보는 더 받지 않는다 (2026-12-18, 없으면 브랜드 이름만 담음). 공고 값으로 채운 조건서와 브랜드 정보 스냅샷을 `collaboration_agreements` 에 넣고 크리에이터에게 `agreement.requested`.
  - 단건(단건 UGC·리뷰·언박싱): 동의하면 `active` (`activated_at` = 동의 시각). 단계 없음.
  - 장기(캔버스 UGC): 공고 플랫폼마다 `activity_account` 단계(계정 링크 필수)를 만들고 공고의 웜업 단계를 복사해 두며, 동의하면 `warmup` 으로. 활동 시작은 `activateCollaboration` 으로만.
- 예약 작업 `expire_agreements()` (매시간, SQL): 기한 지난 조건서·변경안 `expired`, 처음 조건서면 협업 `ended`(`agreement_expired`) + `agreement.expired`. pg_cron 등록은 10단계.
- 예약 작업 `purge_warmup_photos()` (매일, Edge Function): 종료 90일 지난 협업의 인증 사진 삭제 (4-1장).

---

## 4. Route Handler (⑤) — 외부에서 HTTP 로 부르는 것만

| 메서드 · 경로 | 용도 | 보호 |
|---|---|---|
| `GET /api/auth/callback` | 카카오 OAuth·이메일 인증 링크 콜백 → 세션 쿠키 설정 → 온보딩 미완료면 `/onboarding`, 아니면 `next` 로 이동 | `next` 는 내부 경로만 허용 |
| `POST /api/uploads/sign` | 이미지·증빙·채팅 첨부 업로드용 서명 토큰 발급 (경로를 서버가 결정). MVP 는 영상 없음 | 로그인 + 레이트리밋 + 크기·MIME 사전검사 |
| `POST /api/uploads/complete` | 업로드 완료 후 매직바이트 확인, 불일치 시 삭제 | 로그인, 본인 경로만 |
| `GET·POST /api/notifications/unsubscribe?token=` | 메일의 원클릭 수신 거부 (`List-Unsubscribe-Post`). 서명된 토큰으로 사용자·항목 식별, 로그인 불필요 | 토큰 서명·만료 검증 |
| `POST /api/webhooks/email` | 메일 반송·스팸신고 처리 (Resend 등) | 서명 검증 |
| `POST /api/webhooks/db` | Supabase DB 웹훅 → 오프라인 사용자 메일 알림 | 공유 시크릿 |
| `GET /sitemap.xml` · `/robots.txt` | `app/sitemap.ts`, `app/robots.ts` | 공개 |
| (나중) `POST /api/webhooks/payments` | 에스크로·결제 | 서명 + 멱등키 |

### 4-1. 예약 작업 (Supabase pg_cron, [ADR-0014](../adr/0014-scheduled-jobs-pg-cron.md))

`/api/cron/*` 는 만들지 않는다. DB 만 바꾸는 작업은 pg_cron 이 SQL 함수를 직접 실행하고, 파일 삭제·메일이 필요한 작업은 Vercel Cron 이 서버 주소(`/api/cron/*`)를 부른다 (2026-12-13 변경: Edge Function 대신, 배포·비밀값 설정을 Vercel 환경 변수 하나로 모으려고).

| 작업 | 주기 | 실행 | 내용 |
|---|---|---|---|
| `close_expired_jobs()` | 매시간 (등록됨 2026-12-09) | SQL | 마감일 지난 공고 `closed` + 결과 못 받은 지원자에게 `job.closed`. 상시모집(`is_rolling`)은 대상 아님 (브랜드가 직접 마감하거나 선정 인원이 차면 마감 안내). 지원·목록은 이와 별개로 항상 `deadline > now()` 확인 |
| `expire_chat_requests()` | 매시간 (등록됨) | SQL | 14일 지난 채팅 요청 `expired`. 하루 남은 요청에 `chat_request.expiring` 알림은 아직 없음 |
| `expire_agreements()` | 매시간 (등록됨) | SQL | 7일 지난 처음 조건서 → 협업 종료(`agreement_expired`), 3일 지난 변경안 `expired` (3-11장) |
| `expire_rolling_applications()` | 매일 (등록됨) | SQL | 상시모집 90일 무응답 지원 `expired` + 이력 + 샘플 삭제 예정 + `application.expired` 알림 |
| `lift_expired_suspensions()` | 매시간 (등록됨) | SQL | 기간이 끝난 이용 정지 해제 |
| `purge_old_logs()` | 매일 (등록됨) | SQL | 7일 지난 크리에이터 찾기 열람 기록(`creator_search_log`) 삭제 |
| `process_reviews()` | 매일 (후기를 MVP 이후로 미뤄 아직 만들지·등록하지 않음) | SQL | 종료 후 14일 지난 협업의 한쪽만 쓴 후기 공개(`review.published`) |
| `purge_sample_links()` | 매일 (등록됨 2026-12-13) | SQL | `application_samples.delete_after` 지난 링크 기록 삭제 + 크리에이터 알림(`application.sample_purged`). 공고가 닫히면(직접 마감·마감일·정원 충족) 트리거가 삭제 예정일을 건다 (선정 안 된 지원 30일, 선정된 지원 90일) |
| `cleanup-files` (웜업 인증 사진 + 증빙 + 연결 안 된 업로드) | 매일 (구현 2026-12-13) | **Next.js 서버 코드** `/api/cron/cleanup-files` (Vercel Cron, `CRON_SECRET`) | 협업 종료 90일 지난 웜업 인증 사진, 결정 90일 지난 인증 증빙, 24시간 넘게 어디에도 연결 안 된 업로드를 Storage API 로 삭제. 대상은 DB 함수(`due_file_cleanups`, `orphan_storage_objects`)가 정하고 파일을 지운 뒤에만 경로 목록을 비움. 탈퇴 회원 파일은 탈퇴 기능이 생기면 |
| `refresh_admin_daily_stats()` | 매시간 | SQL | 관리자 통계 뷰 갱신 |
| 알림 outbox 재처리 · 매일 요약 메일 | 1분마다 · 매일 09:00 KST | Edge Function | [NOTIFICATIONS 3장](./NOTIFICATIONS.md) |
| (광고 메일 시작 후) `consent-reconfirm` | 매일 | Edge Function | 광고 수신 동의 2년 경과자 재확인 메일 (MVP 는 광고 메일이 없어 해당 없음) |

---

## 5. 파일 업로드 흐름

MVP 는 영상을 업로드받지 않는다 (ADR-0011). 아래 흐름은 이미지(`avatar`)·증빙(`evidence`)·채팅 첨부(`chat`, 이미지·PDF)용이다.

```
1. 클라: 파일 선택 → 형식·크기 1차 확인
2. 클라 → POST /api/uploads/sign { kind: 'evidence' | 'avatar' | 'chat' | 'warmup' | 'jobAttachment', conversationId?, collaborationId?, orgId? }
   서버: 권한 확인 → 경로 생성 {bucket}/{owner|conversationId}/{uuid}.{ext} → 업로드 토큰 반환
3. 클라 → Supabase Storage 직접 업로드 (진행률 표시)
4. 클라 → POST /api/uploads/complete { path } → 서버 검증
5. 그 path 를 submitVerification / sendMessage / 프로필 수정에 전달
6. 볼 때: 쿼리가 비공개 파일의 서명 URL(증빙 5분)을 만들어 반환
```

업로드 후 일정 시간(24시간) 안에 어떤 레코드에도 연결되지 않은 파일은 예약 작업 `cleanup-files` 가 삭제한다 (4-1장).

공고 전용 샘플 보관 (2026-12-05 확정, 지원 단위). MVP 는 드라이브 링크라 **우리 쪽 링크 기록**을 지운다:
- `rejected` · `withdrawn` · `expired` 확정 후 30일 뒤 삭제
- 공고 종료(`closed` · `filled`) 시 선정 안 된 샘플 30일 뒤, `selected` 샘플 90일 뒤 삭제
- 지원 마감일(`deadline`)은 삭제 기준이 아니다 (마감 뒤에 선정하는 경우가 많음)
- 삭제 예정일은 `application_samples.delete_after` 에 기록하고, 상태가 바뀔 때 다시 계산한다 (불합격 되돌리기 시 취소)
- 링크 기록을 지울 때 크리에이터에게 서비스 안 알림으로 "이제 드라이브에서 이 파일을 지워도 돼요"를 보낸다

---

## 6. Realtime 채널

| 채널 | 구독자 | 이벤트 | 비고 |
|---|---|---|---|
| `conversation:{id}` (postgres_changes on `messages`) | 참여자 | INSERT | RLS 로 참여자만 수신 |
| `conversation:{id}` (broadcast) | 참여자 | `typing` | 저장 안 함 |
| `user:{id}` (postgres_changes on `notifications`) | 본인 | INSERT | 상단 종 아이콘 배지, TanStack Query 무효화 |
| `job:{id}:applicants` (postgres_changes on `applications`) | 해당 브랜드 멤버 | INSERT/UPDATE | 지원자 보드 실시간 반영 |

---

## 7. 캐시 갱신 규칙 (revalidate)

| 변경 | 갱신할 태그 |
|---|---|
| publishJob / updateOpenJob / closeJob | `job:{id}`, `jobs:list`, `org:{orgId}` |
| applyToJob / withdrawApplication | `job:{id}` (지원자 수) |
| updateCreatorProfile / 포트폴리오 변경 | `creator:{handle}` |
| updateOrganization / 인증 승인 | `org:{orgId}`, 해당 org 공고 전부 |

---

## 8. 스키마 보완 필요 (ARCHITECTURE 5장에 반영 예정)

스펙을 맞춰 보니 아래 테이블·컬럼이 추가로 필요하다.

- `offers` (회사 제안: job_id, creator_id, sent_by, message, status pending|accepted|declined) → MVP 포함
- `saved_jobs` (creator_id, job_id)
- `social_accounts` (creator_id, platform, url, label, description, is_dedicated_app_account, sort_order)
- `portfolio_items.kind` (upload | link), `external_url` — 포트폴리오를 직접 업로드 영상과 링크로 구분 (MVP 는 link 만, 드라이브 링크 허용)
- `application_videos` → `application_samples` (`url`, `delete_after`) — MVP 샘플은 드라이브 링크
- 협업·웜업 (3-11장): `warmup_templates`, `job_warmup_steps`, `collaborations`, `collaboration_steps`, 버킷 `warmup-proofs`
- 피드백·후기 (3-9장): `service_feedback`, `reviews`, `application_notes`, `applications.rejection_reason_code`, `messages.kind` 에 `brand_feedback` 추가
- `creator_experiences` (id, creator_id, company_name, project_name, start_month, end_month, is_current, description, sort_order)
- `experience_social_accounts` (experience_id, social_account_id) — 경험 ↔ SNS 계정 연결 (경험 하나에 여러 계정, 계정 하나가 여러 경험에). 둘 다 같은 크리에이터 것만 연결 가능 (DB 체크). SNS 계정을 삭제하면 연결만 사라짐
- `conversations.origin` (application | offer | direct_request), `status` (pending | active | declined | expired | closed), `requested_by`, `expires_at`
- `creator_profiles.categories text[]`, `face_visibility` 3단계(yes|no|any)
- `jobs.job_type`, `face_requirement` 3단계, `reference_video_urls text[]` (템플릿 구조 필드는 삭제, 2026-12-05), `attachments`, `usage_rights` enum 4종
- `job_questions` (id, job_id, sort_order, kind, label, help_text, options jsonb, required, knockout jsonb, preset_key) — 공고별 지원서 질문
- `application_answers` (application_id, question_id, value jsonb, passes_knockout bool) — unique(application_id, question_id)
- `question_presets` (key, job_type, kind, label, options) — 질문 템플릿 (관리자 관리)
- `jobs.auto_reject_on_knockout bool`
- `applications.meets_requirements bool`, `portfolio_item_ids uuid[]`, `offer_id`, `rejection_reason`
- `verification_requests.status` 에 `needs_info` 추가, `role`(employee|external_manager), `methods text[]`
- `org_invites` (org_id, email/profile_id, invited_by, status, expires_at)
- `messages.kind` (user|system), `attachments`
- `reports`, `audit_logs` (차단은 `blocks` 테이블 대신 `conversations.blocked_by`, ADR-0015)
- `user_warnings` (id, profile_id, reason, report_id, issued_by, created_at), `profiles.status` (active | suspended), `suspended_until`
- `profile_contacts` (profile_id, email, phone) — 연락처는 별도 테이블, RLS 로 아무도 직접 조회 불가, `reveal_contact()` 함수(관리자)로만
- `contact_reveal_logs` (id, admin_id, target_profile_id, reason, ip, created_at) — 지우지 않음
- `admin_daily_stats` (materialized view, 날짜×지표) — pg_cron 으로 1시간마다 갱신. 통계 화면은 이 뷰만 읽어서 원본 테이블에 부담 없음
- `organizations.slug`
