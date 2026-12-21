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
| 공고/크리에이터 검색 | `pg_trgm` + `ILIKE` 로 MVP 충분 (기본 전문검색 tsvector 는 한국어 형태소 분석이 없어 "핏플랜을"로 "핏플랜"을 못 찾음) |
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
│  Storage   : 이미지, 인증 증빙, 채팅 첨부 (영상 X) │
│  Realtime  : 채팅 메시지, 알림                  │
│  Edge Fn / pg_cron : 예약 작업 전부, 알림 메일   │
└──────────────────────────────────────────────┘
               │
               ▼
     이메일 발송 (Resend 등) · 번역 (Azure AI Translator 무료 구간, ADR-0017) · 나중: 결제(에스크로), 영상 처리(Mux 등)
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
├─ app/                          # Next.js 라우팅 전용 (얇게). 주소 목록은 API 2장이 기준
│  ├─ layout.tsx                 # src/app 의 Provider 연결
│  ├─ [locale]/                  # 아래 라우트 그룹 전체가 이 안에 들어감. ko 는 접두사 없음, en 은 /en (ADR-0016)
│  ├─ (public)/
│  │  ├─ page.tsx                #   → src/pages/landing
│  │  ├─ jobs/page.tsx           #   → src/pages/job-list
│  │  ├─ jobs/[id]/page.tsx      #   → src/pages/job-detail
│  │  ├─ creators/page.tsx       # 크리에이터 찾기 (인증 회사·매니저만)
│  │  ├─ creators/[handle]/page.tsx
│  │  ├─ brands/page.tsx · brands/[slug]/page.tsx
│  │  └─ managers/[id]/page.tsx
│  ├─ (auth)/login · signup · onboarding · verify-email
│  ├─ (app)/                     # 로그인 필요 (middleware 보호)
│  │  ├─ me/profile · me/applications · me/collaborations · me/collaborations/[id] · me/saved · me/verify · me/feedback · me/settings/notifications
│  │  ├─ studio/jobs · studio/jobs/new · studio/jobs/[id]/edit · studio/jobs/[id]/applicants · studio/brands/[orgId]/settings
│  │  ├─ messages · messages/[conversationId]
│  │  └─ notifications
│  ├─ admin/                     # verifications · jobs · users · reports · feedback · stats
│  ├─ api/                       # auth/callback · uploads/* · webhooks/* (예약 작업은 pg_cron, ADR-0014)
│  ├─ sitemap.ts · robots.ts     # SEO
├─ pages/README.md               # 빈 폴더 (Next 가 src/pages 를 Pages Router 로 오인하지 않게)
├─ src/
│  ├─ app/        (providers/, styles/)
│  ├─ pages/      (landing/, job-list/, job-detail/, …)
│  ├─ widgets/
│  ├─ features/
│  ├─ entities/
│  └─ shared/     (ui/, api/supabase/, api/storage/, i18n/, lib/, config/, types/)
├─ scripts/                      # check-rls.mts · check-messages.mts (CI)
├─ proxy.ts                      # 언어 판별(next-intl) · 나중에 세션 갱신 + 보호 경로 (Next 16 에서 middleware.ts → proxy.ts)
├─ messages/ (ko.json, en.json) # 화면 문구 (next-intl)
├─ supabase/migrations/ · seed.sql
└─ docs/ (spec/, policy/, architecture/, adr/, CONVENTIONS.md, DESIGN.md)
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
| 크리에이터 공개 프로필 | 기본 정보만 **ISR**, 계정 링크·경험·포트폴리오는 본인·인증된 회사·매니저·관리자에게만 요청 시 채움 | 프로필 수정 시 revalidate | 기본 정보만 메타태그·sitemap 노출, 크리에이터가 검색 노출을 끄면 `noindex`·sitemap 제외 ([ADR-0010](../adr/0010-crawling-scope.md)) |
| 브랜드 둘러보기 `/brands` | 필터 없는 1페이지 **ISR**(짧은 주기), 필터·2페이지 이후 **SSR** | — | 1페이지만 색인 |
| 브랜드 페이지 | **ISR** | 브랜드 수정·인증 시 revalidate | 메타태그, sitemap |
| 매니저 프로필 | **ISR** | 프로필 수정 시 revalidate | `noindex`, sitemap 제외 |
| 공고 목록 `/jobs` | 필터 없는 1페이지는 **ISR**(짧은 주기, 예: 60초), 필터 조합·2페이지 이후(`?page=`)는 **SSR**. 페이지 번호 방식(API 1-4) | — | 기본 1페이지만 색인, 필터 URL 은 canonical 처리, 2페이지 이후는 `noindex, follow` (공고 상세는 sitemap 으로 색인) |
| 로그인 후 화면 (대시보드, 지원자 관리, 내 지원) | **SSR (dynamic)** | 매 요청 | `noindex` |
| 채팅, 알림 | SSR 로 첫 화면 + 클라이언트 Realtime 구독 | 실시간 | `noindex` |

구현 원칙
- 공개 캐시 페이지에서는 **쿠키를 읽지 않는 Supabase 클라이언트**(anon, 공개 데이터만)를 쓴다. 쿠키를 읽으면 페이지 전체가 dynamic 으로 바뀌어 캐시가 깨진다.
- 공개 페이지 안의 "로그인 사용자 전용" 부분(예: 공고 상세의 "지원하기/이미 지원함" 버튼)은 작은 Client Component 또는 Suspense 로 분리해 나중에 채운다.
- **Next.js 16 의 Cache Components 가 켜져 있다** (`cacheComponents: true`, 1단계 확인). 위 표의 "ISR" 은 `'use cache'` + `cacheLife()` + `cacheTag()` 로 만들고, 수정 시 `revalidateTag()` 로 갱신한다. 쿠키·헤더를 읽는 부분은 `<Suspense>` 안에 둔다. 코드를 쓰기 전에 `node_modules/next/dist/docs/` 의 해당 가이드를 확인한다 (AGENTS.md).
- 기본은 Server Component, `'use client'` 는 상호작용이 필요한 말단 컴포넌트에만.
- **언어**: 공개 캐시 페이지는 언어(`ko`·`en`)별로 따로 ISR 캐시된다. 각 페이지에 `hreflang` 대체 링크, sitemap 은 언어별 주소를 모두 넣는다. 사용자가 쓴 글은 번역하지 않고 원문으로 색인 (ADR-0016).
- 이미지 `next/image`, 영상은 클릭 전까지 썸네일만 (lazy).
- 폰트는 **Pretendard** (CONVENTIONS 7장). npm `pretendard` 패키지의 dynamic subset CSS 를 전역 스타일에서 import 해 우리 도메인에서 제공 → 화면에 쓰인 글자 묶음만 내려받고, 외부 CDN 이 없어 CSP 수정도 필요 없다.
- `generateMetadata` 로 페이지별 title/description/OG, `app/sitemap.ts`·`robots.ts` 자동 생성. sitemap 에는 공고 상세·브랜드 페이지·검색 노출을 켠 크리에이터 프로필만 넣고, `robots.ts` 에서 AI 학습·수집 크롤러를 차단한다 ([policy/crawling](../policy/crawling.md)). **변경 (2026-12-19)**: 공고 상세 · 브랜드 · 크리에이터 화면이 로그인 뒤로 가서 sitemap 에는 랜딩과 공고 목록만 넣는다. 로그인 전 접근은 `proxy.ts` 가 막는다 (열어 둔 주소는 `src/shared/config/guest-access.ts`).

