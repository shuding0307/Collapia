# ADR-0014: 예약 작업은 Vercel Cron 대신 Supabase pg_cron 으로

- 상태: 승인 (2026-12-05, dev-plan 0단계 정리)
- 날짜: 2026-12-05

## 배경
마감 공고 닫기, 채팅 요청 만료(14일), 상시모집 지원 만료(90일), 후기 열기·공개, 샘플 링크 기록 삭제, 증빙 파일 삭제 같은 예약 작업이 있다. 처음 설계는 Vercel Cron 이 `/api/cron/*` 를 부르는 방식이었는데, 수익이 생기기 전까지 Vercel 무료 요금제(Hobby)로 운영하기로 했고(dev-plan 4장), Hobby 의 Cron 은 하루 1번으로 알고 있다 (공식 문서 확인 전). 매시간 돌아야 하는 작업이 있다.

## 결정
- 예약 작업은 **Supabase pg_cron** 으로 돌린다. Vercel 요금제와 상관없이 원하는 간격으로 돌릴 수 있다.
  - DB 만 바꾸는 작업: pg_cron 이 SQL 함수를 직접 실행한다.
  - 파일 삭제·메일 발송처럼 Storage·외부 API 가 필요한 작업: pg_cron 이 Supabase Edge Function 을 호출한다 (pg_net).
- `/api/cron/*` Route Handler 와 `CRON_SECRET` 은 만들지 않는다.
- 마감 판정을 예약 작업에만 맡기지 않는다. `apply_to_job` 과 공고 목록 쿼리는 항상 `deadline > now()` 를 확인한다 (작업이 늦게 돌아도 마감 공고에 지원 못 하게).
- 작업 목록과 주기는 API 4-1장.

## 검토한 대안
- Vercel Cron: 코드와 한곳에 있어 편하지만 Hobby 에서 주기가 제한되고, Pro 로 올려야만 매시간이 가능하다.
- 외부 스케줄러(GitHub Actions 등): 무료지만 서비스가 하나 늘고, 비밀값을 밖에 둬야 한다.

## 결과
- 요금제와 무관하게 매시간·매분 작업이 가능하고, 알림 outbox 재처리(NOTIFICATIONS, 1분마다)와 같은 곳에서 관리된다.
- 감수: 작업 로직이 SQL 함수·Edge Function 에 있어 Next.js 코드와 따로 배포된다 (`supabase/migrations`, `supabase/functions`). 실패 기록은 `cron.job_run_details` 에서 확인한다.
