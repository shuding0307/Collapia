# COLLAPIA 코드 컨벤션

> 작성일 2026-12-03 · 상태: 초안 (검토 후 확정)
> 구조 설명은 [architecture/ARCHITECTURE.md](./architecture/ARCHITECTURE.md), 보안 규칙은 [architecture/SECURITY.md](./architecture/SECURITY.md), 결정 이유는 [adr/](./adr/README.md)

이 문서의 규칙은 가능한 한 ESLint · Prettier · TypeScript 설정으로 **자동 검사**한다. 사람이 기억해야 하는 규칙은 최소로.

---

## 1. 언어 · 기본 설정

- **TypeScript only.** `.js`/`.jsx` 파일 만들지 않음.
- `tsconfig`: `"strict": true`, `"noUncheckedIndexedAccess": true`, `"noImplicitOverride": true`
- `any` 금지 (`@typescript-eslint/no-explicit-any: error`). 모르는 값은 `unknown` 으로 받고 zod 로 검증.
- 타입 단언 `as` 는 최소화. 외부 입력(폼, URL, API 응답)은 **zod 스키마로 파싱**해서 타입을 얻는다.
- DB 타입은 `supabase gen types` 로 만든 `src/shared/types/database.ts` 를 기준으로 쓰고 손으로 고치지 않는다.
- 포맷: Prettier (세미콜론 O, 작은따옴표, 들여쓰기 2칸, 한 줄 100자).

---

## 2. 컴포넌트 규칙

### 2-1. Props 는 `interface Props` 로 정의

```tsx
interface Props {
  job: Job;
  isApplied: boolean;
  onApplyClick?: () => void;
}

export function JobCard({ job, isApplied, onApplyClick }: Props) {
  // ...
}
```

- 컴포넌트 파일 하나당 그 컴포넌트의 props 이름은 항상 **`Props`** (파일 밖으로 내보낼 필요가 있으면 `export interface JobCardProps` 로 별칭 export).
- `type Props = {}` 대신 `interface` 사용. 유니온 등 interface 로 안 되는 경우만 `type`.
- `React.FC` 쓰지 않음. 함수 선언 + 구조분해.
- children 을 받으면 `children: React.ReactNode` 를 명시.
- boolean prop 은 `is/has/can/should` 접두사: `isOpen`, `hasError`.
- 이벤트 prop 은 `on` + 동사: `onSubmit`, `onStatusChange`. 내부 핸들러는 `handle` + 동사: `handleSubmit`.

### 2-2. 최소 기능 단위로 분리

- **한 컴포넌트 = 한 가지 일.** "그리고"가 들어가게 설명된다면 쪼갠다. (예: "지원자 목록을 보여주고 상태를 바꾼다" → `ApplicantList` + `ApplicationStatusSelect`)
- 기준 (넘으면 분리 검토): JSX 80줄, props 7개, `useState` 3개 이상.
- 데이터 가져오기 / 상태 변경 로직은 UI 와 분리:
  - 조회 → `entities/*/api/*.query.ts`
  - 변경 → `features/*/api/*.action.ts` (Server Action)
  - 클라이언트 상태·훅 → `model/use*.ts`
- 표시만 하는 컴포넌트(`entities/*/ui`)는 props 만 받아 그리고, 직접 fetch 하지 않는다.
- 기본은 **Server Component**. `'use client'` 는 클릭·입력·실시간 구독이 필요한 말단 컴포넌트에만 붙인다. (렌더링 전략: ARCHITECTURE 4-1장)

---

## 3. 폴더 구조 (FSD)

레이어 (위에서 아래로만 import):

```
app → pages → widgets → features → entities → shared
```