---

## 5. 데이터 모델 (ERD)

```
auth.users 1─1 profiles ─┬─ 0..1 creator_profiles ─┬─ 1─N portfolio_items
                         │                          ├─ 1─N social_accounts
                         │                          └─ 1─N creator_experiences  (N─M social_accounts via experience_social_accounts)
                         ├─ 0..1 manager_profiles
                         └─ N─M organizations (via org_members: role=owner|admin|manager, status=invited|requested|active)
                                  ├─ 1─N verification_requests
                                  └─ 1─N jobs ─┬─ 1─N job_questions
                                               ├─ 1─N offers
                                               └─ 1─N applications ─┬─ 1─N application_samples
                                                                     ├─ N─M portfolio_items (application_portfolio_items)
                                                                     ├─ 1─N application_answers
                                                                     ├─ 1─N application_notes
                                                                     ├─ 0..1 collaborations (선정되면, ADR-0018) ─ 1─N collaboration_steps
                                                                     ├─ 0..2 reviews (방향별 1개)
                                                                     └─ 1─N application_status_history

conversations (org ↔ creator 하나, ADR-0015) 1─N messages, conversation_reads (읽음)
사용자별: notifications · push_subscriptions · saved_jobs · service_feedback
운영: reports · audit_logs · admins · currency_rates
(나중) contracts · payments · deliverables
```

- 권한은 `account_type` 이 아니라 **역할 행이 있는지**로 판단한다: 크리에이터 = `creator_profiles` 행, 매니저 = `manager_profiles` 행, 브랜드 멤버 = `org_members(status='active')` 행, 관리자 = `admins` 행 (dev-plan 1-5). `account_type` 은 가입 때 고른 유형 기록과 화면 분기 기본값으로만 쓴다.
- 금액은 **통화별 최소 단위 정수**로 저장한다: USD·EUR 는 cent, KRW 는 원 (소수 없음). 변환은 `shared/lib/money.ts` 한 곳에서.

### 주요 테이블

공통 enum `platform` = `tiktok | instagram | youtube` (화면 표기: TikTok, Instagram Reels, YouTube Shorts. 2026-12-05 Facebook·네이버 클립 제외). 공고는 그 밖의 플랫폼을 `jobs.other_platforms text[]` 에 직접 입력한다. 공고 플랫폼, 크리에이터 플랫폼·SNS 계정, 포트폴리오 링크, 검색 필터가 모두 이 하나를 쓴다. 플랫폼 추가는 enum 값 + 링크 허용 도메인만 늘리면 된다.

**profiles** — 모든 사용자 공통
`id (=auth.users.id)`, `account_type` enum(creator | company | manager, 가입 유형 기록용), `display_name`, `avatar_path`, `country` (거주 국가, 필수. 활동 국가는 MVP 이후), `languages text[]`, `status` (active | suspended), `locale` (ko | en, 화면·알림 언어, ADR-0016), `onboarded_at`, `created_at`

**admins** — 관리자 (운영자 계정 몇 개). `profile_id`, `created_at`. `is_admin()` 은 이 테이블을 본다 (`account_type='admin'` 은 쓰지 않음)

**creator_profiles**
`profile_id`, `handle` (unique), `headline`, `bio`, `platforms platform[]`, `categories text[]`, `face_visibility` enum(yes | no | any), `rate_amount` (최소 단위 정수), `currency` (USD | KRW | EUR), `is_public bool` (크리에이터 찾기 노출), `search_indexable bool` (검색엔진 노출, 기본 true, ADR-0010)

**manager_profiles**
`profile_id`, `agency_name`, `manager_type` (individual | agency), `countries text[]`, `specialties text[]`

**portfolio_items**
`id`, `creator_id`, `kind` (upload | link, **MVP 는 link 만**, ADR-0011), `video_path` (upload 일 때, 나중), `external_url` (link 일 때, 허용 도메인만: SNS + `drive.google.com`), `thumbnail_path`, `title`, `platform` (SNS 일 때, 드라이브면 null), `duration_sec`, `visibility` (public | private), `sort_order`

**creator_experiences** — 프로필 "경험"
`id`, `creator_id`, `company_name`, `project_name`, `start_month date`, `end_month date` (null = 진행 중), `is_current bool`, `description`, `sort_order`

**social_accounts** — 크리에이터 SNS 계정 (플랫폼마다 여러 개)
`id`, `creator_id`, `platform`, `url`, `label` (크리에이터가 붙이는 이름, 예: "앱 전용 계정"), `description`, `is_dedicated_app_account`, `sort_order`

**experience_social_accounts** — 경험에 사용한 SNS 계정 연결 (N:M)
`experience_id`, `social_account_id`, primary key(둘 다). 같은 크리에이터의 경험·계정끼리만 연결 (트리거 검사)

**organizations** — 회사/브랜드
`id`, `slug` (unique), `name`, `name_normalized` (공백·대소문자 정리, 인증된 org 와 같은 값이면 생성·변경 차단), `website`, `logo_path`, `cover_path`, `description`, `industry`, `country`, `verification_status` enum(unverified | pending | verified | rejected), `verified_at`, `created_by` (owner 가 없을 때 편집 권한, 브랜드 넘겨받기는 MVP 이후)

