-- 관리자 MFA: MFA 를 마친 세션(aal2)만 관리자로 취급한다. 마치지 않은 관리자는 일반 사용자와 같고, 자기 관리자 행은 읽는다
begin;
select plan(8);
select tests.create_fixtures();

select tests.authenticate_as('admin');
select is(private.is_admin(), true, 'aal2 관리자는 관리자');
select isnt((select count(*)::int from public.admins where profile_id <> tests.uid('admin')) + 1, 1, 'aal2 관리자는 다른 관리자 행도 읽는다 (로컬 시드 관리자 포함)');

select tests.authenticate_as_aal1('admin');
select is(private.is_admin(), false, 'aal1 관리자는 관리자가 아니다');
select is((select count(*)::int from public.admins where profile_id = tests.uid('admin')), 1, '그래도 자기 관리자 행은 읽는다 (MFA 화면으로 보내기 위해)');
select throws_ok($$ select public.moderate_user(tests.uid('creator_a'), 'warn', '메모') $$, 'P0001', 'FORBIDDEN', 'aal1 관리자는 회원 처리를 못 한다');
select throws_ok($$ select * from public.reveal_user_contact(tests.uid('creator_a'), '확인') $$, 'P0001', 'FORBIDDEN', 'aal1 관리자는 연락처를 못 연다');
select throws_ok($$ select public.admin_stats(current_date - 1, current_date) $$, 'P0001', 'FORBIDDEN', 'aal1 관리자는 통계를 못 본다');

select tests.authenticate_as('owner_v');
select is((select count(*)::int from public.admins), 0, '일반 사용자는 관리자 행을 못 읽는다');

select * from finish();
