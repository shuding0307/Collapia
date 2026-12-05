# COLLAPIA

브랜드와 UGC 크리에이터를 연결하는 공고·지원 플랫폼입니다. 지금은 프로젝트 기본 구성(1단계)까지 마쳤어요.

## 개발 시작

필요한 것: Node.js 22 이상, Docker (Supabase 로컬 DB 용)

```bash
npm install
cp .env.example .env.local   # 값은 아래 db:start 출력에서 채움
npm run db:start             # Supabase 로컬 (처음엔 이미지 내려받느라 오래 걸려요)
npm run dev                  # http://localhost:3000 (영어는 /en)
```

검사: `npm run lint` · `npm run typecheck` · `npm run format:check` · `npm run check:messages` · `npm run check:rls` · `npm run build`

## 폴더 구성

- `app/`: Next.js 라우팅만 (`app/[locale]/…`, 화면은 `src/pages` 를 가져와 내보내기만 해요)
- `src/`: FSD 레이어 (`app` → `pages` → `widgets` → `features` → `entities` → `shared`)
- `messages/`: 화면 문구 (`ko.json`, `en.json`)
- `supabase/`: 로컬 설정과 마이그레이션
- `wireframe/`: 흑백 와이어프레임 13개 화면. `wireframe/index.html`을 브라우저로 열면 화면 목록이 나오고, 화면 안의 버튼과 메뉴로 서로 이동할 수 있어요.
- `docs/spec/`: 화면별 기능 명세 (무엇이 보이고 어떻게 동작하는지), 권한표, 모바일 규칙
- `docs/policy/`: 운영 정책 (한도·기간·허용 여부)과 결정 기록, 아직 정할 것들
- `docs/dev-plan.md`: 착수 전 수정 사항, 개발 순서, 배포 후 할 일
- `docs/architecture/`, `docs/adr/`, `docs/CONVENTIONS.md`, `docs/DESIGN.md`: 설계, 결정 기록, 코드 규칙, 디자인 규칙

## 원본 캔버스

와이어프레임 원본(코멘트·수정용): https://claude.ai/artifact/N7cFRGgBaEgiaLCtCLa4UZ
캔버스를 고치면 이 폴더의 HTML은 자동으로 바뀌지 않아요. 다시 내보내야 해요.