**org_members** — 회사 ↔ 사람 (매니저/대행사 포함)
`org_id`, `profile_id`, `role` enum(owner | admin | manager), `role_title` (employee | external_manager), `description` (업무 설명), `invited_by`, `status` (invited | requested | active)
→ 권한은 `status='active'` 일 때만. 연결 요청은 본인이 `requested` 로만 만들고, `active` 전환은 그 org 의 owner/admin 만 (`accept_member` RPC). owner 가 없는 org 도 허용.
→ "Brand · 담당 매니저 X" 표시는 `jobs.posted_by` + 이 테이블로 만든다. 한 매니저가 여러 브랜드에 소속 가능.

**org_invites** — 이메일 초대. `id`, `org_id`, `email`, `profile_id` (가입자면), `invited_by`, `status` (pending | accepted | declined | expired), `expires_at`

**verification_requests**
`id`, `org_id`, `method` enum(domain_email | business_registration | brand_invite | other_proof), `evidence_path`, `email_domain`, `status` (pending | approved | rejected), `approved_via` (admin | domain_auto), `post_reviewed_at` (자동 승인 사후 확인 시각), `reviewed_by`, `review_note`

**jobs** — 공고
`id`, `org_id`, `posted_by`, `title`, `job_type` (canvas_ugc | single_ugc | review_unboxing), `brief` (`title`·`brief` 는 대표 글: 트리거가 영어 버전, 없으면 한국어 버전으로 채움, 2026-12-15), `title_en` · `brief_en` · `title_ko` · `brief_ko` (언어별 글, 하나 이상), `en_source` · `ko_source` (brand | admin, 그 언어를 쓴 쪽), `en_updated_at` · `ko_updated_at`, `content_lang` (ko | en, 대표 글의 언어), `template_steps jsonb`, `reference_video_urls text[]`, `attachment_paths text[]`, `status` enum(draft | open | closed | filled),
`headcount`, `pay_type` (per_video | fixed), `pay_amount` (최소 단위 정수), `currency`, `pay_usd_equiv` (정렬·금액 필터용 USD cent 환산값, 게시·수정 때 `currency_rates` 로 계산),
`face_requirement` enum(required | not_allowed | any), `languages text[]`, `countries text[]`, `platforms platform[]`, `other_platforms text[]` (기타 플랫폼 직접 입력, ≤3개·각 30자),
`video_length_sec` (최대 길이 1~90), `video_count`, `is_rolling bool` (상시모집), `deadline` (상시모집이면 null, check: `is_rolling or deadline is not null`), `product_shipping bool`,
`usage_rights` enum(organic | ads_30d | ads_90d | unlimited) + `usage_rights_detail jsonb` (nullable), `sample_required bool`, `auto_reject_on_knockout bool`, `published_at`
→ 검색: 제목·브랜드명에 `pg_trgm` GIN 인덱스 + `ILIKE` (한국어 형태소 분석이 없어 tsvector 대신, dev-plan 1-7)
→ 게시(`open`)는 `publish_job` RPC 로만. 미인증 org 는 동시 open 3개 제한, org 행 `for update` 잠금으로 동시 게시 경쟁 방지 (`ORG_POST_LIMIT`)

**job_questions** — 공고별 지원서 질문 (회사가 직접 작성, LinkedIn Easy Apply 방식)
`id`, `job_id`, `sort_order`, `kind` (yes_no | single_choice | multi_choice | number | short_text | long_text | url), `label`, `help_text`, `options jsonb`, `required bool`, `knockout jsonb` (자동 불합격 조건, 브랜드 멤버만 조회), `preset_key`
→ 공고당 최대 10개. 지원자가 생기면 기존 질문은 잠김. `jobs.auto_reject_on_knockout` 로 즉시 불합격 여부 선택

**application_answers** — 질문 답변
`application_id`, `question_id`, `value jsonb`, `passes_knockout bool`, unique(application_id, question_id)

**question_presets** — 질문 템플릿 (예: 캔버스 UGC "전용 계정 운영 가능?", "하루 업로드 가능 개수")

**offers** — 회사가 공고로 먼저 보내는 제안 (MVP 포함)
`id`, `job_id`, `creator_id`, `sent_by`, `message`, `status` (pending | accepted | declined | expired), `conversation_id`, `created_at`, unique(`job_id`, `creator_id`)
→ 제안은 채팅방을 열지 않는다 (ADR-0020). `conversation_id` 는 방이 이미 있을 때만 채운다. 제안에 붙인 `message` 는 제안 카드의 글이다

**applications** — 지원
`id`, `job_id`, `creator_id`, `offer_id` (제안으로 시작했으면), `cover_note`, `status` enum(applied | reviewing | selected | rejected | withdrawn | expired), `meets_requirements bool` (질문 조건 충족 여부), `created_at`, 부분 유니크 인덱스 `(job_id, creator_id) where status not in ('withdrawn','expired')` (취소·만료 후 재지원 허용, 불합격 후 재지원 차단은 `apply_to_job` 에서 확인)

**application_portfolio_items** — 지원서에 첨부한 포트폴리오 (최대 3개)
`application_id`, `portfolio_item_id` (on delete set null), `title_snapshot`, `url_snapshot`, `sort_order` — 크리에이터가 나중에 포트폴리오를 지워도 지원서는 깨지지 않게 지원 시점 값을 복사

**application_samples** — 공고 전용 샘플 (MVP 는 구글 드라이브 링크, ADR-0011)
`id`, `application_id`, `url` (`https://drive.google.com/` 만), `delete_after` (보관 규칙, API 5장). 나중에 직접 업로드를 열면 `video_path`, `duration_sec` 추가

**application_status_history** — 상태 변경 기록 (누가, 언제)

