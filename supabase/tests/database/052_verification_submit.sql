-- 인증 배지 신청 (submit_verification)
begin;
select plan(10);
select tests.create_fixtures();

create temp table p as select tests.uid('org_u')::text || '/' || gen_random_uuid() || '.pdf' as path;
grant select on p to authenticated;

select tests.authenticate_as('owner_x');
select throws_ok($$ select public.submit_verification(tests.uid('org_u'), 'employee', '{business_registration}', array[(select path from p)]) $$,
  'P0001', 'NOT_FOUND', '다른 브랜드는 신청할 수 없다');
select throws_ok($$ insert into public.verification_requests (org_id, submitted_by, role_title, methods)
                   values (tests.uid('org_x'), tests.uid('owner_x'), 'employee', '{other_proof}') $$,
  '42501', null, '직접 insert 는 막힌다');

select tests.authenticate_as('owner_u');
select throws_ok($$ select public.submit_verification(tests.uid('org_u'), 'employee', '{domain_email}', '{}') $$,
  'P0001', 'VALIDATION_FAILED', '도메인 이메일은 아직 받지 않는다');
select throws_ok($$ select public.submit_verification(tests.uid('org_u'), 'employee', '{business_registration}', '{}') $$,
  'P0001', 'VALIDATION_FAILED', '사업자등록증은 파일이 필요');
select throws_ok($$ select public.submit_verification(tests.uid('org_u'), 'employee', '{business_registration}',
                     array[gen_random_uuid() || '/' || gen_random_uuid() || '.pdf']) $$,
  'P0001', 'VALIDATION_FAILED', '다른 브랜드 폴더의 파일 → 실패');
select throws_ok($$ select public.submit_verification(tests.uid('org_u'), 'employee', '{other_proof}', '{}', '  ') $$,
  'P0001', 'VALIDATION_FAILED', '기타 증빙은 설명이나 파일이 필요');
select lives_ok($$ select public.submit_verification(tests.uid('org_u'), 'employee', '{business_registration}', array[(select path from p)]) $$,
  'owner 가 사업자등록증으로 신청');
select is((select verification_status::text from public.organizations where id = tests.uid('org_u')), 'pending',
  '브랜드는 확인 중으로');
select throws_ok($$ select public.submit_verification(tests.uid('org_u'), 'employee', '{other_proof}', '{}', 'again') $$,
  'P0001', 'CONFLICT', '처리 중인 신청이 있으면 다시 낼 수 없다');

select tests.authenticate_as('owner_v');
select throws_ok($$ select public.submit_verification(tests.uid('org_v'), 'employee', '{other_proof}', '{}', 'x') $$,
  'P0001', 'INVALID_TRANSITION', '이미 인증된 브랜드는 신청할 수 없다');

select * from finish();
rollback;
