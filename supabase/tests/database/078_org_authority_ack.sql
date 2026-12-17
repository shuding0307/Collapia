-- 브랜드 대표 권한 동의 시각: 사용자는 쓰지 못한다 (앱 service role 만)
begin;
select plan(2);
select tests.create_fixtures();

select tests.authenticate_as('owner_u');
select throws_ok($$ update public.organizations set authority_ack_at = now() where id = tests.uid('org_u') $$, '42501', null, 'owner 도 동의 시각을 못 고친다');

select tests.authenticate_as('owner_v');
select throws_ok($$ update public.organizations set authority_ack_at = null where id = tests.uid('org_v') $$, '42501', null, '지우지도 못한다');

select * from finish();
rollback;