| 레이어 | 넣는 것 | 넣지 않는 것 |
|---|---|---|
| `src/app` | Provider, 전역 스타일 | 화면, 도메인 로직 |
| `src/pages` | 화면 단위 조립 (위젯 배치, 데이터 로딩) | 재사용 컴포넌트 |
| `src/widgets` | 여러 feature/entity 를 묶은 블록 | 단일 버튼 수준 UI |
| `src/features` | 사용자 행동 1개 (지원하기, 상태 변경, 메시지 보내기) | 단순 표시 |
| `src/entities` | 도메인 모델, 표시 컴포넌트, 조회 쿼리 | 쓰기 동작 |
| `src/shared` | 도메인 모르는 공용 UI·유틸·설정·Supabase 클라이언트 | "job", "creator" 같은 도메인 단어 |

슬라이스 내부 segment: `ui/` · `model/` · `api/` · `lib/` · `config/` + `index.ts`

루트 `app/`(Next.js 라우팅)의 `page.tsx` 는 **`src/pages` 를 import 해서 내보내고 `metadata`/`revalidate` 설정만** 한다. 로직을 넣지 않는다.

### 컴포넌트 배치 기준

어느 레이어에 둘지 헷갈리면 위에서부터 차례로 판단한다.

1. 도메인("job", "creator" 등)을 전혀 모른다 → `shared/ui`
2. 데이터를 표시만 한다 → `entities/*/ui`
3. 사용자 행동(쓰기)이 들어 있다 → `features/*/ui`
4. 위 둘 이상을 묶는다 → `widgets/*/ui`

위젯도 내부는 컴포넌트로 만들어진다. 위젯은 컴포넌트의 한 종류이며, 여러 feature/entity 를 조립한 큰 블록이다. (예: `applicant-table` = `application` entity 행 + `change-application-status` feature 버튼)

### 레이아웃

- 루트 `app/layout.tsx`: Next.js 라우팅 전용. `src/app` 의 Provider 연결만 하고 로직을 넣지 않는다.
- `src/app`: Provider, 전역 스타일 등 앱 전체 초기화.
- 도메인을 모르는 순수 프레임(사이드바 틀, 페이지 컨테이너 등) → `shared/ui`
- viewer·feature 를 쓰는 레이아웃 요소(`header` 등) → `widgets`

---

## 4. Import 규칙

1. **단방향**: 아래 레이어만 import. (`features` 가 `widgets` 를 import ❌)
2. **같은 레이어의 다른 슬라이스 import 금지.** (`features/apply-to-job` → `features/send-message` ❌) 필요하면 위 레이어(widget/page)에서 조립.
   - 예외: `entities` 간 타입 참조는 `@x` 표기로만 (`entities/job/@x/organization.ts`).
3. **Public API 로만**: 슬라이스 밖에서는 `index.ts` 를 통해 import.
   ```ts
   import { JobCard } from '@/entities/job';                 // ✅
   import { JobCard } from '@/entities/job/ui/JobCard';      // ❌
   ```
4. **절대경로 alias** `@/` = `src/`. 슬라이스 안에서는 상대경로(`./`, `../`) 사용.
5. import 순서 (eslint `import/order` 자동 정렬):
   1. react, next
   2. 외부 패키지
   3. `@/` 내부 (레이어 순서: app → pages → widgets → features → entities → shared)
   4. 상대경로
   5. 스타일
   그룹 사이 빈 줄 1개.
6. 타입만 가져올 때 `import type { ... }`.
7. `shared/api/supabase/admin.ts` (service role) 는 **`'server-only'`** 를 import 하고, `features/*/api/*.action.ts` 의 관리자 기능에서만 사용.

자동 검사: `eslint-plugin-boundaries` (또는 Steiger) 로 1~3번 위반 시 에러.

---

## 5. 네이밍

