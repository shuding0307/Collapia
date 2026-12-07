-- 사전 신청: 누구나 넣을 수만 있고 읽기 · 고치기 · 지우기는 못 한다. 같은 이메일은 한 번만, 동의 시각은 서버가 채운다
begin;
select plan(10);
select tests.create_user('pre_u');

select tests.as_anon();
select lives_ok(
  $$ insert into public.creator_pre_registrations (name, email, platforms, ugc_experience, consent_version, locale)
     values ('Mina', 'mina@example.com', array['instagram', 'tiktok'], 'experienced', 'test', 'ko') $$,
  '비로그인 사용자가 크리에이터 사전 신청을 넣는다 (returning 없이)'
);
select throws_ok(
  $$ insert into public.creator_pre_registrations (name, email, platforms, ugc_experience, consent_version)
     values ('Mina 2', 'mina@example.com', array['youtube'], 'none', 'test') $$,
  '23505', null, '같은 이메일은 다시 넣지 못한다'
);
select throws_ok(
  $$ insert into public.creator_pre_registrations (name, email, platforms, ugc_experience, consent_version)
     values ('Bad', 'bad@example.com', array['facebook'], 'none', 'test') $$,
  '23514', null, '허용하지 않은 플랫폼은 넣지 못한다'
);
select throws_ok(
  $$ insert into public.creator_pre_registrations (name, email, platforms, ugc_experience, consent_version, privacy_consented_at)
     values ('Spoof', 'spoof@example.com', array['youtube'], 'none', 'test', '2000-01-01') $$,
  '42501', null, '동의 시각은 직접 정하지 못한다 (컬럼 권한 없음)'
);
select throws_ok(
  $$ select 1 from public.creator_pre_registrations $$,
  '42501', null, '비로그인 사용자는 신청 목록을 읽지 못한다'
);
select lives_ok(
  $$ insert into public.brand_pre_registrations
       (company_name, contact_name, email, website, creator_types, expected_creators, monthly_campaigns,
        recruiting_methods, marketing_opt_in, consent_version)
     values ('Acme', 'Kim', 'kim@acme.co', 'https://acme.co', array['beauty'], '1_5', '1', array['none'], true, 'test') $$,
  '비로그인 사용자가 기업 사전 신청을 넣는다'
);

select tests.authenticate_as('pre_u');
select throws_ok(
  $$ select 1 from public.brand_pre_registrations $$,
  '42501', null, '로그인 사용자도 신청 목록을 읽지 못한다'
);
select throws_ok(
  $$ delete from public.brand_pre_registrations $$,
  '42501', null, '로그인 사용자도 신청을 지우지 못한다'
);

select tests.as_postgres();
select isnt(
  (select privacy_consented_at from public.creator_pre_registrations where email = 'mina@example.com'),
  null, '개인정보 동의 시각을 서버가 채운다'
);
select isnt(
  (select marketing_consented_at from public.brand_pre_registrations where email = 'kim@acme.co'),
  null, '광고성 정보 수신에 동의하면 그 시각을 서버가 채운다'
);

select * from finish();
rollback;
