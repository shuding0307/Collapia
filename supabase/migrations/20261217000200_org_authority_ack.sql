-- 브랜드를 만든 사람이 "이 회사를 대표해 브랜드 페이지를 만들고 관리할 권한이 있다"에 동의한 시각 (2026-12-17).
-- 링크드인 회사 페이지처럼 회사와 관련된 사람이면 누구나 만들 수 있고, 만든 사람이 최고 관리자(owner)가 된다.
-- 남의 회사를 사칭해 만들었을 때 책임을 물을 근거라서 앱(service role)만 쓰고, 사용자에게는 수정 권한을 주지 않는다.
alter table public.organizations add column authority_ack_at timestamptz;

comment on column public.organizations.authority_ack_at is '브랜드 대표 권한 동의 시각 (가입 때). 앱(service role)만 쓴다';
