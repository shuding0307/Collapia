-- 브랜드 국가 직접 입력: country_text 는 country 가 ZZ 일 때만, 그 브랜드 owner 만 고친다
begin;
select plan(5);
select tests.create_fixtures();

select tests.authenticate_as('owner_u');
select lives_ok($$ update public.organizations set country = 'ZZ', country_text = 'Germany' where id = tests.uid('org_u') $$, 'owner 가 직접 입력으로 바꾼다');
select is((select country || '/' || country_text from public.organizations where id = tests.uid('org_u')), 'ZZ/Germany', 'ZZ 와 국가명이 저장된다');
select throws_ok($$ update public.organizations set country = 'KR' where id = tests.uid('org_u') $$, '23514', null, '국가를 목록 나라로 바꾸면서 국가명을 남기면 거절');
select throws_ok($$ update public.organizations set country = 'ZZ', country_text = repeat('a', 61) where id = tests.uid('org_u') $$, '23514', null, '국가명은 60자까지');

select tests.authenticate_as('owner_v');
update public.organizations set country_text = 'Hacked' where id = tests.uid('org_u');
select is((select country_text from public.organizations where id = tests.uid('org_u')), 'Germany', '다른 브랜드 owner 는 못 고친다');

select * from finish();
rollback;
