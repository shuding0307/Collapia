-- 신고된 지원의 샘플 보기 (view_reported_sample): 협업 분쟁이 접수된 지원의 샘플만, 관리자가 사유를 적어야, 열 때마다 기록, 시간당 20회
begin;
select plan(12);
select tests.create_fixtures();

create temp table app as select tests.apply_canvas_as_creator_a() as id;
grant select on app to authenticated, anon;

select tests.authenticate_as('owner_u');
select public.save_brand_identity(tests.uid('org_u'), 'individual', 'Unverified Brand', '010-0000-0000');
select public.change_application_status((select id from app), 'selected');
select tests.as_postgres();
create temp table collab as select id from public.collaborations where application_id = (select id from app);
grant select on collab to authenticated;

select tests.authenticate_as('creator_a');
create temp table dispute as select public.submit_report('collaboration', (select id from collab), 'content_misuse', '허락 없이 영상이 쓰였어요') as id;
create temp table plain as select public.submit_report('user', tests.uid('owner_u'), 'other', '확인 부탁드려요') as id;
grant select on dispute, plain to authenticated;

select tests.authenticate_as('owner_v');
select throws_ok($$ select * from public.view_reported_sample((select id from dispute), '확인') $$, 'P0001', 'FORBIDDEN', '관리자가 아니면 못 연다');

select tests.authenticate_as('admin');
select throws_ok($$ select * from public.view_reported_sample((select id from dispute), '  ') $$, 'P0001', 'VALIDATION_FAILED', '사유가 필요');
select throws_ok($$ select * from public.view_reported_sample((select id from plain), '확인') $$, 'P0001', 'NOT_FOUND', '분쟁이 아닌 신고는 못 연다');
select throws_ok($$ select * from public.view_reported_sample(gen_random_uuid(), '확인') $$, 'P0001', 'NOT_FOUND', '없는 신고');
select is((select count(*)::int from public.view_reported_sample((select id from dispute), '콘텐츠 무단 사용 확인')), 1, '샘플 링크가 열린다');
select tests.as_postgres();
select is((select detail ->> 'reason' from public.audit_logs where action = 'report.view_sample'), '콘텐츠 무단 사용 확인', '사유가 감사 로그에 남는다');
select is((select detail ->> 'application_id' from public.audit_logs where action = 'report.view_sample'), (select id::text from app), '어떤 지원인지도 남는다');

-- 평소에는 관리자도 샘플을 직접 못 읽는다 (브랜드 멤버·지원자만)
select tests.authenticate_as('admin');
select is((select count(*)::int from public.application_samples), 0, '관리자는 샘플 테이블을 직접 못 읽는다');

-- 화면용 함수는 service role 만
select throws_ok($$ select * from public.report_has_sample(array[(select id from dispute)]) $$, '42501', null, '샘플 유무 함수는 service role 만');
select tests.as_postgres();
select is((select count(*)::int from public.report_has_sample(array[(select id from dispute), (select id from plain)])), 1, '분쟁 신고에만 샘플이 있다');

-- 시간당 20회
insert into public.audit_logs (actor_id, action, target_type, target_id)
select tests.uid('admin'), 'report.view_sample', 'report', gen_random_uuid() from generate_series(1, 19);
select tests.authenticate_as('admin');
select throws_ok($$ select * from public.view_reported_sample((select id from dispute), '또 확인') $$, 'P0001', 'RATE_LIMITED', '시간당 20회를 넘으면 막는다');
select tests.as_postgres();
select is((select count(*)::int from public.audit_logs where action = 'report.view_sample'), 20, '막힌 시도는 기록하지 않는다');

select * from finish();