**협업 · 웜업** (2026-12-05, [ADR-0018](../adr/0018-collaboration-warmup-stage.md), [policy/collaboration](../policy/collaboration.md))
- **warmup_templates**: `org_id`, `steps jsonb` (브랜드 기본 웜업 템플릿, 단계 배열), `updated_by`, `updated_at`
- **job_warmup_steps**: `id`, `job_id`, `sort_order`, `title`, `description`, `platform` (null 가능), `require_account_link bool`, `require_photo bool`, `require_note bool` — 공고별 웜업 단계 (최대 10개)
- **collaborations**: `id`, `application_id` (unique), `job_id`, `org_id`, `creator_id`, `kind` enum(long_term | single, 공고 유형으로 정함: canvas_ugc → long_term, 나머지 → single), `stage` enum(agreement | warmup | review | active | ended), `activated_at`, `activated_by` (단건은 조건 동의 시각·null), `ended_at`, `ended_by`, `end_reason` enum(agreement_declined | agreement_expired, 조건 미동의로 끝났을 때만), `created_at` — 선정되면 `change_application_status` 가 `agreement`(조건 확인)로 만든다. 크리에이터가 동의하면 단건은 `active`, 장기는 `warmup` (ADR-0021)
- **collaboration_agreements**: `id`, `collaboration_id`, `base_id` (null 이면 처음 조건서, 아니면 변경안이 기댄 조건서), `version` (동의된 행만 1, 2, …), `proposed_by`, `proposed_side` (brand | creator), `note` (변경 이유 ≤500자), `terms` jsonb (보수·영상 수·길이·플랫폼·사용 권한·배송·추가 조건 ≤2000자), `clauses_version` (표준 조항 초안 날짜), `brand_identity` jsonb (선정 때 스냅샷), `status` (pending | accepted | declined | withdrawn | expired), `expires_at` (처음 7일·변경 3일), `responded_by`, `responded_at`, `created_at` — 응답 대기는 협업마다 하나 (ADR-0021)
- **brand_identities**: `org_id` (PK), `kind` (business | individual), `name`, `representative`·`address`·`registration_number` (사업자만, 000-00-00000), `phone`, `updated_by`, `created_at`, `updated_at` — 선정하려면 있어야 한다. 그 브랜드 멤버만 읽고, 크리에이터는 조건서 스냅샷으로 본다
- **collaboration_steps** (장기만): `id`, `collaboration_id`, `kind` (activity_account | warmup), `sort_order`, `title`, `description`, `platform`, `require_*` (공고 단계에서 복사), `status` (todo | submitted | approved | needs_revision), `account_url`, `photo_paths text[]` (≤3), `note` (≤500자), `submitted_at`, `reviewed_by`, `review_note`, `reviewed_at`

**피드백·후기** (2026-12-05, [policy/feedback-and-reviews](../policy/feedback-and-reviews.md))
- `applications` 에 추가: `rejection_reason_code` enum(not_matching | sample_mismatch | headcount_filled | other), `rejection_reason` (≤300자)
- **reviews**: `id`, `application_id`, `direction` (creator_to_brand | brand_to_creator), `reviewer_id`, `rating` (1~5), `body` (≤500자), `payment_received` (received | not_yet | not_received, creator_to_brand 만, 비공개), `status` (submitted | published | hidden), `submitted_at`, `published_at`, unique(`application_id`, `direction`)
- **application_notes**: `id`, `application_id`, `author_id`, `body` (≤1000자), `created_at` — 팀 내부 메모
- **service_feedback**: `id`, `user_id`, `category` (bug | inconvenience | suggestion | other), `body`, `page_url`, `user_agent`, `screenshot_paths[]`, `status` (new | reviewing | planned | done | closed), `internal_note`, `reply`, `replied_at`, `created_at`
- **application_feedback**: `id`, `application_id`, `author_id`, `body` (≤1000자), `created_at`, `read_at` (크리에이터가 처음 연 시각, null 이면 안 읽음) — 지원자에게 주는 브랜드 의견. 일방 전달이라 채팅 메시지가 아니다 (2026-12-05). 지금 마이그레이션의 `messages.kind = brand_feedback` 값은 enum 에서 지울 수 없어 **안 쓰는 값으로 남긴다**. 새 샘플은 기존 `application_samples` 에 행을 더하고, "의견 뒤에 낸 샘플"은 `created_at` 으로 구분한다 (연결 컬럼 없음)

**conversations / messages / conversation_reads** (브랜드 ↔ 크리에이터 단위, [ADR-0015](../adr/0015-chat-room-per-brand-creator.md))
`conversations`: `id`, `org_id`, `creator_id`, `origin` (처음 열린 이유: application | offer | direct_request), `status` (pending | active | declined | expired), `requested_by`, `expires_at` (pending 일 때 14일 뒤), `blocked_by` (null | creator | brand), `blocked_by_profile_id`, `blocked_at`, `created_at`, `last_message_at`, **unique(`org_id`, `creator_id`)**
→ 참여자 행이 따로 없다. 크리에이터 본인(`creator_id`)과 그 org 의 `active` 멤버 전원이 참여자. 거절·만료된 방도 지원·제안이 생기면 다시 `active`
`messages`: `id`, `conversation_id`, `sender_id`, `kind` (user | system | offer | brand_feedback), `job_id` (null 가능: 어느 공고 이야기인지, 시스템·제안·브랜드 의견은 필수), `application_id` (null 가능), `body`, `lang` (ko | en, 원문 언어, 번역 버튼 표시용), `attachments`, `created_at`
`conversation_reads`: `conversation_id`, `profile_id`, `last_read_at` — 사람마다 읽음 위치 (브랜드 멤버도 각자)

**그 밖의 테이블**
- **saved_jobs**: `creator_id`, `job_id`, `created_at` — 관심 공고
- **reports**: `id`, `reporter_id`, `target_type` (user | job | message | organization | review), `target_id`, `reason`, `detail`, `status`, `resolved_by`, `resolution`, `created_at`
- **audit_logs**: `actor_id`, `action`, `target_type`, `target_id`, `ip`, `created_at` — 관리자 행동·인증 승인·상태 변경·권한 변경·탈퇴 (1년 보관)
- **currency_rates**: `currency`, `usd_per_unit`, `updated_at` — `pay_usd_equiv` 계산용 고정 환율 (관리자가 갱신)
- **translations**: `source_type` (message | job), `source_id`, `source_hash` (원문이 바뀌면 다시 번역), `target_lang`, `text`, `engine` (azure), `created_at`, unique(`source_type`, `source_id`, `target_lang`, `source_hash`) — 서버 번역 결과 캐시. 원문이 지워지면 함께 삭제 (ADR-0017)
- **translation_usage**: `month`, `chars`, `updated_at` — Azure 무료 한도(월 200만 자) 보호용 카운터. 90% 에 닿으면 서버 번역 중단 / `translation_user_daily`: `profile_id`, `day`, `count` — 사용자당 하루 한도
- **push_subscriptions**: [NOTIFICATIONS.md](./NOTIFICATIONS.md) 4장