| 대상 | 규칙 | 예시 |
|---|---|---|
| 폴더 (레이어 슬라이스) | kebab-case | `apply-to-job`, `job-filter-panel` |
| 컴포넌트 파일 | PascalCase.tsx | `JobCard.tsx` |
| 훅 | `use` + camelCase | `useJobFilters.ts` |
| Server Action 파일 | camelCase + `.action.ts` | `applyToJob.action.ts` |
| 조회 함수 파일 | camelCase + `.query.ts` | `getJobById.query.ts` |
| zod 스키마 | camelCase + `Schema` | `applyFormSchema` |
| 유틸 함수 | camelCase 동사 시작 | `formatPay`, `maskContactInfo` |
| 타입 / interface | PascalCase, `I` 접두사 X | `Job`, `ApplicationStatus` |
| 상수 | UPPER_SNAKE_CASE | `MAX_SAMPLE_VIDEO_MB` |
| enum 값 | 문자열 유니온 (TS `enum` 지양) | `type JobStatus = 'draft' \| 'open'` |
| 라우트 (URL) | kebab-case, 복수형 | `/jobs/[id]`, `/studio/jobs/[id]/applicants` |
| DB 테이블 / 컬럼 | snake_case, 테이블 복수형 | `applications.creator_id` |
| 환경변수 | UPPER_SNAKE, 클라이언트용만 `NEXT_PUBLIC_` | `SUPABASE_SECRET_KEY` |

DB snake_case ↔ 코드 camelCase 변환은 `entities/*/api` 에서 한 번만 한다 (`mapJobRow`).

---

## 6. 데이터 · 에러 처리

- Server Action 반환 형태 통일 (에러 코드 목록은 [API 1-2장](./architecture/API.md)):
  ```ts
  type ActionResult<T> =
    | { ok: true; data: T }
    | { ok: false; error: ErrorCode; message: string; fieldErrors?: Record<string, string> };
  ```
- **Server Action 은 얇게**: 검증 → 로그인 확인 → `*.service.ts` 호출 → revalidate 만 한다. 비즈니스 로직은 `features/*/api/*.service.ts` / `entities/*/api/*.service.ts` 의 순수 함수에 두고, 이 함수는 `next/*` 를 import 하지 않는다 (나중에 REST API·모바일·별도 서버에서 재사용하기 위해).
- Server Action 첫 줄에서 zod 검증 → 로그인/역할 확인 → DB 작업. 권한은 RLS 가 최종 책임이지만 UX 를 위해 1차 확인.
- 사용자에게 보이는 모든 문구(버튼·안내·에러)는 코드에 직접 쓰지 않고 next-intl 메시지 파일(`messages/ko.json`, `messages/en.json`)에 두 언어로 둔다. 키는 화면·기능 단위(`jobDetail.applyButton`, `errors.JOB_CLOSED`). 에러 코드 → 문구 연결도 여기서 한다 (ADR-0016).
- 날짜·금액·숫자는 `Intl`(next-intl 포매터)로 언어에 맞춰 표시한다. 문자열을 이어 붙여 문장을 만들지 않는다 (어순이 언어마다 다름).
- `console.log` 커밋 금지 (eslint `no-console: warn`, `error`/`warn` 만 허용).

---

## 7. 스타일

- Tailwind CSS. 공용 컴포넌트는 `shared/ui` (shadcn/ui 기반).
- 폰트: **Pretendard** (가변 폰트). `src/app/styles` 에서 `pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css` 를 import (패키지 버전에 맞게 경로 확인), Tailwind `fontFamily.sans` 를 `['Pretendard Variable', 'Pretendard', '-apple-system', 'BlinkMacSystemFont', 'system-ui', 'sans-serif']` 로 지정. 컴포넌트에서 `font-family` 를 따로 쓰지 않는다.
- 클래스 합치기는 `cn()` 유틸.
- 색·간격은 Tailwind 테마 토큰만 사용, 임의 값(`w-[37px]`) 지양.

---

## 8. Git

### 8-1. 브랜치 전략 (`main` / `dev` / 작업 브랜치)

