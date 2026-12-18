-- 회사 가입에서 기존 브랜드에 합류: 요청만 남고, 그 브랜드 owner 가 수락해야 사원(manager · employee)이 된다
begin;
select plan(9);
select tests.create_fixtures();
select tests.create_user('joiner');
select tests.create_user('joiner2');

select tests.authenticate_as('joiner');
select lives_ok($$ select public.complete_onboarding('company', 'Lee', 'KR', array['ko'],
                     '{"age_14":true,"terms":true,"privacy":true,"overseas_transfer":true}', 'v1',
                     p_org_join_id => tests.uid('org_u')) $$, '기존 브랜드에 합류 요청');
select is((select role::text || '/' || role_title::text || '/' || status::text from public.org_members
           where org_id = tests.uid('org_u') and profile_id = tests.uid('joiner')), 'manager/employee/requested',
  '수락 전에는 requested 상태의 사원');
select is((select count(*)::int from public.organizations where created_by = tests.uid('joiner')), 0, '새 브랜드는 만들어지지 않는다');
select ok(not private.is_org_member(tests.uid('org_u')), '수락 전에는 브랜드 권한이 없다');

select tests.authenticate_as('owner_u');
select is((select count(*)::int from public.notifications where user_id = tests.uid('owner_u') and type = 'member.requested' and payload ->> 'name' = 'Lee'), 1, '요청이 들어오면 owner 에게 알림이 간다');
select is((select link from public.notifications where user_id = tests.uid('owner_u') and type = 'member.requested' and payload ->> 'name' = 'Lee'),
  '/studio/brands/' || tests.uid('org_u') || '/managers', '알림은 구성원 관리 화면으로 연결된다');
select lives_ok($$ select public.accept_member(tests.uid('org_u'), tests.uid('joiner')) $$, 'owner 가 수락');
select is((select status::text from public.org_members where org_id = tests.uid('org_u') and profile_id = tests.uid('joiner')), 'active', '수락하면 active');

select tests.authenticate_as('joiner2');
select throws_ok($$ select public.complete_onboarding('company', 'Park', 'KR', array['ko'],
                     '{"age_14":true,"terms":true,"privacy":true,"overseas_transfer":true}', 'v1',
                     p_org_join_id => gen_random_uuid()) $$, 'P0001', 'NOT_FOUND', '없는 브랜드에는 합류할 수 없다');

select * from finish();
rollback;