**notifications** 외 알림·동의 테이블 (`notification_outbox`, `notification_deliveries`, `notification_preferences`, `consent_records`, `legal_documents`) → [NOTIFICATIONS.md](./NOTIFICATIONS.md) 4장

---

## 6. 권한 (RLS) 정책

공통 헬퍼 함수 (SQL, `security definer`, `set search_path = ''`):
- `is_org_member(org_id)` — 현재 사용자가 그 회사의 `status='active'` 멤버(owner/admin/manager)인지. 게시·지원자 관리·채팅 권한은 이것 하나로 판단 (인증 여부 무관, ADR-0009)
- `is_org_admin(org_id)` — `active` owner/admin 이거나, owner 가 없는 org 의 `created_by` 인지
- `is_verified_brand_member()` — 인증된 org 의 `active` 멤버인지 (크리에이터 찾기·프로필 전체 열람)
- `is_creator()` — `creator_profiles` 행이 있는지
- `is_conversation_participant(conv_id)` — 그 방의 `creator_id` 본인이거나 `is_org_member(org_id)` 인지
- `is_admin()` — `admins` 행이 있는지 (+ 관리자 화면은 MFA `aal2`)

**여러 테이블에 걸친 쓰기는 RPC 로만** ([ADR-0013](../adr/0013-multi-table-writes-via-rpc.md)). 아래 표에서 "RPC 전용"인 테이블에는 insert/update 정책을 두지 않는다.

| 테이블 | 읽기 | 쓰기 |
|---|---|---|
| profiles | 누구나 기본 정보 | 본인만 (`account_type`·`status` 는 컬럼 권한으로 막음) |
| admins | 관리자 | service role 만 |
| creator_profiles | `is_public` 이면 누구나 (기본 정보), 아니면 전체를 볼 수 있는 사람만. 정지 계정은 숨김 | 본인만 (생성은 `complete_onboarding`) |
| portfolio_items | 전체를 볼 수 있는 사람 (본인·관리자·인증된 회사·매니저·그 크리에이터가 지원한 공고의 브랜드) + `visibility=public` 항목만. 비공개는 본인·관리자 (policy/crawling) | 본인만 |
| manager_profiles | 누구나 | 본인만 |
| creator_experiences / social_accounts / experience_social_accounts | 크리에이터 프로필 전체를 볼 수 있는 사람 | 본인만 |
| profile_contacts | 아무도 직접 조회 불가 (`reveal_contact()` 관리자 함수로만, 열람 기록 남김) | 본인 |
| contact_reveal_logs · user_warnings | 관리자 | 시스템 함수만 |
| admin_daily_stats | 관리자 | pg_cron |
| 크리에이터 찾기 (`search_creators` 함수) | `is_verified_brand_member()` 인 사람만 실행 | — |
| organizations | 누구나 (이름·로고·인증 배지) | `is_org_admin(org_id)`. `verification_status` 는 관리자 함수로만 |
| org_members | 같은 org 멤버, 본인 행 | 본인이 `requested` 로만 insert / `active` 전환은 `accept_member` RPC (owner·admin) / 탈퇴는 본인 |
| org_invites | 그 org owner·admin, 초대받은 본인 | owner·admin |
| verification_requests | 해당 org 멤버, 관리자 | 생성: org 멤버 / 승인: 관리자만 (service role) |
| jobs | `status='open'` 이면 누구나, draft·closed 는 org 멤버 | org 멤버가 초안 작성·수정. **`open` 전환은 `publish_job` RPC 로만** (미인증 org 동시 3개 제한). 게시 중 공고는 지원이 0건일 때만 `update_open_job` RPC 로 고침 |
| job_questions | 공고를 볼 수 있는 사람. 단 `knockout` 컬럼은 조회 권한이 없고, 브랜드 멤버는 `get_job_questions_for_brand()` 로 읽는다 | org 멤버, 지원자가 생기면 기존 질문 수정·삭제 불가 (선택 질문 추가만) |
| offers | 받은 크리에이터, 보낸 org 멤버 | **RPC 전용** (`send_offer`, `decline_offer`. 수락은 `apply_to_job` 에 제안 id 를 넘겨 지원) |
| applications | 지원한 크리에이터 본인 + 해당 공고 org 멤버 | **RPC 전용** (`apply_to_job`, `withdraw_application`, `change_application_status`) |
| application_samples · application_answers · application_portfolio_items | 지원자 본인 + 해당 공고 org 멤버 **만** (샘플 링크를 남에게 보여주지 않음) | **RPC 전용** (`apply_to_job`, 수정 불가) |
| application_status_history | 지원자 본인 + 해당 공고 org 멤버 | **RPC 전용** (상태 변경 함수가 기록) |
| application_notes | 그 공고 org 의 `active` 멤버**만** (크리에이터 절대 불가) | 그 org 멤버, 삭제는 작성자만 |
| warmup_templates · job_warmup_steps | 그 org 멤버 (job_warmup_steps 는 공고를 볼 수 있는 사람도 읽기) | 그 org 멤버 |
| collaborations · collaboration_steps · collaboration_agreements | 그 크리에이터 본인 + 그 org 의 `active` 멤버 | **RPC 전용** (`submit_warmup_step`·`accept_agreement`·`decline_agreement` 크리에이터, `review_warmup_step`·`activate_collaboration`·`end_collaboration` 브랜드 멤버, `propose_agreement_change`·`respond_agreement_change`·`withdraw_agreement_change` 양쪽) |
| brand_identities | 그 org 의 `active` 멤버 | **RPC 전용** (`save_brand_identity` 그 org 멤버) |
| conversations / messages | 참여자만 (크리에이터 본인 + 그 org 의 `active` 멤버) | **RPC 전용** (`apply_to_job`, `send_offer`, `send_chat_request`, `send_message`, `block_conversation`). 차단된 방이면 거절 |
| conversation_reads | 본인 | 본인 (`mark_conversation_read`) |
| saved_jobs · push_subscriptions | 본인 | 본인 |
| reports | 관리자 | 생성: 로그인 사용자 (하루 10건) |
| audit_logs | 관리자 | 시스템 함수만 |
| currency_rates | 누구나 | 관리자 |
| translations | 직접 조회 불가. `translate_text` 서버 함수가 원문 열람 권한(채팅 참여자 · 공고를 볼 수 있는 사람)을 확인한 뒤 반환 | 서버만 (service role) |
| translation_usage | 관리자 | 서버만 |
| notifications | 본인 | 시스템(트리거/서버) |
| reviews | `published` 만: creator_to_brand 는 누구나, brand_to_creator 는 크리에이터 본인·인증된 회사·매니저·관리자. `payment_received` 컬럼은 관리자만 (뷰로 분리). 공개 전에는 작성자 본인만 | **RPC 전용** (`submit_review`, 기간·방향·1개 확인) / 숨김: 관리자 |
| service_feedback | 작성자 본인(답변 포함, `internal_note` 제외), 관리자 | 생성: 로그인 사용자 / 상태·답변: 관리자 |

