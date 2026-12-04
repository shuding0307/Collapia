# ADR-0001: DB·백엔드 서비스로 Supabase(Postgres) 사용

- 상태: 승인 (수현, 2026-12-03)
- 날짜: 2026-12-03

## 배경
회사·크리에이터·공고·지원·채팅이 서로 얽힌 관계형 데이터이고, "샘플 영상은 그 브랜드만" 같은 세밀한 권한, 영상 저장, 실시간 채팅이 필요하다. 1인 개발이라 운영할 인프라는 적을수록 좋다.

## 결정
Supabase 를 쓰고, DB 는 Supabase 에 내장된 **PostgreSQL** 을 쓴다. Auth / Storage / Realtime 도 Supabase 것을 쓴다.

## 검토한 대안
- Firebase(Firestore): 실시간은 좋지만 NoSQL 이라 관계·조인·트랜잭션(나중 결제)에 약함.
- 직접 Postgres + 자체 인증 서버: 유연하지만 만들고 운영할 게 많음.
- MongoDB: 관계형 구조와 권한 모델에 맞지 않음.

## 결과
- 권한을 RLS 로 DB 에서 강제할 수 있음, 결제 시 트랜잭션 보장.
- Supabase 에 어느 정도 묶임. 다만 표준 Postgres 라 데이터 이전은 가능.
