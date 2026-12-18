-- 사용 권한 180일 · 365일 (2026-12-18)
begin;
select plan(2);
select lives_ok($$ select 'ads_180d'::public.usage_rights $$, 'ads_180d 사용 권한이 있다');
select lives_ok($$ select 'ads_365d'::public.usage_rights $$, 'ads_365d 사용 권한이 있다');
select * from finish();
rollback;
