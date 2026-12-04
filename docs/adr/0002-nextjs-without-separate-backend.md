# ADR-0002: MVP 는 별도 Node 서버 없이 Next.js 로 백엔드 처리

- 상태: 승인 (수현, 2026-12-04)
- 날짜: 2026-12-03

## 배경
스택은 Node.js + Next.js + Supabase. Node 를 별도 API 서버(Express/Nest)로 둘지, Next.js(Node 런타임) 안에서 처리할지 정해야 한다.

## 결정
MVP 는 Next.js 의 **Server Actions / Route Handlers** 가 백엔드 역할을 한다. 비즈니스 로직은 FSD 의 `entities/*/api`, `features/*/api` 에 분리해 둔다.

## 검토한 대안
- 처음부터 별도 Node API 서버: 모바일 앱·장시간 작업엔 유리하지만 서버 2개 운영, CORS·인증 연동, 비용이 추가됨.

## 결과
- 서버 1개, 빠른 개발, 프론트와 타입 공유.
- 다시 볼 신호: 네이티브 앱 출시, 수 분 걸리는 영상 처리를 직접 돌릴 때, 결제 배치가 복잡해질 때.
