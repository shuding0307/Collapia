-- 가입 트리거 · 온보딩 · 브랜드 생성
begin;
select plan(11);

select tests.create_user('new_creator');
select tests.create_user('new_company');
select tests.create_user('unverified_email', false);
select tests.create_user('auto_handle');

select ok(exists (select 1 from public.profiles where id = tests.uid('new_creator') and onboarded_at is null),
  '가입하면 빈 프로필이 생긴다');

select tests.authenticate_as('unverified_email');
select throws_ok($$ select public.complete_onboarding('creator', 'X', 'KR', '{}', '{"age_14":true,"terms":true,"privacy":true,"overseas_transfer":true}', 'v1', 'unverified') $$,
  'P0001', 'EMAIL_NOT_VERIFIED', '이메일 인증 전에는 온보딩 불가');

select tests.authenticate_as('new_creator');
select throws_ok($$ select public.complete_onboarding('creator', 'X', 'KR', '{}', '{"age_14":true,"terms":true,"privacy":true}', 'v1', 'newbie') $$,
  'P0001', 'CONSENT_REQUIRED', '필수 동의가 빠지면 CONSENT_REQUIRED');
select lives_ok($$ select public.complete_onboarding('creator', 'New Creator', 'KR', array['ko'],
                     '{"age_14":true,"terms":true,"privacy":true,"overseas_transfer":true,"marketing_use":false}', 'v1', 'newbie', array['beauty']) $$,
  '크리에이터 온보딩');
select ok(exists (select 1 from public.creator_profiles where profile_id = tests.uid('new_creator') and handle = 'newbie'),
  '크리에이터 행이 생긴다');
select throws_ok($$ select public.complete_onboarding('creator', 'X', 'KR', '{}', '{"age_14":true,"terms":true,"privacy":true,"overseas_transfer":true}', 'v1', 'again') $$,
  'P0001', 'CONFLICT', '온보딩은 한 번만 (계정 유형 변경 불가)');
select throws_ok($$ select public.create_organization('Creator Brand') $$, 'P0001', 'FORBIDDEN', '크리에이터는 브랜드를 만들 수 없다');

select tests.authenticate_as('new_company');
select lives_ok($$ select public.complete_onboarding('company', 'Kim', 'KR', array['ko'],
                     '{"age_14":true,"terms":true,"privacy":true,"overseas_transfer":true}', 'v1',
                     p_org_name => 'Acme Korea', p_org_website => 'https://acme.example') $$, '회사 온보딩');
select is((select m.role::text || '/' || o.slug from public.org_members m join public.organizations o on o.id = m.org_id
           where m.profile_id = tests.uid('new_company')), 'owner/acme-korea', '회사는 브랜드 owner 가 된다');

-- handle 을 넣지 않으면 활동명과 상관없이 임의로 만든다 (creator_ + 임의 문자 10자)
select tests.authenticate_as('auto_handle');
select lives_ok($$ select public.complete_onboarding('creator', '하나', 'KR', array['ko'],
                     '{"age_14":true,"terms":true,"privacy":true,"overseas_transfer":true}', 'v1') $$, 'handle 없이 크리에이터 온보딩');
select matches((select handle from public.creator_profiles where profile_id = tests.uid('auto_handle')), '^creator_[0-9a-f]{10}$',
  '활동명과 상관없이 creator_ 뒤에 임의 문자가 붙은 handle 이 자동으로 생긴다');

select * from finish();
rollback;
