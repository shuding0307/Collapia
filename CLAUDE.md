# COLLAPIA

브랜드와 UGC 크리에이터를 연결하는 공고·지원 플랫폼. 현재는 기획 단계이며 코드는 아직 없다 (`wireframe/` 흑백 화면 13개 + `docs/`).

## 문서 위치

- 기능 명세 · 권한 · 상태 흐름: `docs/mvp-spec.md`
- 개발 순서 · 착수 전 수정 사항: `docs/dev-plan.md`
- 코드 · Git 규칙: `docs/CONVENTIONS.md`
- 디자인 결정(색 · 타입 · 금지 항목): `docs/DESIGN.md`
- 구조 · API · 보안 · 알림: `docs/architecture/`
- 기술 결정 기록: `docs/adr/`

## 작업 규칙

- **디자인 작업 전에 `docs/DESIGN.md` 를 읽는다.** `unslop` · `design-taste-frontend` 스킬을 쓸 때도 이 문서의 색·타입·금지 항목을 우선한다. 스킬이 제안하는 방향과 충돌하면 이 문서를 따르고, 바꾸고 싶으면 사용자에게 묻는다.
- 화면 구성·섹션 순서·기능은 `wireframe/` 과 `docs/mvp-spec.md` 를 따른다. 디자인 작업으로 기능을 추가하거나 빼지 않는다.
- 같은 화면에 `unslop` 과 `design-taste-frontend` 를 겹쳐 쓰지 않는다. 기존 화면 정리는 `unslop`, 새로 만들기는 `design-taste-frontend`.
- 브랜치 이름과 커밋 메시지는 `docs/CONVENTIONS.md` 8장 (Conventional Commits, 한국어 요약). 커밋은 원자적으로 나눈다. 사용자가 요청하기 전에는 push 하지 않는다.
- 중요한 기술 결정은 `docs/adr/` 에 ADR 로 남긴다 (번호 중복 주의, 현재 마지막은 0009).
- 문서와 사용자에게 보이는 문구는 한국어.