상태 변경 규칙(applied→reviewing→selected/rejected, 최종 후보 단계 없음)은 DB 함수 `change_application_status` 에서 허용된 전이만 통과시킨다.

### 구현 메모 (2026-12-05, 2단계 마이그레이션)

`supabase/migrations/` 에 위 설계를 옮기면서 정한 것. 테스트는 `supabase/tests/database/` (`npm run test:db`).

- **기본 권한**: 새 테이블·함수는 아무 권한 없이 시작하고 테이블마다 필요한 것만 grant 한다 (Supabase 기본값은 anon·authenticated 에 전부 허용). anon 은 어떤 테이블에도 쓰기 권한이 없고 RPC 를 실행할 수 없다.
- **컬럼 권한으로 막는 것**: `profiles.account_type·status·onboarded_at`, `organizations.verification_*`, `org_members.role·status`, `jobs.status·published_at·hidden_at` (수정 불가), `job_questions.knockout`, `reviews.payment_received`, `service_feedback.internal_note` (조회 불가). 조회를 막은 컬럼은 관리자 화면에서 서버의 service role 로 읽는다.
- **헬퍼 위치**: RLS 헬퍼(`is_org_member` 등)는 API 로 노출되지 않는 `private` 스키마, 화면에서 부르는 RPC 는 `public`.
- **RPC 오류**: `message` 에 ErrorCode(`NOT_FOUND`, `ORG_POST_LIMIT` …)를 담아 raise 한다. 서비스 코드는 이 값을 그대로 `ActionResult.error` 로 쓴다.
- **채팅 요청 대기(pending)**: 수락 전에는 크리에이터도 메시지를 보낼 수 없다 (수락하면 대화 시작).
- **이름·컬럼 보완**: `currency_rates.usd_cents_per_minor_unit` (최소 단위 1 = USD 센트 몇), `messages.meta` (시스템·제안 카드 내용), `conversations.requested_at` (채팅 요청 하루 한도), `jobs.closed_at·hidden_at`, `collaborations.photos_delete_after`, `reviews.collaboration_id·org_id·creator_id·hidden_at`, `organizations.verified_domain`, `profiles.suspended_until`, 프로필 열람 기록 `creator_profile_views`.
- **해당 단계에서 만들 것**: `search_creators` (크리에이터 찾기), 인증 승인·도메인 자동 승인·`reveal_contact` (9단계), 예약 작업 함수와 pg_cron 등록·`admin_daily_stats` (10단계), 번역 서버 함수 (5단계).

---

## 7. 영상 · 파일 처리 (Supabase Storage)

**MVP 는 영상을 업로드받지 않는다** (2026-12-05, [ADR-0011](../adr/0011-mvp-video-links.md)). 포트폴리오는 SNS·구글 드라이브 링크, 샘플은 구글 드라이브 링크, 채팅에서 영상은 드라이브 링크로 주고받는다. 링크 영상은 각 플랫폼 플레이어(iframe)로 재생하고, 서버는 링크를 가져오지 않는다.

저장소 교체 대비: 파일 업로드·주소 발급 코드는 `src/shared/api/storage` 한 곳에 S3 방식 인터페이스로 모은다. 나중에 영상 직접 업로드를 열 때 Supabase Storage · Cloudflare R2(전송료 0) · AWS S3 중에서 설정과 파일 복사만으로 고를 수 있게 한다.

버킷 구성 (MVP)
| 버킷 | 공개 여부 | 내용 |
|---|---|---|
| `avatars` | public | 프로필·회사 로고·커버 이미지 |
| `verification` | private | 사업자등록증 등 증빙 — 관리자만 |
| `chat-attachments` | private | 채팅 첨부 (이미지·PDF) — 대화 참여자만 |
| `feedback-attachments` | private | 서비스 의견 스크린샷 — 관리자만 읽기, 작성자는 쓰기만 |
| `job-attachments` | private | 공고 첨부 (이미지·PDF, 최대 5개·10MB) — 올리기는 그 브랜드 멤버, 읽기는 그 브랜드 멤버와 숨기지 않은 게시·마감 공고를 보는 로그인한 사람 (서명 URL 10분). 경로 `{org_id}/{uuid}.ext`, 어떤 공고에도 안 달린 채 24시간 지나면 정리 (2026-12-22) |
| `warmup-proofs` | private | 웜업 인증 사진 — 그 크리에이터와 그 브랜드 멤버만. 경로 `warmup-proofs/{collaboration_id}/{uuid}`. 협업 종료 90일 뒤 삭제 |
| (나중) `portfolio` | private (공개 항목은 서명 URL) | 포트폴리오 영상 직접 업로드 |
| (나중) `application-samples` | private | 공고 전용 샘플 영상 직접 업로드 — 해당 브랜드만 |

샘플 보관: 지원 단위로 우리 쪽 링크 기록을 삭제 (불합격·취소·만료 30일 뒤, 공고 종료 시 미선정 30일·선정 90일 뒤). 드라이브 파일은 우리가 지울 수 없으므로 크리에이터에게 알린다. 상세는 API 5장.

업로드 흐름 (이미지·증빙·채팅 첨부)
1. 브라우저에서 Supabase Storage 로 **직접 업로드** (서버를 거치지 않음)
2. 업로드 완료 → DB 에 메타데이터 저장
3. 비공개 파일은 볼 때 짧은 만료의 **서명 URL** 발급