| 브랜치 | 역할 |
|---|---|
| `main` | **운영(production) 배포용.** 항상 배포 가능한 상태. Supabase `collapia-prod`, Vercel Production 과 연결. 직접 push 하지 않는다. |
| `dev` | **개발 환경 통합 브랜치.** 작업이 끝날 때마다 여기로 모아서 확인한다. Supabase `collapia-dev`, Vercel Preview(`dev` 브랜치)와 연결. 직접 push 하지 않는다. |
| 작업 브랜치 | 기능·수정 하나마다 `dev` 에서 따서 만든다 (이름은 8-2). |

흐름:

1. **`dev` 를 최신으로 받고** 작업 브랜치를 딴다. 기능마다 브랜치 하나, type prefix 를 붙인다.
   ```bash
   # 이전 작업의 PR 이 머지됐는지 먼저 확인
   git switch dev
   git pull --ff-only origin dev
   git switch -c feat/<scope>-<설명>
   ```
   - 다음 작업이 머지 안 된 PR 의 변경에 의존하면 먼저 머지한다. 머지 전에 꼭 이어서 해야 하면 이전 작업 브랜치 위에 쌓고, PR 본문에 의존하는 PR 번호를 적는다 (앞 PR 이 머지되면 뒤 PR 에는 자기 커밋만 남는다).
2. 작업은 **원자적 커밋**(8-4)으로 쌓고, 커밋하면 작업 브랜치를 원격에 **push** 한다.
3. 작업이 끝나면 **`dev` 로 PR** → CI 통과 → merge → 작업 브랜치 삭제 (원격과 로컬 모두, 로컬은 `git branch -d`).
4. `dev` 에서 충분히 확인되면 **`dev` → `main` PR** 로 배포한다.
5. `main` 의 긴급 수정만 예외: `main` 에서 `hotfix/…` 를 따서 `main` 으로 PR, 배포 후 같은 수정을 `dev` 에도 합친다.

- `main` · `dev` 는 GitHub 브랜치 보호 규칙으로 직접 push 를 막고 **PR 로만** 합친다.
- 작업 브랜치는 가능한 한 짧게(며칠 이내) 유지한다. 길어지면 기능을 쪼갠다.

### 8-2. 브랜치 이름

`<type>/<scope>-<짧은-설명>` — 영문 소문자 · 숫자 · 하이픈(kebab-case).

| type | 용도 | 예 |
|---|---|---|
| `feat` | 새 기능 | `feat/apply-to-job-sample-upload` |
| `fix` | 버그 수정 | `fix/job-list-filter-reset` |
| `docs` | 문서만 변경 | `docs/initial-planning` |
| `refactor` | 동작 변화 없는 구조 개선 | `refactor/shared-ui-button` |
| `chore` | 설정 · 의존성 · 빌드 | `chore/eslint-fsd-rules` |
| `db` | 마이그레이션 · RLS | `db/applications-rls` |
| `hotfix` | `main` 긴급 수정 (`main` 에서 따서 `main` 으로 PR) | `hotfix/login-redirect-loop` |

- 이슈 번호가 있으면 뒤에 붙인다: `feat/apply-to-job-sample-upload-12`
- 한 브랜치 = 한 목적. 서로 다른 일을 한 브랜치에 섞지 않는다.

### 8-3. 커밋 메시지 (Conventional Commits)

```
<type>(<scope>): <한국어 요약>

<본문: 왜 바꿨는지, 선택적>
```

- **type**: `feat` `fix` `docs` `refactor` `style` `test` `chore` `perf` `db` `ci`
  - `style` 은 포맷만 바뀐 경우(로직 변화 없음). 화면 스타일 변경은 `feat` 또는 `fix`.
- **scope**: 바뀐 곳 하나. 프론트는 FSD 슬라이스 이름(`apply-to-job`, `job-list`, `shared-ui`), 그 외는 `adr` `architecture` `wireframe` `rls` `deps` 등. 여러 곳이면 생략 가능.
- **요약**: 한국어, 명사형 종결("추가", "수정", "제거"), 마침표 없음, 한 줄 50자 안팎. "무엇"이 아니라 결과가 드러나게.
- **본문**: 이유가 자명하지 않을 때만. 한 줄 72자 단위로 줄바꿈.
- **Breaking change**: type 뒤에 `!` — `feat(api)!: 지원 상태 값 변경`, 본문에 `BREAKING CHANGE:` 로 영향 설명.
- 이슈 연결은 본문 마지막 줄에 `Refs #12` 또는 `Closes #12`.

