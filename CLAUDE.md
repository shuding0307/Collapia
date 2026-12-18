# COLLAPIA

브랜드와 UGC 크리에이터를 연결하는 공고·지원 플랫폼. Next.js 16.5 + Supabase, 2단계(스키마·RLS) 완료 (`wireframe/` 흑백 화면 + `docs/`. 와이어프레임 원본 캔버스는 25개 화면).

## 개발 명령

- `npm run dev` · `npm run build` · `npm run lint` · `npm run typecheck` · `npm run format`
- `npm run check:messages` (ko·en 메시지 키 일치) · `npm run check:rls` (마이그레이션 RLS) · `npm run test:db` (pgTAP 권한 테스트, 로컬 DB 필요)
- `npm run db:start` / `db:stop` / `db:reset` (Supabase 로컬, Docker 필요, API `127.0.0.1:55321`) · `npm run db:types` (DB 타입 생성)
- **Next.js 코드를 쓰기 전에 `AGENTS.md` 대로 `node_modules/next/dist/docs/` 의 해당 가이드를 읽는다.** Next 16 은 `proxy.ts`, Cache Components(`'use cache'`) 등 예전과 다르다.

## 문서 위치

- 기능 명세 (화면별 동작 · 권한표 · 모바일 규칙): `docs/spec/`
- 정책 (한도 · 기간 · 허용 여부) · 결정 기록 · 열린 결정: `docs/policy/` (`docs/policy/README.md`)
- 개발 순서 · 착수 전 수정 사항 · 배포 후 할 일: `docs/dev-plan.md`
- 코드 · Git 규칙: `docs/CONVENTIONS.md`
- 디자인 결정(색 · 타입 · 금지 항목): `docs/DESIGN.md`
- 날짜별 작업 기록 (한 일 · 정한 것 · 남은 것): `docs/worklog.md`
- 사업·운영 계획 (제품 규칙 아님): `docs/business/`
- 구조 · API · 보안 · 알림: `docs/architecture/`
- 기술 결정 기록: `docs/adr/`
- 옛 단일 명세(보관용, 고치지 않음): `docs/archive/mvp-spec-2026-12-05.md`

## 작업 규칙

