# ADR 목록

| 번호 | 제목 | 상태 |
|---|---|---|
| [0001](./0001-supabase-postgres.md) | DB·백엔드 서비스로 Supabase(Postgres) 사용 | 승인 |
| [0002](./0002-nextjs-without-separate-backend.md) | MVP 는 별도 Node 서버 없이 Next.js 로 백엔드 처리 | 승인 |
| [0003](./0003-fsd-frontend-structure.md) | 프론트 폴더 구조로 FSD 채택 | 승인 |
| [0004](./0004-rendering-strategy.md) | 공개 화면 SSG/ISR, 로그인 화면 SSR | 승인 |
| [0005](./0005-typescript-and-props-convention.md) | TypeScript strict + `interface Props` + 최소 기능 단위 컴포넌트 | 승인 |
| [0006](./0006-authorization-with-rls.md) | 권한의 최종 책임은 DB(RLS) | 승인 |
| [0007](./0007-security-baseline.md) | 보안 기본 원칙 (SECURITY.md) | 승인 |
| [0008](./0008-notification-channels.md) | 알림 채널과 발송 구조 (NOTIFICATIONS.md), 광고성 수신 동의 | 승인 |
| [0009](./0009-optional-company-verification.md) | 회사 인증은 필수가 아니라 선택(인증 배지) | 승인 |
| [0010](./0010-crawling-scope.md) | 크롤링 범위: 검색엔진은 공고·브랜드·크리에이터 기본 정보만, AI·수집 봇 차단 (0004 일부 대체) | 승인 |
| [0011](./0011-mvp-video-links.md) | MVP 영상은 직접 업로드 대신 링크 (포트폴리오 SNS·드라이브, 샘플 드라이브) | 승인 |
| [0012](./0012-mvp-notifications-minimal.md) | MVP 알림: 메일 3종만, 새 메시지는 웹 푸시 (0008 일부 대체) | 승인 |
| [0013](./0013-multi-table-writes-via-rpc.md) | 여러 테이블에 걸친 쓰기는 DB 함수(RPC)로만 | 승인 |
| [0014](./0014-scheduled-jobs-pg-cron.md) | 예약 작업은 Vercel Cron 대신 Supabase pg_cron | 승인 |
| [0015](./0015-chat-room-per-brand-creator.md) | 채팅방은 브랜드 ↔ 크리에이터 단위로 하나 | 승인 |
| [0016](./0016-ui-ko-en-locale-prefix.md) | UI 는 한국어·영어, 영어는 `/en` 주소 | 승인 |
| [0017](./0017-user-content-translation.md) | 채팅·공고 본문 번역은 Chrome 내장 번역 + Azure 무료 구간 | 승인 |
| [0018](./0018-collaboration-warmup-stage.md) | 선정 이후는 협업 단계로 분리, 웜업을 거쳐 활동 시작 임명 | 승인 |
| [0019](./0019-static-csp-without-nonce.md) | CSP 는 nonce 없이 정적 헤더로 (공개 페이지 캐시 유지) | 승인 |
| [0020](./0020-chat-only-when-brand-starts.md) | 채팅은 회사가 직접 걸었을 때만 열림 (지원·제안은 방을 열지 않음) | 승인 |
| [0021](./0021-collaboration-agreement-and-ad-disclosure.md) | 협업은 표준 조건 동의로 시작, 광고 표기는 끌 수 없는 기본 규칙 (광고 표기 부분은 2026-12-07 철회, MVP 이후 검토) | 승인 (일부 변경) |
| [0022](./0022-collab-video-upload.md) | 캔버스 UGC 장기 협업의 영상은 직접 업로드로 받고 담당자 검토·수정본·게시 링크를 둔다 (0011 일부 대체) | 승인 |
| [0023](./0023-settlement-ledger.md) | 정산은 확인된 영상을 세는 장부로 시작 (돈은 직접 지급, 구독료와 분리) | 제안 |

새 ADR 은 [0000-template.md](./0000-template.md) 복사해서 다음 번호로.