예:
```
feat(apply-to-job): 샘플 영상 업로드 추가
fix(job-list): 필터 초기화 시 페이지 번호가 남는 문제 수정
db(rls): applications 조회를 지원자·공고 작성자로 제한
docs(adr): 0009 파일 업로드 저장소 결정
chore(deps): next 15.x 로 업데이트
```

### 8-4. 커밋 단위 (원자적 커밋)

- **커밋 하나 = 되돌려도 앞뒤가 멀쩡한 변경 하나.** 빌드·린트·타입 검사가 각 커밋에서 통과해야 한다.
- 기능 + 포맷 정리 + 리팩터링을 한 커밋에 섞지 않는다. 따로 나눈다.
- `console.log`, 주석 처리된 코드, 비밀 값(`.env`)은 커밋하지 않는다.
- 커밋 전 `git diff --staged` 로 무엇이 들어가는지 확인한다.
- 이미 공유한(push 한) 커밋은 `rebase`/`amend` 로 고치지 않는다. 새 커밋으로 고친다. PR 브랜치 정리는 merge 전 본인 브랜치에 한해 허용.

### 8-5. PR · 머지

- PR 제목은 커밋 형식과 같게 쓴다 (`feat(apply-to-job): 샘플 영상 업로드 추가`). 대상은 작업 브랜치 → `dev`, 배포할 때만 `dev` → `main`.
- **merge 방식은 일반 merge(merge commit)** 로 한다. Squash 를 쓰면 원자적 커밋이 한 덩어리로 합쳐져 이력이 사라지고, `dev` 와 `main` 의 이력도 어긋난다.
- PR 본문: 무엇을 · 왜 · 확인 방법(화면이면 스크린샷). 크기는 한눈에 확인할 수 있는 수준(변경 400줄 안팎)으로.
- 머지 조건: CI(lint · typecheck · test) 통과. 리뷰 승인은 필수가 아니다(1인 개발). 팀원이 늘면 이 항목을 다시 정한다.
- **머지된 브랜치는 바로 지운다.** 원격은 `git push origin --delete <브랜치>` (GitHub 의 "머지 후 브랜치 자동 삭제" 설정을 켜도 된다), 로컬은 `git branch -d <브랜치>`. worktree 를 쓰고 있으면 먼저 `git worktree remove`. 머지 안 된 브랜치와 열린 PR 의 브랜치는 지우지 않는다. 쌓은 PR(앞 PR 위에 쌓은 뒤 PR)은 앞 PR 이 머지돼 `dev` 를 합친 뒤 차례로 머지하고 그때마다 지운다. 작업 시작 때 `git fetch --prune` 으로 원격에서 사라진 브랜치 참조도 정리한다.

### 8-6. DB 변경

- 반드시 `supabase/migrations/*.sql` 로 (대시보드 직접 수정 금지).
- 마이그레이션 파일은 한 번 `dev` 에 들어가면 수정하지 않고, 바꿀 일이 있으면 새 마이그레이션을 추가한다.
- 스키마 변경과 그에 맞춘 `database.ts` 타입 재생성(`npm run db:types`)은 같은 PR 에 담는다. CI 가 다르면 실패시킨다.
- 새 테이블은 `enable row level security` + 필요한 grant 만 (기본 권한 없음). 정책은 select·insert·update·delete 를 따로 쓴다.
- RPC 는 `security definer` + `set search_path = ''`, 첫 줄에서 `private.require_active_user()` 로 사용자를 확인하고, 오류는 `private.raise_app_error('ERROR_CODE')` 로 낸다. 실행 권한은 `authenticated` 에만 grant.
- 권한 규칙을 추가·변경하면 `supabase/tests/database/` 에 pgTAP 테스트를 같이 넣는다 (`npm run test:db`).