- **디자인 작업 전에 `docs/DESIGN.md` 를 읽는다.** `unslop` · `design-taste-frontend` 스킬을 쓸 때도 이 문서의 색·타입·금지 항목을 우선한다. 스킬이 제안하는 방향과 충돌하면 이 문서를 따르고, 바꾸고 싶으면 사용자에게 묻는다.
- 화면 구성·섹션 순서·기능은 `wireframe/` 과 `docs/spec/` 을 따른다. 디자인 작업으로 기능을 추가하거나 빼지 않는다.
- 규칙·숫자는 `docs/policy/` 에만 적고 명세·설계 문서는 링크한다. 결정이 바뀌면 `docs/policy/README.md` 결정 기록에 날짜와 함께 남긴다.
- 같은 화면에 `unslop` 과 `design-taste-frontend` 를 겹쳐 쓰지 않는다. 기존 화면 정리는 `unslop`, 새로 만들기는 `design-taste-frontend`.
- **Git 흐름** (상세: `docs/CONVENTIONS.md` 8장)
  - `main` 은 배포용, `dev` 는 테스트용 통합 브랜치. 둘 다 직접 push 하지 않는다.
  - 작업은 `dev` 에서 브랜치를 따서 시작한다. **기능마다 브랜치를 따로 만들고** `feat/…` `fix/…` `docs/…` `refactor/…` `chore/…` `db/…` 같은 type prefix 를 붙인다 (예: `feat/apply-to-job-sample-upload`).
  - **작업 시작 순서**: ① 이전 작업의 PR 이 머지됐는지 확인 → ② `git switch dev && git pull --ff-only origin dev` 로 `dev` 를 최신으로 → ③ 최신 `dev` 에서 새 작업 브랜치를 딴다.
  - **머지된 브랜치는 바로 지운다**: PR 이 머지된 걸 확인하면 그 작업 브랜치를 **원격과 로컬 모두** 지운다 (`git push origin --delete <브랜치>`, `git branch -d <브랜치>`). worktree 를 쓰고 있으면 먼저 `git worktree remove`. 머지 안 된 브랜치와 열린 PR 의 브랜치는 지우지 않는다. 작업 시작 때 `git fetch --prune` 으로 원격에서 사라진 브랜치도 정리한다.
  - 다음 작업이 머지 안 된 PR 의 변경에 의존하면 사용자에게 먼저 머지를 요청하고 기다린다. 머지 전에 꼭 이어서 해야 하면 이전 작업 브랜치 위에 쌓고, PR 본문에 의존하는 PR 번호를 적는다.
  - **충돌 줄이기** (상세: `docs/CONVENTIONS.md` 8-7)
    - 항상: PR 을 올리기 전과 앞 PR 이 머지된 뒤에 `git fetch && git merge origin/dev` 로 최신 `dev` 를 합친다. `dev` 와 충돌하는 PR 은 CI 가 돌지 않는다.
    - 항상: `docs/worklog.md` 는 **줄 추가만** 한다. 기존 줄은 고치지 않고, 바뀐 내용은 새 줄에 "변경"으로 적는다 (`.gitattributes` 의 `merge=union` 이 양쪽 추가를 모두 남긴다).
    - 항상: 생성 파일 `src/shared/types/database.ts` 가 충돌하면 손으로 합치지 말고 `npm run db:types` 로 다시 만든다.
    - **여러 세션·브랜치가 동시에 열려 있을 때만**: 공용 파일(`src/shared/**`, 슬라이스 `index.ts`)을 바꾸는 변경은 화면 PR 에 섞지 말고 `feat(shared-ui)` 같은 작은 PR 로 **먼저 머지**한 뒤, 화면 브랜치를 그 위에서 시작한다. DB 마이그레이션 PR 도 동시에 둘 이상 열지 않는다. 한 세션이 PR 을 순서대로 쌓는 경우에는 쌓기만으로 충분하다.
  - **커밋은 원자적으로** 나눈다 (되돌려도 앞뒤가 멀쩡한 변경 하나). 메시지는 Conventional Commits + 한국어 요약.
  - 커밋한 뒤 **작업 브랜치는 원격에 push 한다** (요청을 기다리지 않는다). `dev` · `main` 에는 push 하지 않는다.
  - 작업이 끝나면 **`dev` 로 향하는 PR** 을 만든다. merge 는 일반 merge(squash 금지, 원자적 커밋 이력 보존). PR 을 머지하는 것과 `dev` → `main` 배포 PR 은 사용자가 요청할 때만 한다.
  - 사용자가 따로 말하지 않는 한 force push, `--no-verify`, 이미 push 한 커밋 수정은 하지 않는다.
- **기능을 없앨 때**: 없애기로 한 기능은 UI 와 코드를 함께 지우고, "나중에 다시 생각해 볼 기능"은 화면에서만 숨긴다 (`src/shared/config/features.ts` 스위치). 상세: `docs/CONVENTIONS.md` 8-8.
- **작업을 마칠 때마다 `docs/worklog.md` 의 오늘 날짜 항목에 기록한다** (없으면 날짜 항목을 맨 위에 새로 만든다). 정한 것 · 한 것 · 논의/확인 필요를 적고, git 이력으로 알 수 있는 변경 목록은 길게 쓰지 않는다. 지난 날짜 기록은 고치지 않고, 바뀐 내용은 새 날짜에 "변경"으로 적는다. 작업 PR 에 같이 담는다.
- 중요한 기술 결정은 `docs/adr/` 에 ADR 로 남긴다 (번호 중복 주의, 현재 마지막은 0020).
- 문서는 한국어. 사용자에게 보이는 문구는 **한국어·영어 두 언어**로, 코드에 직접 쓰지 않고 `messages/ko.json`·`messages/en.json` 에 둔다 (ADR-0016).
