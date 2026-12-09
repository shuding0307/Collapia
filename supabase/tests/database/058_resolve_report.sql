-- 신고 처리 (resolve_report): 관리자만, 대상에 맞는 처리만, 처리하면 다시 못 바꾼다. 경고·정지·공고 숨김이 실제로 반영된다
begin;
select plan(19);
select tests.create_fixtures();

select tests.authenticate_as('creator_a');
create temp table r as select
  public.submit_report('job', tests.uid('job_single'), 'scam', null) as job_report,
  public.submit_report('user', tests.uid('creator_b'), 'inappropriate', null) as warn_report,
  public.submit_report('user', tests.uid('owner_x'), 'impersonation', null) as suspend_report,
  public.submit_report('user', tests.uid('owner_u'), 'other', '확인 부탁드려요') as dismiss_report;
grant select on r to authenticated;

select tests.authenticate_as('owner_v');
select throws_ok($$ select public.resolve_report((select job_report from r), 'dismiss', '메모') $$,
  'P0001', 'FORBIDDEN', '관리자가 아니면 처리할 수 없다');

select tests.authenticate_as('admin');
select throws_ok($$ select public.resolve_report((select job_report from r), 'hide_job', '  ') $$,
  'P0001', 'VALIDATION_FAILED', '메모는 필수');
select throws_ok($$ select public.resolve_report((select job_report from r), 'hide_review', '메모') $$,
  'P0001', 'INVALID_TRANSITION', '후기 신고가 아니면 후기 숨김 불가');
select throws_ok($$ select public.resolve_report((select dismiss_report from r), 'hide_job', '메모') $$,
  'P0001', 'INVALID_TRANSITION', '관련 공고가 없으면 공고 숨김 불가');
select throws_ok($$ select public.resolve_report((select suspend_report from r), 'suspend', '메모', 3) $$,
  'P0001', 'VALIDATION_FAILED', '정지 기간은 7일 · 30일 · 기간 없음');

-- 공고 숨김
select is(public.resolve_report((select job_report from r), 'hide_job', '외부 연락처가 적힌 공고라 숨겼어요.'),
  'resolved'::public.report_status, '공고 숨김 → 처리 완료');
select tests.as_postgres();
select isnt((select hidden_at from public.jobs where id = tests.uid('job_single')), null, '공고에 hidden_at');
select is((select outcome from public.reports where id = (select job_report from r)), 'hide_job', '처리 내용이 남는다');
select is((select count(*)::int from public.notifications where user_id = tests.uid('creator_a') and type = 'report.resolved'),
  1, '신고자에게 결과 알림');
select tests.authenticate_as('admin');
select throws_ok($$ select public.resolve_report((select job_report from r), 'dismiss', '메모') $$,
  'P0001', 'INVALID_TRANSITION', '처리한 신고는 다시 처리할 수 없다');

-- 경고
select public.resolve_report((select warn_report from r), 'warn', '부적절한 메시지로 경고했어요.');
select tests.as_postgres();
select is((select count(*)::int from public.user_warnings where profile_id = tests.uid('creator_b')), 1, '경고 기록');
select is((select count(*)::int from public.notifications where user_id = tests.uid('creator_b') and type = 'account.warned'),
  1, '대상에게 경고 알림');

-- 정지 (7일) → 쓰기 막힘 → 기간이 끝나면 예약 작업이 푼다
select tests.authenticate_as('admin');
select public.resolve_report((select suspend_report from r), 'suspend', '사칭이 확인돼 정지했어요.', 7);
select tests.as_postgres();
select is((select status::text from public.profiles where id = tests.uid('owner_x')), 'suspended', '정지됨');
select tests.authenticate_as('owner_x');
select throws_ok($$ select public.submit_report('job', tests.uid('job_single'), 'scam', null) $$,
  'P0001', 'FORBIDDEN', '정지된 계정은 쓰기가 막힌다');
select tests.as_postgres();
update public.profiles set suspended_until = now() - interval '1 minute' where id = tests.uid('owner_x');
select is(private.lift_expired_suspensions(), 1, '기간이 끝난 정지를 푼다');

-- 기각
select tests.authenticate_as('admin');
select is(public.resolve_report((select dismiss_report from r), 'dismiss', '확인 결과 문제가 없었어요.'),
  'dismissed'::public.report_status, '기각');
select tests.as_postgres();
select is((select count(*)::int from public.audit_logs where action like 'report.%'), 4, '모든 처리가 감사 로그에 남는다');

select tests.authenticate_as('admin');
select throws_ok($$ select * from public.report_subjects(array[(select job_report from r)]) $$,
  '42501', null, '대상 조회 함수는 service role 만');

-- 대화방 신고: 크리에이터가 신고하면 브랜드 쪽에서 말한 멤버가 대상
select tests.authenticate_as('owner_v');
create temp table conv as select (public.send_chat_request(tests.uid('org_v'), tests.uid('creator_b'), 'Hello') ->> 'conversationId')::uuid as id;
grant select on conv to authenticated;
select tests.authenticate_as('creator_b');
create temp table conv_report as select public.submit_report('conversation', (select id from conv), 'external_contact', null) as id;
select tests.as_postgres();
select is((select person_id from public.report_subjects(array[(select id from conv_report)])), tests.uid('owner_v'),
  '대화방 신고의 대상은 말을 건 브랜드 멤버');

select * from finish();
