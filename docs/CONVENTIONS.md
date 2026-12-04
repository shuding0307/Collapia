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
| 라우트 (URL) | kebab-case, 복수형 | `/jobs/[id]`, `/company/jobs/[id]/applicants` |
| DB 테이블 / 컬럼 | snake_case, 테이블 복수형 | `applications.creator_id` |
| 환경변수 | UPPER_SNAKE, 클라이언트용만 `NEXT_PUBLIC_` | `SUPABASE_SERVICE_ROLE_KEY` |

DB snake_case ↔ 코드 camelCase 변환은 `entities/*/api` 에서 한 번만 한다 (`mapJobRow`).

---

## 6. 데이터 · 에러 처리

- Server Action 반환 형태 통일:
  ```ts
  type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string; fieldErrors?: Record<string, string> };
  ```
- **Server Action 은 얇게**: 검증 → 로그인 확인 → `*.service.ts` 호출 → revalidate 만 한다. 비즈니스 로직은 `features/*/api/*.service.ts` / `entities/*/api/*.service.ts` 의 순수 함수에 두고, 이 함수는 `next/*` 를 import 하지 않는다 (나중에 REST API·모바일·별도 서버에서 재사용하기 위해).
- Server Action 첫 줄에서 zod 검증 → 로그인/역할 확인 → DB 작업. 권한은 RLS 가 최종 책임이지만 UX 를 위해 1차 확인.
- 사용자에게 보이는 에러 문구는 `shared/config/messages.ts` 에 모은다 (나중에 다국어 대응).
- `console.log` 커밋 금지 (eslint `no-console: warn`, `error`/`warn` 만 허용).

---

## 7. 스타일

- Tailwind CSS. 공용 컴포넌트는 `shared/ui` (shadcn/ui 기반).
- 폰트: **Pretendard** (가변 폰트). `src/app/styles` 에서 `pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css` 를 import (패키지 버전에 맞게 경로 확인), Tailwind `fontFamily.sans` 를 `['Pretendard Variable', 'Pretendard', '-apple-system', 'BlinkMacSystemFont', 'system-ui', 'sans-serif']` 로 지정. 컴포넌트에서 `font-family` 를 따로 쓰지 않는다.
- 클래스 합치기는 `cn()` 유틸.
- 색·간격은 Tailwind 테마 토큰만 사용, 임의 값(`w-[37px]`) 지양.

---

## 8. Git

- 브랜치: `feat/…`, `fix/…`, `chore/…`, `docs/…`
- 커밋 메시지: Conventional Commits — `feat(apply-to-job): 샘플 영상 업로드 추가`
- DB 변경은 반드시 `supabase/migrations/*.sql` 로 (대시보드 직접 수정 금지)

---

## 9. ADR (아키텍처 결정 기록)

중요한 기술 결정은 `docs/adr/NNNN-제목.md` 로 남긴다. 템플릿은 [adr/0000-template.md](./adr/0000-template.md).
**남겨야 하는 경우**: 라이브러리/서비스 선택, 폴더 구조 변경, 권한·결제처럼 되돌리기 어려운 설계, 이 컨벤션을 바꿀 때.
