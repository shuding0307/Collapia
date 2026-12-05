# 작업 기록

> 날짜별로 한 일 · 정한 것 · 남은 것을 적는다. 새 날짜가 위.
> 지금 지켜야 할 규칙과 숫자는 [policy/](./policy/README.md) 가 기준이고, 여기는 "그날 무슨 일이 있었나"만 남긴다. 바뀐 내용의 세부는 git 이력과 [ADR](./adr/README.md) 에 있다.
> 쓰는 법: 작업을 마칠 때 오늘 날짜 항목에 추가한다. 코드 변경 목록처럼 git 으로 알 수 있는 건 길게 적지 않고, **결정 · 이유 · 남은 일**을 적는다. 예전 기록은 당시 기준이라 고치지 않고, 바뀌었으면 새 날짜에 "변경"으로 적는다.

---

## 2026-12-05

### 정한 것

- **문서 구조**: 한 파일이던 MVP 명세를 화면별 [spec/](./spec/README.md) 과 규칙·숫자 중심의 [policy/](./policy/README.md) 로 나눔. 옛 명세는 [archive](./archive/mvp-spec-2026-12-05.md) 로 보관.
- **디자인**: 메인 컬러 `#3563EB`(파랑). 보라·그라데이션·글로우 금지. 다크 모드는 MVP 제외 ([DESIGN.md](./DESIGN.md)).
- **Git 흐름**: `main` 배포용 / `dev` 테스트용, 기능마다 브랜치 → `dev` 로 PR, 일반 merge(squash 금지), 리뷰 승인 필수 아님 ([CONVENTIONS 8장](./CONVENTIONS.md)).
- **제품 규칙**: 한 계정 한 역할 / 회사 인증은 선택 / 선정 뒤 계약·정산 제외 / 채팅 연락처 가리지 않음 / 채팅 요청 14일 만료 / 취소·만료는 재지원 가능·불합격은 불가 / 조회수 없음 / 크리에이터 국가는 거주 국가 하나. 전체는 [결정 기록](./policy/README.md#정한-것).
- **기술 결정 (ADR)**
  - [0009](./adr/0009-optional-company-verification.md) 회사 인증 선택 (번호 중복 정리로 0008 → 0009)
  - [0010](./adr/0010-crawling-scope.md) 검색엔진 색인 범위, AI·수집 봇 차단
  - [0011](./adr/0011-mvp-video-links.md) MVP 영상은 링크로 (직접 업로드 없음)
  - [0012](./adr/0012-mvp-notifications-minimal.md) 메일 3종만, 새 메시지는 웹 푸시. iPhone 은 홈 화면 추가 안내 필요
  - [0013](./adr/0013-multi-table-writes-via-rpc.md) 여러 테이블 쓰기는 RPC 전용
  - [0014](./adr/0014-scheduled-jobs-pg-cron.md) 예약 작업은 pg_cron
  - [0015](./adr/0015-chat-room-per-brand-creator.md) 채팅방은 브랜드 ↔ 크리에이터 단위
  - [0016](./adr/0016-ui-ko-en-locale-prefix.md) UI 한국어·영어, 영어는 `/en`
  - [0017](./adr/0017-user-content-translation.md) 채팅·공고 본문 "번역 보기"
  - [0018](./adr/0018-collaboration-warmup-stage.md) 선정 이후 협업·웜업 단계
  - [0019](./adr/0019-static-csp-without-nonce.md) nonce 없는 정적 CSP
- **운영**: 서버 위치 서울(Supabase `ap-northeast-2`, Vercel `icn1`). 관리자 계정은 환경변수 `ADMIN_EMAILS` 로 지정. 사업자 등록은 당분간 하지 않음 (알림톡·결제·애드센스는 등록 뒤).

### 한 것

- 와이어프레임 25개 화면 기준으로 기능 명세·정책·아키텍처·API 문서 정리, 0단계(문서 정리) 완료.
- 협업 단계(웜업 → 확인 → 활동 중 → 종료), 후기·의견, 번역·언어 전환, 크리에이터 관리 화면 설계 추가.
- **1단계 프로젝트 기본 구성**: Next.js 16.5 + TypeScript strict + Prettier, FSD 레이어 lint 규칙, 한국어·영어 라우팅과 첫 화면, 정적 CSP·보안 헤더, Supabase 클라이언트·환경변수 검증, 로컬 Supabase 설정, CI(lint·typecheck·format·메시지 키·RLS·build·audit), Vercel 함수 서울 리전. Supabase 키 환경변수 이름을 publishable·secret 으로 변경.
- `CLAUDE.md` 작성 (문서 위치, 디자인·Git 작업 규칙).
- 사이드 비즈니스 메모를 [business/side-business.md](./business/side-business.md) 로 정리.
- 지금까지의 docs 를 [사업계획서 초안](./business/business-plan.md) 으로 정리. 시장 규모·경쟁사·수익 모델 확정안·팀·재무는 근거가 없어 `[작성 필요]` 로 남김.
- 사업계획서를 줄인 [원페이저](./business/one-pager.md) 와 투자용 슬라이드 [ir-deck.html](./business/ir-deck.html)(12장) 작성. 두 곳 모두 근거 없는 항목은 `[작성 필요]` 로 표시.
- 사업계획서 보강: 공고 플랫폼 표기를 12-05 결정(3개)에 맞춰 고치고, 시장 규모·국내 경쟁 플랫폼을 2차 출처 조사 메모로 추가(원문 미확인이라 확정 수치로 쓰지 않음). 해외 UGC 마켓플레이스 조사는 검색 도구 오류로 못 함.
- 사업계획서에 운영자가 알려 준 사실 반영: 문제(해외 기업 한국 크리에이터 수요, 연락 100 → 수락 50 → 실제 활동 약 20), 견인(회사 2곳 연결·4곳 협의, 크리에이터 200명 이상), 확장 방향(글로벌·관리 도구·단건 협찬·정책 Q&A 봇), 시장 규모 표(조사기관별, 원문 미확인). 원페이저도 같이 갱신. 투자용 슬라이드(ir-deck.html)는 아직 반영 안 함.
- 사업계획서 추가 반영: 100 → 50 → 20 은 회사 담당자에게 확인한 수치로 바꿈, 회사 인터뷰 인용(영어 원문 + 뜻), 회사 쪽 반응·Threads 반응 추가, 회사명은 비공개로 보류. **수익 모델 방향 결정**: 링크드인 구조 참고(회사 쪽 공고 슬롯·노출·크리에이터 검색, 스폰서 공고, 관리 도구 구독, 크리에이터 구독은 가장 나중) — [business-plan 6-1-1](./business/business-plan.md#6-1-1-참고-모델-링크드인). 단가·도입 순서는 미정이라 policy 결정 기록에는 아직 안 남김.

### 논의 · 확인 필요

- 메인 컬러 후보 비교(파랑 `#3563EB` / 보라 `#7655E8` / 주황 `#F47738` / 분홍): 보라는 AI 느낌의 대표 색이라 제외하고, 주황은 흰 배경 대비가 약 2.8:1 이라 흰 글자 버튼에 못 쓰는 점을 확인한 뒤 파랑으로 확정.
- 사업자 등록 없이 무료로 모으는 단계: 애드센스(수익), 카카오 로그인 이메일 동의항목의 비즈 앱 요건, Vercel Hobby 의 비상업 조건을 출시 전에 확인.
- 웹 푸시: iPhone 은 홈 화면 앱에서만 받음. Safari 가 아닌 브라우저와 최신 iOS 동작은 실기기로 확인 ([NOTIFICATIONS 1-2장](./architecture/NOTIFICATIONS.md)).
- 슬라이드를 claude.ai Artifact 로 올리는 것은 이 세션의 인증 방식(`ANTHROPIC_AUTH_TOKEN`) 때문에 막혀서, 저장소의 HTML 파일로 만듦.
- 테스트 형식(pgTAP · Vitest · Testing Library · Playwright) 안은 제안만 했고 문서에는 아직 없음.

---

## 2026-12-04

> 당시 기준 기록. 이후 바뀐 것은 괄호에 적었다.

- 로그인 방식 확정: 이메일 + 카카오 (구글은 보류).
- 영상 제한 확정: 최대 1분 30초, 200MB (→ 12-05 MVP 는 직접 업로드 없이 링크로, [ADR-0011](./adr/0011-mvp-video-links.md)).
- 알림 정책 확정: 인앱 + 이메일, 카카오 알림톡은 사업자 등록 후, 수신 동의 분리 (→ 12-05 웹 푸시를 MVP 에 넣고 메일은 3종으로 줄임, [ADR-0012](./adr/0012-mvp-notifications-minimal.md)).
- 지원 상태에서 "최종 후보" 제거, 채팅 연락처 가리지 않음, 상시모집, 플랫폼 5개(TikTok · Instagram · YouTube · Facebook · 네이버 클립) 확정.
- 회사 인증을 필수에서 선택으로 변경 ([ADR-0009](./adr/0009-optional-company-verification.md)).
- 아키텍처 문서 작성: API, NOTIFICATIONS, SECURITY, ADR 0001~0008.
- MVP 기능 명세 초안 작성.
- 와이어프레임 보완: 크리에이터 찾기, 프로필 보기 공용 페이지, 경험 항목, 관리자 화면(공고·회원·신고·대시보드·통계).

## 2026-12-03

- 서비스 이름 COLLAPIA 로 결정 (후보 Collink 제외). `.com` 도메인은 확보 전.
- 기술 스택·프론트엔드 규칙 결정: Next.js + Supabase, FSD, SSR/SSG.
- MVP 와이어프레임 13개 화면 제작.
- 사이드 비즈니스 기획안 작성, 크리에이터 5명 파일럿으로 시작하기로 결정 ([side-business](./business/side-business.md)).
- UGC 크리에이터 프로그램을 운영하는 회사 28곳 리서치.
