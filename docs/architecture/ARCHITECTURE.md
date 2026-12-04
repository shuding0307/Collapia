# COLLAPIA 아키텍처 설계 (초안 v0.2)

> 작성일 2026-12-03 · 상태: **검토 대기** (확정 전에는 코드 스캐폴딩 안 함)
> 입력: MVP 와이어프레임 13개 화면 (https://claude.ai/artifact/N7cFRGgBaEgiaLCtCLa4UZ)
> 함께 보는 문서: [코드 컨벤션](../CONVENTIONS.md) · [보안 정책](./SECURITY.md) · [API 명세](./API.md) · [알림 설계](./NOTIFICATIONS.md) · [ADR 목록](../adr/README.md)
>
> v0.2 변경: 서비스명 COLLAPIA 확정, 프론트 FSD 구조(4장), SSR/SSG 렌더링 전략(4-1장) 반영

---

## 0. 한 줄 요약

**Next.js(App Router, TypeScript) 하나 + Supabase(Postgres · Auth · Storage · Realtime)** 로 시작한다.
DB는 따로 고를 필요 없이 **Supabase에 포함된 PostgreSQL** 을 쓴다. 별도 Node 백엔드 서버는 MVP 단계에선 만들지 않고, Next.js의 Server Actions / Route Handlers 가 백엔드 역할을 한다.

---

## 1. DB는 뭘 써야 하나?

Supabase 자체가 **PostgreSQL** 위에 만들어진 서비스라서, Supabase를 쓰면 DB는 자동으로 Postgres다. 이 플랫폼에 Postgres가 잘 맞는 이유:

| 필요한 것 | Postgres/Supabase에서 |
|---|---|
| 회사·크리에이터·공고·지원·채팅처럼 서로 얽힌 데이터 | 관계형 DB + 외래키가 정확히 이 용도 |
| "이 영상은 그 브랜드만 볼 수 있음" 같은 권한 | **RLS(Row Level Security)** 로 DB 레벨에서 강제 |
| 공고 필터(국가·언어·플랫폼·보수) | 인덱스 + enum + 배열 컬럼 |
| 공고/크리에이터 검색 | Postgres 전문검색(tsvector) 으로 MVP 충분 |
| 채팅 실시간 | Supabase Realtime (Postgres 변경 구독) |
| 나중에 결제·정산 | 트랜잭션 보장(ACID) 이 돈 다루는 데 필수 |

MongoDB 같은 NoSQL 은 이 서비스의 관계형 구조·권한 모델과 안 맞고, Supabase 와도 따로 놀게 되므로 추천하지 않는다.

---

## 2. 시스템 개요

```
[브라우저 / 모바일 웹]
        │
        ▼
┌──────────────────────────────┐
│ Next.js (Vercel 배포)         │
│  - 페이지 (Server Components) │
│  - Server Actions (폼 처리)    │
│  - Route Handlers (/api/*)    │──── 외부 웹훅 (나중: 결제, 이메일)
│  - Middleware (로그인 세션)    │
└──────────────┬───────────────┘
               │ supabase-js (사용자 세션 / service role)
               ▼
┌──────────────────────────────────────────────┐
│ Supabase                                      │
│  Auth      : 이메일·카카오 로그인              │
│  Postgres  : 모든 데이터 + RLS 권한            │
│  Storage   : 프로필 이미지, 포트폴리오·샘플 영상 │
│  Realtime  : 채팅 메시지, 알림                  │
│  Edge Fn / pg_cron : 마감 처리, 알림 메일 (선택)│
└──────────────────────────────────────────────┘
               │
               ▼
     이메일 발송 (Resend 등) · 나중: 결제(에스크로), 영상 처리(Mux 등)
```

원칙
1. **권한은 DB(RLS)가 최종 책임**. 화면에서 숨기는 것만으로는 막지 않는다.
2. 사용자 요청은 **로그인한 사용자 권한(anon key + 세션)** 으로 DB 접근 → RLS 자동 적용.
3. **service role 키는 서버에서만**, 관리자 승인·시스템 작업에만 사용.

---

## 3. 별도 Node 백엔드가 필요한가? → MVP에선 불필요 (추천)

| | A. Next.js만 (추천) | B. Next.js + 별도 Node(Express/Nest) |
|---|---|---|
| 서버 수 | 1개 (Vercel) | 2개 (Vercel + 별도 서버) |
| 개발 속도 | 빠름, 타입 공유 쉬움 | API 설계·배포·CORS 추가 작업 |
| 비용 | 무료 티어로 시작 가능 | 서버 비용 추가 |
| 권한 | RLS 로 DB가 처리 | 백엔드에 권한 로직 중복되기 쉬움 |
| 맞는 시점 | MVP ~ 초기 성장 | 오래 도는 작업, 모바일 앱 전용 API, 큰 팀 |

**별도 Node 서버를 붙이는 시점(신호)**
- 영상 변환·썸네일 추출처럼 수 분 걸리는 작업을 직접 돌려야 할 때 (단, Mux 같은 외부 서비스를 쓰면 여전히 불필요)
- 네이티브 모바일 앱이 생겨 공개 API를 따로 운영해야 할 때
- 결제·정산 배치가 복잡해질 때

그때도 Next.js 구조를 버릴 필요 없이 `entities/*/api`, `features/*/api` 의 로직을 옮기면 되도록 **비즈니스 로직을 화면 코드와 분리**해 둔다 (아래 4장).

---

## 4. 프론트 구조: FSD (Feature-Sliced Design) + Next.js App Router

자세한 이유는 [ADR-0003](../adr/0003-fsd-frontend-structure.md).

### 레이어 (위 → 아래 방향으로만 import 가능)

| 레이어 | 역할 | COLLAPIA 예시 |
|---|---|---|
| `app` | 앱 전체 초기화: Provider, 전역 스타일, 레이아웃 조각 | QueryProvider, 테마, 토스트 |
| `pages` | 화면 1개 = 슬라이스 1개. 위젯을 조립만 함 | `job-list`, `job-detail`, `applicant-manage`, `chat-room` |
| `widgets` | 여러 기능·엔티티를 묶은 큰 블록 | `job-filter-panel`, `applicant-table`, `chat-window`, `header` |
| `features` | 사용자 행동 1개 (보통 Server Action 포함) | `apply-to-job`, `change-application-status`, `send-message`, `request-verification`, `upload-sample-video` |
| `entities` | 도메인 데이터 + 표시 컴포넌트 + 조회 | `job`, `application`, `creator`, `organization`, `conversation`, `message`, `viewer`(로그인 사용자) |
| `shared` | 도메인 모름. 어디서나 재사용 | `ui/`(버튼 등), `api/supabase`, `lib/`, `config/`, `types/database.ts` |

규칙: 같은 레이어의 다른 슬라이스끼리 import 금지, 슬라이스 밖에서는 `index.ts`(Public API)로만 import. 상세 규칙은 [CONVENTIONS.md](../CONVENTIONS.md).

### 폴더 구조

Next.js 의 `app/`(라우팅) 과 FSD 의 `app`·`pages` 레이어 이름이 겹치므로 FSD 공식 Next.js 가이드 방식을 따른다: **라우팅은 루트 `app/`, FSD 레이어는 `src/`**. 루트 `app/` 의 파일은 `src/pages` 의 화면을 가져와 내보내기만 하는 얇은 껍데기다.

```
COLLAPIA/
├─ app/                          # Next.js 라우팅 전용 (얇게)
│  ├─ layout.tsx                 # src/app 의 Provider 연결
│  ├─ (public)/
│  │  ├─ page.tsx                #   → src/pages/landing
│  │  ├─ jobs/page.tsx           #   → src/pages/job-list
│  │  ├─ jobs/[id]/page.tsx      #   → src/pages/job-detail
│  │  ├─ creators/page.tsx          # 크리에이터 찾기 (인증 회사·매니저만)
│  │  └─ creators/[handle]/page.tsx
│  ├─ (auth)/login · signup · onboarding
│  ├─ (app)/                     # 로그인 필요 (middleware 보호)
│  │  ├─ creator/profile/edit · creator/applications
│  │  ├─ company/jobs/new · jobs/[id]/edit · jobs/[id]/applicants · verify · team
│  │  ├─ messages · messages/[conversationId]
│  │  └─ notifications
│  ├─ admin/
│  ├─ api/webhooks/              # 나중: 결제, 이메일
│  ├─ sitemap.ts · robots.ts     # SEO
├─ pages/README.md               # 빈 폴더 (Next 가 src/pages 를 Pages Router 로 오인하지 않게)
├─ src/
│  ├─ app/        (providers/, styles/)
│  ├─ pages/      (landing/, job-list/, job-detail/, …)
│  ├─ widgets/
│  ├─ features/
│  ├─ entities/
│  └─ shared/     (ui/, api/supabase/, lib/, config/, types/)
├─ middleware.ts                 # 세션 갱신 + 보호 경로
├─ supabase/migrations/ · seed.sql
└─ docs/ (architecture/, adr/, CONVENTIONS.md)
```

### 슬라이스 내부 (segment)

```
src/features/apply-to-job/
├─ ui/ApplyForm.tsx          # 화면
├─ model/schema.ts           # zod 스키마, 타입
├─ api/applyToJob.action.ts  # 'use server' Server Action
└─ index.ts                  # Public API (밖에서는 여기로만 import)
```

- 데이터 읽기: `entities/*/api/*.query.ts` 를 Server Component 에서 호출
- 쓰기: `features/*/api/*.action.ts` (Server Action) → Supabase
- 실시간(채팅·알림)만 Client Component 에서 구독
- 권장 라이브러리: Tailwind + shadcn/ui(`shared/ui`), zod, react-hook-form, `@supabase/ssr`, eslint `eslint-plugin-boundaries`(또는 Steiger)로 레이어 규칙 자동 검사

---

## 4-1. 렌더링 전략 (SSR / SSG / ISR)

SEO 와 첫 로딩 속도를 위해 **"공개 화면은 HTML 을 미리 만들어 캐시, 로그인 화면은 서버에서 그때그때 렌더링, 클라이언트 JS 는 최소"** 로 간다. 이유는 [ADR-0004](../adr/0004-rendering-strategy.md).

| 화면 | 방식 | 갱신 | SEO |
|---|---|---|---|
| 랜딩, 소개, UGC 가이드/블로그 | **SSG** (빌드 시 생성) | 배포 시 | 메타태그 + OG 이미지 |
| 공고 상세 `/jobs/[id]` | **ISR** (처음 요청 때 생성 후 캐시) | 공고 수정·마감 시 `revalidateTag('job:{id}')` 로 즉시 갱신 | 메타태그, JobPosting 구조화 데이터(JSON-LD), sitemap |
| 크리에이터 공개 프로필 | **ISR** | 프로필 수정 시 revalidate | 메타태그, sitemap |
| 공고 목록 `/jobs` | 필터 없는 1페이지는 **ISR**(짧은 주기, 예: 60초), 필터 조합·2페이지 이후(`?page=`)는 **SSR**. 페이지 번호 방식(API 1-4) | — | 기본 1페이지만 색인, 필터 URL 은 canonical 처리, 2페이지 이후는 `noindex, follow` (공고 상세는 sitemap 으로 색인) |
| 로그인 후 화면 (대시보드, 지원자 관리, 내 지원) | **SSR (dynamic)** | 매 요청 | `noindex` |
| 채팅, 알림 | SSR 로 첫 화면 + 클라이언트 Realtime 구독 | 실시간 | `noindex` |

구현 원칙
- 공개 캐시 페이지에서는 **쿠키를 읽지 않는 Supabase 클라이언트**(anon, 공개 데이터만)를 쓴다. 쿠키를 읽으면 페이지 전체가 dynamic 으로 바뀌어 캐시가 깨진다.
- 공개 페이지 안의 "로그인 사용자 전용" 부분(예: 공고 상세의 "지원하기/이미 지원함" 버튼)은 작은 Client Component 또는 Suspense 로 분리해 나중에 채운다.
- 기본은 Server Component, `'use client'` 는 상호작용이 필요한 말단 컴포넌트에만.
- 이미지 `next/image`, 영상은 클릭 전까지 썸네일만 (lazy).
- 폰트는 **Pretendard** (CONVENTIONS 7장). npm `pretendard` 패키지의 dynamic subset CSS 를 전역 스타일에서 import 해 우리 도메인에서 제공 → 화면에 쓰인 글자 묶음만 내려받고, 외부 CDN 이 없어 CSP 수정도 필요 없다.
- `generateMetadata` 로 페이지별 title/description/OG, `app/sitemap.ts`·`robots.ts` 자동 생성.

---

## 5. 데이터 모델 (ERD)

```
auth.users 1─1 profiles ─┬─ 1─1 creator_profiles ─ 1─N portfolio_items
                         │
                         └─ N─M organizations (via org_members: role=owner|admin|manager)
                                  │
                                  ├─ 1─N verification_requests
                                  └─ 1─N jobs ─ 1─N applications ─ 1─N application_videos
                                                        │
                                                        └─ status_history

conversations ─ N─M profiles (via conversation_participants)
conversations 1─N messages
(나중) offers · contracts · payments · deliverables · reviews · reports
```

### 주요 테이블

공통 enum `platform` = `tiktok | instagram | youtube | facebook | naver_clip` (화면 표기: TikTok, Instagram Reels, YouTube Shorts, Facebook Reels, 네이버 클립). 공고 플랫폼, 크리에이터 플랫폼·SNS 계정, 포트폴리오 링크, 검색 필터가 모두 이 하나를 쓴다. 플랫폼 추가는 enum 값 + 링크 허용 도메인만 늘리면 된다.

**profiles** — 모든 사용자 공통
`id (=auth.users.id)`, `account_type` enum(creator | company | manager | admin), `display_name`, `avatar_path`, `country`, `languages text[]`, `created_at`

**creator_profiles**
`profile_id`, `handle` (unique), `bio`, `platforms platform[]`, `niches text[]`, `face_visible bool`, `rate_min`, `currency`, `is_public bool`

**portfolio_items**
`id`, `creator_id`, `kind` (upload | link), `video_path` (upload 일 때), `external_url` (link 일 때, 허용 도메인만), `thumbnail_path`, `title`, `platform`, `duration_sec`, `visibility` (public | private), `sort_order`

**creator_experiences** — 프로필 "경험"
`id`, `creator_id`, `company_name`, `project_name`, `start_month date`, `end_month date` (null = 진행 중), `is_current bool`, `description`, `sort_order`

**social_accounts** — 크리에이터 SNS 계정 (플랫폼마다 여러 개)
`id`, `creator_id`, `platform`, `url`, `label` (크리에이터가 붙이는 이름, 예: "앱 전용 계정"), `description`, `is_dedicated_app_account`, `sort_order`

**experience_social_accounts** — 경험에 사용한 SNS 계정 연결 (N:M)
`experience_id`, `social_account_id`, primary key(둘 다). 같은 크리에이터의 경험·계정끼리만 연결 (트리거 검사)

**organizations** — 회사/브랜드
`id`, `name`, `website`, `logo_path`, `country`, `verification_status` enum(unverified | pending | verified | rejected), `verified_at`

**org_members** — 회사 ↔ 사람 (매니저/대행사 포함)
`org_id`, `profile_id`, `role` enum(owner | admin | manager), `invited_by`, `status` (invited | active)
→ "Brand · 담당 매니저 X" 표시는 `jobs.posted_by` + 이 테이블로 만든다. 한 매니저가 여러 브랜드에 소속 가능.

**verification_requests**
`id`, `org_id`, `method` enum(domain_email | business_registration | brand_invite | other_proof), `evidence_path`, `email_domain`, `status` (pending | approved | rejected), `approved_via` (admin | domain_auto), `post_reviewed_at` (자동 승인 사후 확인 시각), `reviewed_by`, `review_note`

**jobs** — 공고
`id`, `org_id`, `posted_by`, `title`, `brief`, `status` enum(draft | open | closed | filled),
`headcount`, `pay_type` (per_video | fixed), `pay_amount`, `currency`,
`face_required bool`, `languages text[]`, `countries text[]`, `platforms platform[]`,
`video_length_sec`, `video_count`, `is_rolling bool` (상시모집), `deadline` (상시모집이면 null, check: `is_rolling or deadline is not null`), `product_shipping bool`,
`usage_rights` (기간·채널·광고사용 여부 jsonb), `sample_required bool`, `published_at`

**job_questions** — 공고별 지원서 질문 (회사가 직접 작성, LinkedIn Easy Apply 방식)
`id`, `job_id`, `sort_order`, `kind` (yes_no | single_choice | multi_choice | number | short_text | long_text | url), `label`, `help_text`, `options jsonb`, `required bool`, `knockout jsonb` (자동 불합격 조건, 브랜드 멤버만 조회), `preset_key`
→ 공고당 최대 10개. 지원자가 생기면 기존 질문은 잠김. `jobs.auto_reject_on_knockout` 로 즉시 불합격 여부 선택

**application_answers** — 질문 답변
`application_id`, `question_id`, `value jsonb`, `passes_knockout bool`, unique(application_id, question_id)

**question_presets** — 질문 템플릿 (예: 캔버스 UGC "전용 계정 운영 가능?", "하루 업로드 가능 개수")

**applications** — 지원
`id`, `job_id`, `creator_id`, `cover_note`, `status` enum(applied | reviewing | selected | rejected | withdrawn | expired), `meets_requirements bool` (질문 조건 충족 여부), `created_at`, unique(job_id, creator_id)

**application_videos** — 공고 전용 샘플 영상 (그 브랜드만 열람)
`id`, `application_id`, `video_path`, `duration_sec`

**application_status_history** — 상태 변경 기록 (누가, 언제)

**conversations / conversation_participants / messages**
`conversations`: `id`, `job_id` (null 가능: 프로필에서 건 채팅), `application_id` (null 가능), `origin` (application | offer | direct_request), `status` (pending | active | declined | expired | closed), `requested_by`, `expires_at` (pending 일 때 7일 뒤), `created_by`
`messages`: `id`, `conversation_id`, `sender_id`, `body`, `attachments`, `created_at`, `read_at`

**notifications** 외 알림·동의 테이블 (`notification_outbox`, `notification_deliveries`, `notification_preferences`, `consent_records`, `legal_documents`) → [NOTIFICATIONS.md](./NOTIFICATIONS.md) 4장

---

## 6. 권한 (RLS) 정책

공통 헬퍼 함수 (SQL, `security definer`):
- `is_org_member(org_id)` — 현재 사용자가 그 회사의 owner/admin/manager 인지
- `is_org_verified(org_id)`
- `is_conversation_participant(conv_id)`
- `is_admin()`

| 테이블 | 읽기 | 쓰기 |
|---|---|---|
| profiles | 누구나 기본 정보 | 본인만 |
| creator_profiles / portfolio_items | `is_public` / `visibility=public` 이면 누구나, 아니면 본인 | 본인만 |
| creator_experiences / social_accounts / experience_social_accounts | 크리에이터 프로필을 볼 수 있는 사람 | 본인만 |
| profile_contacts | 아무도 직접 조회 불가 (`reveal_contact()` 관리자 함수로만, 열람 기록 남김) | 본인 |
| contact_reveal_logs · user_warnings | 관리자 | 시스템 함수만 |
| admin_daily_stats | 관리자 | pg_cron |
| 크리에이터 찾기 (`search_creators` 함수) | `is_verified_brand_member()` 인 사람만 실행 | — |
| organizations | 누구나 (이름·로고·인증 배지) | 해당 org owner/admin |
| verification_requests | 해당 org 멤버, 관리자 | 생성: org 멤버 / 승인: 관리자만 (service role) |
| jobs | `status='open'` 이면 누구나, draft 는 org 멤버만 | org 멤버. **`open` 으로 바꾸기는 `is_org_verified` 일 때만** (미인증은 초안만) |
| applications | 지원한 크리에이터 본인 + 해당 공고 org 멤버 | 생성: 크리에이터 본인(공고 open일 때) / 상태 변경: org 멤버 / 철회: 본인 |
| application_videos | 지원자 본인 + 해당 공고 org 멤버 **만** | 지원자 본인 |
| job_questions | 공고를 볼 수 있는 사람 (단 `knockout` 컬럼은 org 멤버만, 크리에이터용은 knockout 뺀 뷰 사용) | org 멤버, 지원자가 생기면 기존 질문 수정·삭제 불가 |
| application_answers | 지원자 본인 + 해당 공고 org 멤버 | 지원 시 `apply_to_job` 함수로만 (수정 불가) |
| conversations / messages | 참여자만 | 참여자만, 대화 생성은 서버(Server Action)에서 조건 확인 후 |
| notifications | 본인 | 시스템(트리거/서버) |

상태 변경 규칙(applied→reviewing→selected/rejected, 최종 후보 단계 없음)은 DB 함수 `change_application_status` 에서 허용된 전이만 통과시킨다.

---

## 7. 영상 · 파일 처리 (Supabase Storage)

버킷 구성
| 버킷 | 공개 여부 | 내용 |
|---|---|---|
| `avatars` | public | 프로필·회사 로고 |
| `portfolio` | private (공개 항목은 서명 URL) | 포트폴리오 영상 |
| `application-samples` | private | 공고 전용 샘플 영상 — RLS 로 해당 브랜드만 |
| `verification` | private | 사업자등록증 등 증빙 — 관리자만 |

경로 규칙: `application-samples/{job_id}/{application_id}/{file}` → Storage RLS 에서 경로의 job_id 로 org 멤버 여부 검사.

샘플 영상 보관: 지원 단위로 삭제 (불합격·취소·만료 30일 뒤, 공고 종료 시 미선정 30일·선정 90일 뒤). 상세는 API 5장.

업로드 흐름
1. 브라우저에서 Supabase Storage 로 **직접 업로드** (서버를 거치지 않음, 큰 파일은 resumable/TUS 업로드)
2. 업로드 완료 → DB 에 메타데이터(`video_path`, 길이) 저장
3. 재생 시 짧은 만료의 **서명 URL** 발급

MVP 제한 (2026-12-04 확정): 형식 mp4/mov, 세로 9:16, **영상 길이 최대 1분 30초(90초)**, 용량 최대 200MB. 길이는 업로드 전 클라이언트에서 1차 확인, 업로드 완료 후 서버에서 다시 확인해 초과 시 삭제. Supabase 요금제별 파일 크기 상한이 다르니 200MB가 허용되는 플랜인지 확인 필요 (무료 플랜은 상한이 낮음).
나중: 썸네일 자동 추출·압축·스트리밍이 필요해지면 Mux / Cloudflare Stream 같은 영상 서비스로 교체 (워터마크도 여기서).

---

## 8. 채팅 (Realtime)

- 대화방은 세 경우에만 서버(DB 함수)에서 생성 → 그 외 연락 불가를 DB 로 강제.
  1. 크리에이터가 **지원**할 때 → 바로 `active`
  2. 회사가 공고로 **제안**할 때 → 바로 `active`
  3. 인증된 회사·매니저가 **프로필에서 채팅 걸기** → `pending`, 회사의 첫 메시지 1개만 보임. 크리에이터가 수락해야 `active`, 거절하면 `declined`, 7일 무응답이면 `expired` (와이어프레임 제안 규칙, 확정 대기)
- `pending` 상태에서는 회사가 추가 메시지를 보낼 수 없다 (RLS `with check`).
- 채팅 메시지의 연락처(전화번호·메신저 아이디 등)는 **자동으로 가리지 않는다** (2026-12-04 수현 결정). 프로필·지원서에는 연락처 필드 자체를 두지 않는다.
- 클라이언트는 `messages` 테이블의 자기 대화방 INSERT 를 Realtime 으로 구독. RLS 가 적용되므로 남의 대화는 안 옴.
- 읽음 표시·안 읽은 수는 `read_at` / `conversation_participants.last_read_at` 로.

---

## 9. 인증 · 역할

- Supabase Auth: 이메일(매직링크/비밀번호) + **카카오 로그인** (2026-12-04 확정). Google 은 보류 (해외 사용자 늘면 추가)
  - 카카오: Supabase 기본 제공 Kakao provider 사용. 카카오 디벨로퍼스 앱 등록, 동의 항목에 `account_email` 필요 (이메일을 필수 동의로 받으려면 비즈 앱 전환 필요할 수 있음). 이메일을 못 받으면 가입 후 이메일 입력·인증 단계 추가
- **가입 순서 (2026-12-04 수현 확정)**: ① 로그인/가입 먼저 (이메일+비밀번호 또는 카카오) → ② `/onboarding` 에서 역할 선택 → ③ 정보 입력·동의 → 완료
  - 이메일은 로그인한 계정의 이메일이 자동으로 들어감 (카카오가 이메일을 안 준 경우에만 온보딩에서 이메일 입력·인증)
  - Auth 가입 시 트리거가 `profiles` 를 `account_type = null`, `onboarded_at = null` 로 만든다
  - `middleware.ts`: 로그인했지만 `onboarded_at` 이 없으면 `/onboarding` 외 모든 로그인 화면에서 `/onboarding` 으로 보냄. 공개 화면은 볼 수 있음
  - RLS: 지원·공고 작성·채팅 등 쓰기 정책에 `is_onboarded()` 조건 추가
- 온보딩 완료 시 `profiles.account_type` 저장. **첫 역할(첫 화면 기준)일 뿐 권한 판단에 쓰지 않는다.** 한 계정이 크리에이터와 회사·매니저를 함께 할 수 있고(2026-12-05 확정), 다른 역할은 `addRole` 로 추가한다. 권한은 `creator_profiles` / `manager_profiles` / `org_members(active)` 행이 있는지로 판단
  - 자기가 `active` 멤버인 org 의 공고에는 지원·제안 받기 불가 (`apply_to_job`, `send_offer` 에서 차단)
  - 크리에이터 → creator_profiles 생성
  - 회사 → organizations 생성 + 본인을 owner 로 org_members 등록
  - 매니저/대행사 → 기존 브랜드 초대 수락 또는 브랜드를 대신 등록(인증 필요)
- 역할 체크는 두 겹: 화면/Server Action 에서 1차 (UX), RLS 에서 최종.
- 관리자 = `account_type='admin'` (운영자 계정 몇 개만).

---

## 10. 회사 인증 흐름

```
회사 가입 → [unverified] 공고 초안만 작성 가능
   │ 인증 신청 (방법 택1)
   ├─ 회사 도메인 이메일 : 인증코드 메일 → 확인되면 자동 승인 가능(무료 메일 도메인 제외)
   ├─ 사업자등록증 업로드 : 관리자 수동 검토
   ├─ 브랜드 초대 : 이미 인증된 org 의 owner 가 초대 → 자동으로 멤버 + 인증 상태 상속
   └─ 기타 증빙 : 관리자 수동 검토
   ▼
[pending] → 관리자 페이지에서 승인/반려 (사유 입력, 메일 알림)
   ▼
[verified] → 공고 게시(open) 가능, 인증 배지 표시
```

MVP 부터 도메인 이메일은 **자동 승인 + 관리자 사후 확인** (2026-12-05 확정). 조건: 코드 확인, 웹사이트와 같은 도메인, 무료 메일 아님, 같은 도메인·같은 이름의 인증 org 없음. 하나라도 걸리면 `pending` 으로 관리자 검토. 웹사이트 주소는 신청자가 입력하므로 배지에 확인된 도메인을 함께 표시한다. 관리자가 취소하면 `unverified` 로 돌아가고 미인증 게시 제한이 다시 걸린다.

**owner 없는 org** (2026-12-05): 매니저가 브랜드를 먼저 등록하면 owner 없이 생긴다. `organizations.created_by` 를 기록하고, owner 가 없는 동안은 만든 매니저가 브랜드 페이지를 편집한다. 실제 회사가 넘겨받는 소유권 신청 흐름은 MVP 이후 (mvp-spec 4장).

---

## 11. 나중을 위한 확장 포인트

| 기능 | 지금 해 둘 것 | 나중에 추가 |
|---|---|---|
| 에스크로 결제 | 금액·통화를 공고/지원에 정확히 저장 (정수, 최소단위) | `offers`, `contracts`, `payments`, `payouts` 테이블 + Stripe Connect 또는 국내 PG 웹훅 (`/api/webhooks`) |
| 계약서 | 공고에 `usage_rights` 구조화 저장 | 계약 템플릿 + 전자서명 |
| 협업 관리 | 지원 상태에 `selected` 까지 | `deliverables` (초안 제출 → 수정요청 → 승인), 상품 배송 추적 |
| 리뷰·평판 | — | `reviews` (양방향) |
| 수익 모델 (영상당 $20, 크리에이터 12 / 플랫폼 8) | 통화·금액 컬럼 | `platform_fee` 계산을 payments 에 기록 |
| 다국어 | 텍스트 하드코딩 피하기 | next-intl |
| 검색 고도화 | Postgres 전문검색 | 필요 시 Meilisearch/Algolia |
| 모바일 앱 | entities·features 의 api 세그먼트에 로직 분리 | 그때 별도 API 서버 검토 (3장) |

---

## 12. 환경 · 배포

- 환경: `local` (Supabase CLI 로 로컬 DB) → `staging` → `production` (Supabase 프로젝트 2개)
- 배포: Next.js → Vercel, DB 변경은 `supabase/migrations` SQL 로만 (대시보드에서 직접 수정 금지)
- 비밀값: `.env.local` (git 제외). `SUPABASE_SERVICE_ROLE_KEY` 는 절대 클라이언트 번들에 넣지 않음.

---

## 13. 결정이 필요한 것

1. ~~별도 Node 백엔드~~ → **Next.js 단독으로 확정** (ADR-0002, 2026-12-04)
2. ~~영상 용량·길이 상한~~ → **길이 최대 1분 30초, 용량 200MB로 확정** (2026-12-04)
3. ~~채팅에서 선정 이후 연락처 공개~~ → **채팅 연락처는 처음부터 가리지 않음** (2026-12-04)
4. ~~초기 로그인 방식~~ → **이메일 + 카카오로 확정, Google 보류** (2026-12-04)
5. **[미정] 프로필에서 회사가 건 채팅을 크리에이터가 수락해야 열리게 할지** — 지금은 기본값으로 "수락해야 열림, 7일 무응답 시 만료"로 설계 (스팸 방지, 나중에 완화하기 쉬움). 바로 열리게 바꾸려면 `sendChatRequest` 가 대화방을 `active` 로 만들도록 한 줄만 바꾸면 됨

위 확정 후 → 스캐폴딩 순서: 프로젝트 생성 → Supabase 연결·Auth → 스키마/RLS 마이그레이션 → 공고 목록/상세 → 지원 → 지원자 관리 → 채팅 → 인증·관리자.