---

### 8-7. 충돌 줄이기

충돌은 두 브랜치가 **같은 줄 근처에 줄을 더할 때** 생긴다. 지금까지 겪은 곳은 `docs/worklog.md`(매 PR 이 같은 날짜 항목에 줄을 더함)와 `dev` 에 먼저 들어간 문서 변경이었다. 충돌하는 PR 은 GitHub Actions 가 돌지 않아서 CI 결과도 없다.

| 규칙 | 언제 | 이유 |
|---|---|---|
| PR 을 올리기 전과 앞 PR 이 머지된 뒤에 `git fetch && git merge origin/dev` | 항상 | 충돌을 PR 안에서 풀고, CI 가 돌게 한다 |
| `docs/worklog.md` 는 줄 추가만. 바뀐 내용은 새 줄에 "변경" | 항상 | `.gitattributes` 의 `merge=union` 은 양쪽이 더한 줄을 모두 남기는데, 기존 줄을 고치면 옛 문장이 중복돼 남는다 |
| `database.ts` 충돌은 `npm run db:types` 로 다시 만든다 | 항상 | 생성 파일은 손으로 합치지 않는다 |
| 공용 파일(`src/shared/**`, 슬라이스 `index.ts`)을 바꾸는 변경은 작은 PR 로 먼저 머지하고, 화면 브랜치는 그 위에서 시작 | **여러 세션·브랜치가 동시에 열려 있을 때** | `shared/ui/index.ts` 같은 export 목록은 PR 마다 줄이 하나씩 늘어서 동시에 열리면 같은 자리에서 부딪힌다. 공용 변경만 따로 검토되는 장점도 있다 |
| DB 마이그레이션 PR 은 동시에 둘 이상 열지 않는다 | 여러 세션·브랜치가 동시에 열려 있을 때 | 마이그레이션 순서와 `database.ts` 가 얽힌다 |

- 한 세션이 PR 을 순서대로 쌓는 경우에는 쌓기만으로 충돌이 생기지 않는다. 공용 변경을 따로 빼는 규칙은 적용하지 않아도 된다.
- 메시지 파일(`messages/*.json`)은 자동 병합이 되고 있어서 쪼개지 않는다. 충돌이 나기 시작하면 화면(네임스페이스)별 파일로 나누는 것을 다시 검토한다.

## 8-8. 기능을 없앨 때 (2026-12-19)

화면에서 기능을 빼라는 요청은 두 가지로 나눠서 처리한다. 어느 쪽인지 모르면 사용자에게 묻는다.

- **없애기로 한 기능**: 화면(UI)과 그 기능만 쓰던 코드를 **같은 PR 에서 함께 지운다.** 컴포넌트·서버 액션·모델·메시지 문구·명세/정책 문서의 설명까지. 화면만 지우고 코드를 남기지 않는다 (아무도 안 쓰는 코드가 쌓인다).
- **나중에 다시 생각해 볼 기능** ("MVP 이후"): **화면에서만** 숨기고 코드는 남긴다. 스위치는 `src/shared/config/features.ts` 의 `*_ENABLED = false` 로 두고, 켤 때 필요한 일을 그 파일 주석에 적는다. 문서에는 "MVP 이후"로 표시한다.
- DB 의 테이블·RPC 는 이미 입력된 값과 호환 때문에 남길 수 있다. 남기면 PR 본문과 워크로그에 "남김"으로 적는다.

## 9. ADR (아키텍처 결정 기록)

중요한 기술 결정은 `docs/adr/NNNN-제목.md` 로 남긴다. 템플릿은 [adr/0000-template.md](./adr/0000-template.md).
**남겨야 하는 경우**: 라이브러리/서비스 선택, 폴더 구조 변경, 권한·결제처럼 되돌리기 어려운 설계, 이 컨벤션을 바꿀 때.
