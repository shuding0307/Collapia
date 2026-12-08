-- 인증 신청 처리 (review_verification)
begin;
select plan(16);
select tests.create_fixtures();

create temp table paths as select
  tests.uid('org_u')::text || '/' || gen_random_uuid() || '.pdf' as org_u,
  tests.uid('org_x')::text || '/' || gen_random_uuid() || '.pdf' as org_x;
grant select on paths to authenticated;

-- org_u: 사업자등록증 신청 → 승인
select tests.authenticate_as('owner_u');
create temp table req_u as select public.submit_verification(tests.uid('org_u'), 'employee', '{business_registration}', array[(select org_u from paths)]) as id;
grant select on req_u to authenticated;
select throws_ok($$ select public.review_verification((select id from req_u), 'approve') $$, 'P0001', 'FORBIDDEN',
  '관리자가 아니면 처리할 수 없다');

select tests.authenticate_as('admin');
select throws_ok($$ select public.review_verification((select id from req_u), 'revoke', 'x') $$, 'P0001', 'INVALID_TRANSITION',
  '자동 승인이 아닌 신청은 배지 취소 대상이 아니다');
select is(public.review_verification((select id from req_u), 'approve')::text, 'approved', '관리자 승인');
select tests.as_postgres();
select is((select verification_status::text || '/' || (verified_at is not null)::text from public.organizations where id = tests.uid('org_u')),
  'verified/true', '브랜드에 배지');
select is((select link from public.notifications where user_id = tests.uid('owner_u') and type = 'verification.approved'),
  '/brands/org-u', '신청자에게 승인 알림');
select tests.authenticate_as('admin');
select throws_ok($$ select public.review_verification((select id from req_u), 'reject', 'late') $$, 'P0001', 'INVALID_TRANSITION',
  '이미 처리한 신청은 다시 처리할 수 없다');

-- org_x: 기타 증빙 → 추가 자료 요청 → 다시 제출(같은 신청) → 반려 → 다시 신청
select tests.authenticate_as('owner_x');
create temp table req_x as select public.submit_verification(tests.uid('org_x'), 'employee', '{other_proof}', '{}', 'Contract') as id;
grant select on req_x to authenticated;
select tests.authenticate_as('admin');
select throws_ok($$ select public.review_verification((select id from req_x), 'request_info', ' ') $$, 'P0001', 'VALIDATION_FAILED',
  '추가 자료 요청은 내용이 필요');
select is(public.review_verification((select id from req_x), 'request_info', 'Please add the signed page')::text, 'needs_info',
  '추가 자료 요청');
select tests.authenticate_as('owner_x');
select is(public.submit_verification(tests.uid('org_x'), 'employee', '{business_registration}', array[(select org_x from paths)]),
  (select id from req_x), '다시 제출하면 같은 신청에 자료를 더한다');
select tests.as_postgres();
select is((select status::text || '/' || cardinality(evidence_paths) || '/' || array_length(methods, 1) from public.verification_requests where id = (select id from req_x)),
  'pending/1/2', '확인 중으로 돌아가고 방법·증빙이 더해진다');
select tests.authenticate_as('admin');
select is(public.review_verification((select id from req_x), 'reject', 'Document is unreadable')::text, 'rejected', '반려');
select tests.as_postgres();
select is((select verification_status::text from public.organizations where id = tests.uid('org_x')), 'rejected', '브랜드는 반려 상태');
select tests.authenticate_as('owner_x');
select lives_ok($$ select public.submit_verification(tests.uid('org_x'), 'employee', '{other_proof}', '{}', 'New proof') $$,
  '반려된 뒤에는 다시 신청할 수 있다');

-- 도메인 자동 승인(시뮬레이션) → 배지 취소
select tests.as_postgres();
update public.verification_requests set status = 'approved', approved_via = 'domain_auto' where id = (select id from req_u);
select tests.authenticate_as('admin');
select is(public.review_verification((select id from req_u), 'revoke', 'Domain belongs to another company')::text, 'revoked', '배지 취소');
select tests.as_postgres();
select is((select verification_status::text from public.organizations where id = tests.uid('org_u')), 'unverified',
  '배지 취소하면 미인증으로');
select is((select count(*)::int from public.audit_logs where target_id in ((select id from req_u), (select id from req_x))), 4, '성공한 처리 4건(승인·추가 자료 요청·반려·배지 취소)만 기록');

select * from finish();
rollback;
