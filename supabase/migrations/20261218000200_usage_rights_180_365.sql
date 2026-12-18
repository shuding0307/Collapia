-- 사용 권한에 광고 사용 180일 · 365일 추가 (2026-12-18, 수현).
-- 새 값은 이 마이그레이션 안에서는 쓰지 않는다 (enum 값 추가는 같은 트랜잭션에서 쓸 수 없다).
alter type public.usage_rights add value if not exists 'ads_180d' after 'ads_90d';
alter type public.usage_rights add value if not exists 'ads_365d' after 'ads_180d';
