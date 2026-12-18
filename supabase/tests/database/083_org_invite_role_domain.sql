-- 초대 역할 선택 · 인증 도메인 확인 · 도메인 없을 때 owner 만 수락 (2026-12-18)
begin;
select plan(8);
select tests.create_fixtures();
select tests.create_user('joiner');
select tests.create_user('adm_u');
update public.profiles set display_name = 'Lee', account_type = 'company', onboarded_at = now() where id = tests.uid('joiner');
update public.profiles set display_name = 'Adm', account_type = 'company', onboarded_at = now() where id = tests.uid('adm_u');
insert into public.org_members (org_id, profile_id, role, role_title, status, accepted_at)
values (tests.uid('org_u'), tests.uid('adm_u'), 'admin', 'employee', 'active', now());

-- 인증 도메인이 있는 브랜드: 다른 도메인 이메일은 사원 요청을 못 넣는다
update public.organizations set verified_domain = 'acme.com' where id = tests.uid('org_v');
select throws_ok($$ insert into public.org_members (org_id, profile_id, role, role_title, status)
  values (tests.uid('org_v'), tests.uid('joiner'), 'manager', 'employee', 'requested') $$, 'P0001', 'FORBIDDEN', '다른 도메인 이메일은 사원 요청 불가');
update public.organizations set verified_domain = 'test.local' where id = tests.uid('org_v');
select lives_ok($$ insert into public.org_members (org_id, profile_id, role, role_title, status)
  values (tests.uid('org_v'), tests.uid('joiner'), 'manager', 'employee', 'requested') $$, '같은 도메인이면 요청 가능');
-- 외부 담당 매니저 연결 요청은 도메인과 상관없다
update public.organizations set verified_domain = 'acme.com' where id = tests.uid('org_v');
select lives_ok($$ insert into public.org_members (org_id, profile_id, role, role_title, status)
  values (tests.uid('org_v'), tests.uid('manager_req'), 'manager', 'external_manager', 'requested') $$, '외부 매니저는 도메인 확인 없음');

-- 도메인이 없는 브랜드: 사원 요청은 owner 만 수락, admin 은 못 한다
insert into public.org_members (org_id, profile_id, role, role_title, status)
values (tests.uid('org_u'), tests.uid('joiner'), 'manager', 'employee', 'requested');
select tests.authenticate_as('adm_u');
select throws_ok($$ select public.accept_member(tests.uid('org_u'), tests.uid('joiner')) $$, 'P0001', 'FORBIDDEN', '도메인 없으면 admin 은 사원 요청을 수락 못 한다');
select tests.authenticate_as('owner_u');
select lives_ok($$ select public.accept_member(tests.uid('org_u'), tests.uid('joiner')) $$, 'owner 는 수락');
-- 외부 매니저 요청은 admin 도 수락 (기존 동작)
select tests.authenticate_as('adm_u');
select lives_ok($$ select public.accept_member(tests.uid('org_u'), tests.uid('manager_req')) $$, '외부 매니저 요청은 admin 도 수락');

-- 초대 역할: 사원으로 초대하면 사원으로 들어온다
select tests.authenticate_as('owner_x');
insert into public.org_invites (org_id, email, invited_by, role_title)
values (tests.uid('org_x'), 'joiner@test.local', tests.uid('owner_x'), 'employee');
select tests.authenticate_as('joiner');
select lives_ok($$ select public.accept_org_invite((select id from public.org_invites where org_id = tests.uid('org_x')), true) $$, '사원 초대 수락');
select is((select role_title::text from public.org_members where org_id = tests.uid('org_x') and profile_id = tests.uid('joiner')), 'employee', '초대한 역할(사원)로 들어온다');

select * from finish();
rollback;