영상 제한 (2026-12-04 확정, 직접 업로드를 다시 열 때 적용): 형식 mp4/mov, 세로 9:16, **영상 길이 최대 1분 30초(90초)**, 용량 최대 200MB. Supabase Free 는 파일 1개 50MB 상한이라 이때는 Pro 이상 필요.
나중: 썸네일 자동 추출·압축·스트리밍이 필요해지면 Mux / Cloudflare Stream 같은 영상 서비스로 교체 (워터마크도 여기서).

---

## 8. 채팅 (Realtime)

- 채팅방은 **브랜드(org) ↔ 크리에이터 단위로 하나** ([ADR-0015](../adr/0015-chat-room-per-brand-creator.md)). 같은 브랜드의 여러 공고 이야기가 한 방에 이어지고, 시스템·제안·브랜드 의견 메시지에 `job_id` 를 붙인다.
- 대화방은 회사가 직접 건 채팅일 때만 서버(DB 함수)에서 열린다 → 그 외 연락 불가를 DB 로 강제 (ADR-0020). 지원·제안은 방을 열지 않고, 이미 열린 방이 있을 때만 지원·제안 카드를 넣는다. 이미 방이 있으면 이어서 쓴다.
  1. 회사가 공고에서 **선정한 크리에이터**에게 14 크리에이터 관리에서 첫 메시지를 보낼 때 → 수락 없이 `active` (미인증 브랜드도, `start_chat_with_selected`)
  2. 인증된 회사·매니저가 **프로필에서 채팅 걸기** (방이 없거나 거절·만료일 때만) → `pending`, 회사의 첫 메시지 1개만 보임. 크리에이터가 수락해야 `active`, 거절하면 `declined`, **14일** 무응답이면 `expired` (수락 필요·14일 만료 2026-12-05 확정)
- `pending` 상태에서는 회사가 추가 메시지를 보낼 수 없다 (`send_message` 에서 확인).
- 차단은 방 단위(`blocked_by`). 차단된 방에는 메시지·제안·채팅 요청을 보낼 수 없다.
- 채팅 메시지의 연락처(전화번호·메신저 아이디 등)는 **자동으로 가리지 않는다** (2026-12-04 수현 결정). 프로필·지원서에는 연락처 필드 자체를 두지 않는다.
- 클라이언트는 `messages` 테이블의 자기 대화방 INSERT 를 Realtime 으로 구독. RLS 가 적용되므로 남의 대화는 안 옴.
- 읽음 표시·안 읽은 수는 `conversation_reads.last_read_at` 으로 사람마다 따로.
- 새 메시지 웹 푸시 대상: 크리에이터, 브랜드 쪽은 관련 공고의 담당자(`jobs.posted_by`)와 그 방에 메시지를 보낸 적 있는 멤버 (policy/chat).

---

## 9. 인증 · 역할

- Supabase Auth: 이메일(매직링크/비밀번호) + **카카오 로그인** (2026-12-04 확정). Google 은 보류 (해외 사용자 늘면 추가)
  - 카카오: Supabase 기본 제공 Kakao provider 사용. 카카오 디벨로퍼스 앱 등록, 동의 항목에 `account_email` 필요 (이메일을 필수 동의로 받으려면 비즈 앱 전환 필요할 수 있음). 이메일을 못 받으면 가입 후 이메일 입력·인증 단계 추가
- **가입 순서 (2026-12-05 수현 확정)**: ① 계정 생성 (이메일+비밀번호 10자 이상, 또는 카카오) → ② `/onboarding` 역할 선택 → ③ 정보 입력·동의 (크리에이터·회사·매니저 모두 역할별 정보 입력 있음) → ④ 회사는 **인증 단계** (건너뛸 수 있음, 미인증이면 동시 게시 3개 제한) / 매니저는 대행 브랜드 등록 후 인증은 선택 안내
  - 이메일은 로그인한 계정의 이메일이 자동으로 들어감 (카카오가 이메일을 안 준 경우에만 온보딩에서 이메일 입력·인증)
  - Auth 가입 시 트리거가 `profiles` 를 `account_type = null`, `onboarded_at = null` 로 만든다
  - `middleware.ts`: 로그인했지만 `onboarded_at` 이 없으면 `/onboarding` 외 모든 로그인 화면에서 `/onboarding` 으로 보냄. 공개 화면은 볼 수 있음
  - RLS: 지원·공고 작성·채팅 등 쓰기 정책에 `is_onboarded()` 조건 추가
- 온보딩 완료 시 `profiles.account_type` 저장, **MVP 는 한 계정 한 역할이고 변경 불가** (2026-12-05). 다만 권한은 `account_type` 이 아니라 `creator_profiles` / `manager_profiles` / `org_members(active)` 행이 있는지로 판단한다 → 나중에 "한 계정 여러 역할 + 역할 전환"을 열 때(나중에 확장) 화면과 `addRole` 만 추가하면 된다
  - 크리에이터 → creator_profiles 생성
  - 회사 → organizations 생성 + 본인을 owner 로 org_members 등록
  - 매니저/대행사 → 기존 브랜드 초대 수락·연결 요청 또는 브랜드를 대신 등록 (인증은 선택, ADR-0009)
- 역할 체크는 두 겹: 화면/Server Action 에서 1차 (UX), RLS 에서 최종.
- 관리자 = `admins` 테이블에 있는 계정 (운영자 계정 몇 개만). `account_type` 으로 판단하지 않는다.

---

## 10. 회사 인증 흐름

```
회사 가입 → 온보딩 정보 입력 → 인증 단계 (건너뛰기 가능)
   │
   ├─ 건너뜀 → [unverified] 바로 공고 게시 가능, "미인증 브랜드" 표시, 동시 게시 3개 제한
   │
   └─ 인증 신청 (방법 택1, 언제든 다시 가능)
        ├─ 회사 도메인 이메일 : 코드 확인 → 조건 통과 시 자동 승인 (관리자 사후 확인)
        ├─ 사업자등록증 업로드 : 관리자 검토
        ├─ 브랜드 초대 : 이미 인증된 org 의 owner 가 초대 → 수락하면 배지 상속
        └─ 기타 증빙 : 관리자 검토
             ▼
        [pending] → 관리자 승인/반려 (사유, 메일 알림)
             ▼
        [verified] → 인증 배지, 게시 제한 해제, "인증된 브랜드만" 필터에 노출

매니저: 온보딩 → 대행 브랜드 등록(연결 요청·초대 수락) → 인증은 선택 안내
```

