-- 회원 관리 (moderate_user · reveal_user_contact): 관리자만, 상태에 맞는 처리만, 사유 필수, 알림과 감사 로그
begin;
select plan(25);
select tests.create_fixtures();

select tests.authenticate_as('owner_v');
select throws_ok($$ select public.moderate_user(tests.uid('creator_a'), 'warn', '메모') $$, 'P0001', 'FORBIDDEN', '관리자가 아니면 처리할 수 없다');
select throws_ok($$ select * from public.reveal_user_contact(tests.uid('creator_a'), '문의') $$, 'P0001', 'FORBIDDEN', '관리자가 아니면 연락처를 못 본다');

select tests.authenticate_as('admin');
select throws_ok($$ select public.moderate_user(tests.uid('creator_a'), 'warn', '  ') $$, 'P0001', 'VALIDATION_FAILED', '경고는 사유가 필요');
select throws_ok($$ select public.moderate_user(tests.uid('creator_a'), 'suspend', '메모', 3) $$, 'P0001', 'VALIDATION_FAILED', '정지 기간은 7일 · 30일 · 기간 없음');
select throws_ok($$ select public.moderate_user(tests.uid('creator_a'), 'unsuspend') $$, 'P0001', 'INVALID_TRANSITION', '정지가 아니면 해제 불가');
select throws_ok($$ select public.moderate_user(tests.uid('admin'), 'warn', '메모') $$, 'P0001', 'INVALID_TRANSITION', '관리자 계정은 처리하지 않는다');
select throws_ok($$ select public.moderate_user(gen_random_uuid(), 'warn', '메모') $$, 'P0001', 'NOT_FOUND', '없는 회원');
select throws_ok($$ select public.moderate_user(tests.uid('creator_a'), 'revoke_verification', '메모') $$, 'P0001', 'INVALID_TRANSITION', '인증된 브랜드가 없으면 취소 불가');

-- 경고
select lives_ok($$ select public.moderate_user(tests.uid('creator_a'), 'warn', '부적절한 메시지') $$, '경고');
select tests.as_postgres();
select is((select count(*)::int from public.user_warnings where profile_id = tests.uid('creator_a')), 1, '경고 기록');
select is((select payload ->> 'note' from public.notifications where user_id = tests.uid('creator_a') and type = 'account.warned'),
  '부적절한 메시지', '경고 사유가 알림으로 간다');

-- 정지 → 쓰기 막힘 → 해제
select tests.authenticate_as('admin');
select lives_ok($$ select public.moderate_user(tests.uid('creator_a'), 'suspend', '반복 위반', 7) $$, '정지');
select tests.as_postgres();
select is((select status::text from public.profiles where id = tests.uid('creator_a')), 'suspended', '정지됨');
select isnt((select suspended_until from public.profiles where id = tests.uid('creator_a')), null, '끝나는 시각이 있다');
select tests.authenticate_as('admin');
select throws_ok($$ select public.moderate_user(tests.uid('creator_a'), 'warn', '또') $$, 'P0001', 'INVALID_TRANSITION', '정지된 회원은 경고하지 않는다');
select lives_ok($$ select public.moderate_user(tests.uid('creator_a'), 'unsuspend') $$, '정지 해제');
select tests.as_postgres();
select is((select status::text from public.profiles where id = tests.uid('creator_a')), 'active', '다시 정상');

-- 인증 취소: 그 회원이 속한 인증된 브랜드의 배지를 취소한다
update public.organizations set verification_status = 'verified', verified_at = now() where id = tests.uid('org_v');
select tests.authenticate_as('admin');
select lives_ok($$ select public.moderate_user(tests.uid('owner_v'), 'revoke_verification', '서류가 사실과 달라요') $$, '인증 취소');
select tests.as_postgres();
select is((select verification_status::text from public.organizations where id = tests.uid('org_v')), 'unverified', '브랜드가 미인증으로');
select is((select count(*)::int from public.notifications where user_id = tests.uid('owner_v') and type = 'verification.revoked'), 1, '회원에게 알림');
select is((select count(*)::int from public.audit_logs where action like 'user.%'), 4, '모든 처리가 감사 로그에 남는다');

-- 연락처 열람
select tests.authenticate_as('admin');
select throws_ok($$ select * from public.reveal_user_contact(tests.uid('creator_b'), '  ') $$, 'P0001', 'VALIDATION_FAILED', '사유가 필요');
select isnt((select email from public.reveal_user_contact(tests.uid('creator_b'), '환불 문의 확인')), null, '이메일이 열린다');
select tests.as_postgres();
select is((select count(*)::int from public.contact_reveal_logs where target_profile_id = tests.uid('creator_b')), 1, '열람 기록이 남는다');

-- 관리자당 시간당 20회
insert into public.contact_reveal_logs (admin_id, target_profile_id, reason)
select tests.uid('admin'), tests.uid('creator_b'), '확인' from generate_series(1, 19);
select tests.authenticate_as('admin');
select throws_ok($$ select * from public.reveal_user_contact(tests.uid('creator_b'), '또 확인') $$, 'P0001', 'RATE_LIMITED', '시간당 20회를 넘으면 막는다');

select * from finish();