MVP 부터 도메인 이메일은 **자동 승인 + 관리자 사후 확인** (2026-12-05 확정). 조건: 코드 확인, 웹사이트와 같은 도메인, 무료 메일 아님, 같은 도메인·같은 이름의 인증 org 없음. 하나라도 걸리면 `pending` 으로 관리자 검토. 웹사이트 주소는 신청자가 입력하므로 배지에 확인된 도메인을 함께 표시한다. 관리자가 취소하면 `unverified` 로 돌아가고 미인증 게시 제한이 다시 걸린다.

**owner 없는 org** (2026-12-05): 매니저가 브랜드를 먼저 등록하면 owner 없이 생긴다. `organizations.created_by` 를 기록하고, owner 가 없는 동안은 만든 매니저가 브랜드 페이지를 편집한다. 실제 회사가 넘겨받는 소유권 신청 흐름은 MVP 이후 ([policy/brand-verification](../policy/brand-verification.md#브랜드-넘겨받기)).

---

## 11. 나중을 위한 확장 포인트

| 기능 | 지금 해 둘 것 | 나중에 추가 |
|---|---|---|
| 에스크로 결제 | 금액·통화를 공고/지원에 정확히 저장 (정수, 최소단위) | `offers`, `contracts`, `payments`, `payouts` 테이블 + Stripe Connect 또는 국내 PG 웹훅 (`/api/webhooks`) |
| 계약서 | 공고에 `usage_rights` 구조화 저장 | 계약 템플릿 + 전자서명 |
| 협업 관리 | 지원 상태에 `selected` 까지 | `deliverables` (초안 제출 → 수정요청 → 승인), 상품 배송 추적 |
| 리뷰·평판 | **MVP 에 포함** (2026-12-05): 선정 협업 양방향 후기, 동시 공개 | 후기 답글, 항목별 평가, 평판 점수 |
| 수익 모델 (영상당 $20, 크리에이터 12 / 플랫폼 8) | 통화·금액 컬럼 | `platform_fee` 계산을 payments 에 기록 |
| 다국어 | **MVP 에 포함** (2026-12-05): 한국어·영어, next-intl, `/en` 주소, 채팅·공고 본문 번역 보기 (ADR-0016·0017) | 다른 언어 추가, 프로필 소개·후기 번역 |
| 검색 고도화 | `pg_trgm` + `ILIKE` (제목·브랜드명 GIN 인덱스) | 검색량이 늘거나 한국어 형태소 검색이 필요하면 Meilisearch/Algolia |
| 모바일 앱 | entities·features 의 api 세그먼트에 로직 분리 | 그때 별도 API 서버 검토 (3장) |

---

## 12. 환경 · 배포

- 환경 (2026-12-05 확정): 브랜치마다 환경이 하나씩

  | 브랜치 | 환경 | Supabase | Vercel |
  |---|---|---|---|
  | (내 컴퓨터) | 로컬 | Docker 로컬 DB (Supabase CLI, Postgres 17). 마이그레이션 작성·권한 테스트 | `npm run dev` |
  | `dev` | 개발 | 클라우드 `collapia-dev` (서울) | Preview 배포, `dev` 브랜치 전용 환경변수 |
  | `main` | 운영 | 클라우드 `collapia-prod` (서울) | Production 배포 |

  - 무료 요금제는 활성 프로젝트 2개까지라 개발·운영 두 개만 둔다. 개발용은 1주일 미사용 시 일시정지될 수 있다
  - 환경변수(`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`)는 Vercel 에서 Production(=main) 과 Preview·`dev` 브랜치에 각각 그 환경의 값을 넣는다
- 로컬 포트: API `127.0.0.1:55321`, DB `55322`, Studio `55323`, 메일함 `55324` (다른 로컬 Supabase 프로젝트의 기본 포트 5432x 와 겹치지 않게, 2026-12-05). 시드 계정은 `supabase/seed.sql` 위쪽 주석
- DB 변경 흐름: 로컬 DB 에서 마이그레이션 작성·pgTAP 테스트 → `dev` 로 PR (CI 가 빈 DB 에 마이그레이션 적용 + pgTAP + 타입 일치 확인) → 머지 후 `collapia-dev` 에 적용 → `dev` → `main` PR → `collapia-prod` 에 적용. 클라우드 적용은 지금은 수동 `supabase db push` (자동화는 운영 배포 전에 다시 검토)
- 서버 위치: **서울** — Supabase `ap-northeast-2`, Vercel 함수 `icn1` (`vercel.json`). 사용자는 한국인이 대부분이고 회사는 외국 기업이 많아, 글로벌 확장 때 리전을 다시 검토한다 (2026-12-05)
- 배포: Next.js → Vercel, DB 변경은 `supabase/migrations` SQL 로만 (대시보드에서 직접 수정 금지)
- 비밀값: `.env.local` (git 제외). `SUPABASE_SECRET_KEY` 는 절대 클라이언트 번들에 넣지 않음.

---

## 13. 결정이 필요한 것

1. ~~별도 Node 백엔드~~ → **Next.js 단독으로 확정** (ADR-0002, 2026-12-04)
2. ~~영상 용량·길이 상한~~ → **길이 최대 1분 30초, 용량 200MB로 확정** (2026-12-04)
3. ~~채팅에서 선정 이후 연락처 공개~~ → **채팅 연락처는 처음부터 가리지 않음** (2026-12-04). 수수료를 받기 시작하면 직거래 방지 방법을 다시 정함 (2026-12-05, [policy/chat](../policy/chat.md#연락처))
4. ~~초기 로그인 방식~~ → **이메일 + 카카오로 확정, Google 보류** (2026-12-04)
5. ~~프로필에서 회사가 건 채팅을 크리에이터가 수락해야 열리게 할지~~ → **수락 필요, 14일 무응답 시 만료로 확정** (2026-12-05, [policy/chat](../policy/chat.md#채팅-요청))
6. ~~한 계정 여러 역할·역할 전환~~ → **MVP 제외, 나중에 확장** (2026-12-05). 권한은 역할 행 존재로 판단해 두어 나중에 열기 쉬움

위 확정 후 → 스캐폴딩 순서: 프로젝트 생성 → Supabase 연결·Auth → 스키마/RLS 마이그레이션 → 공고 목록/상세 → 지원 → 지원자 관리 → 채팅 → 인증·관리자.
