-- 브랜드 신원정보 · 조건 확인 · 조건 변경 · 만료 (ADR-0021)
begin;
select plan(29);
select tests.create_fixtures();

-- creator_a → 단건 공고(org_v), creator_b → 단건 공고(만료용) · 캔버스 공고(거절용)
create function pg_temp.apply_as(name text, job uuid, samples text[], answers jsonb)
returns uuid
language plpgsql
as $$
declare
  application_id uuid;
begin
  perform tests.authenticate_as(name);
  application_id := public.apply_to_job(job, '{}', samples, answers, 'Hi');
  perform tests.as_postgres();
  return application_id;
end;
$$;

create temp table app_a as select pg_temp.apply_as('creator_a', tests.uid('job_single'), '{}', '[]') as id;
create temp table app_b_single as select pg_temp.apply_as('creator_b', tests.uid('job_single'), '{}', '[]') as id;
create temp table app_b_canvas as select pg_temp.apply_as(
  'creator_b', tests.uid('job_canvas'), array['https://drive.google.com/file/d/sample-b/view'],
  jsonb_build_array(jsonb_build_object('questionId', tests.uid('q_dedicated'), 'value', true))
) as id;
grant select on app_a, app_b_single, app_b_canvas to authenticated, anon;

-- 신원정보: 없으면 선정 불가, 그 브랜드 멤버만 저장
select tests.authenticate_as('owner_v');
select throws_ok($$ select public.change_application_status((select id from app_a), 'selected') $$, 'P0001', 'VALIDATION_FAILED',
  '신원정보 없이 선정 → 실패');
select tests.authenticate_as('owner_x');
select throws_ok($$ select public.save_brand_identity(tests.uid('org_v'), 'individual', 'Hacker', '010') $$, 'P0001', 'NOT_FOUND',
  '다른 브랜드의 신원정보 저장 → 실패');
select tests.authenticate_as('manager_v');
select throws_ok($$ select public.save_brand_identity(tests.uid('org_v'), 'business', 'Verified Brand Inc.', '02-000-0000',
                     'Kim', 'Seoul', '12345') $$, 'P0001', 'VALIDATION_FAILED', '사업자등록번호 형식이 틀리면 실패');
select lives_ok($$ select public.save_brand_identity(tests.uid('org_v'), 'business', ' Verified Brand Inc. ', '02-000-0000',
                    'Kim', 'Seoul', '123-45-67890') $$, '매니저도 신원정보 저장');
select is((select name from public.brand_identities where org_id = tests.uid('org_v')), 'Verified Brand Inc.', '앞뒤 공백을 지우고 저장');
select tests.authenticate_as('creator_a');
select is_empty($$ select 1 from public.brand_identities $$, '크리에이터는 신원정보 표를 직접 볼 수 없다');

-- 선정 → 조건 확인 단계 + 공고 값 조건서 + 신원정보 스냅샷
select tests.authenticate_as('owner_v');
select lives_ok($$ select public.change_application_status((select id from app_a), 'selected') $$, '신원정보가 있으면 선정');
select tests.as_postgres();
create temp table collab_a as select id from public.collaborations where application_id = (select id from app_a);
grant select on collab_a to authenticated, anon;
select is((select stage::text || '/' || (activated_at is null)::text from public.collaborations where id = (select id from collab_a)),
  'agreement/true', '단건 협업도 조건 확인에서 시작');
select is((select (terms ->> 'pay_amount') || '/' || (terms ->> 'currency') || '/' || (brand_identity ->> 'registration_number')
           from public.collaboration_agreements where collaboration_id = (select id from collab_a)),
  '100000/KRW/123-45-67890', '조건서에 공고 값과 신원정보가 들어감');
select is((select link from public.notifications where user_id = tests.uid('creator_a') and type = 'agreement.requested'),
  '/me/collaborations/' || (select id from collab_a), '크리에이터에게 조건 확인 요청 알림');

-- 조건서는 당사자만
select tests.authenticate_as('creator_b');
select is_empty($$ select 1 from public.collaboration_agreements where collaboration_id = (select id from collab_a) $$,
  '다른 크리에이터는 남의 조건서 조회 → 0건');
select tests.authenticate_as('owner_x');
select is_empty($$ select 1 from public.collaboration_agreements $$, '다른 브랜드는 조건서 조회 → 0건');

-- 동의는 크리에이터만, 동의 전에는 변경안을 낼 수 없다
select tests.authenticate_as('owner_v');
select throws_ok($$ select public.accept_agreement((select id from public.collaboration_agreements
                      where collaboration_id = (select id from collab_a))) $$, 'P0001', 'NOT_FOUND', '브랜드가 대신 동의 → 실패');
select tests.authenticate_as('creator_a');
select throws_ok($$ select public.propose_agreement_change((select id from collab_a), 'fixed', 150000, 1, 30, 'organic', false, null, 'More')
                 $$, 'P0001', 'INVALID_TRANSITION', '동의 전에 변경안 → 실패');
select is(public.accept_agreement((select id from public.collaboration_agreements
            where collaboration_id = (select id from collab_a)))::text, 'active', '동의하면 단건은 활동 중');

-- 변경안: 바뀐 게 없으면 실패, 하나씩만, 제안한 쪽은 응답할 수 없다
select tests.authenticate_as('owner_v');
select throws_ok($$ select public.propose_agreement_change((select id from collab_a), 'fixed', 100000, 1, 30, 'organic', false, null, 'Same')
                 $$, 'P0001', 'VALIDATION_FAILED', '바뀐 조건이 없는 변경안 → 실패');
select lives_ok($$ select public.propose_agreement_change((select id from collab_a), 'fixed', 80000, 1, 30, 'organic', false, null, 'Budget cut')
                $$, '브랜드 변경안');
select throws_ok($$ select public.propose_agreement_change((select id from collab_a), 'fixed', 90000, 1, 30, 'organic', false, null, 'Again')
                 $$, 'P0001', 'CONFLICT', '응답 대기 중에 또 제안 → 실패');
select throws_ok($$ select public.respond_agreement_change((select id from public.collaboration_agreements
                      where collaboration_id = (select id from collab_a) and status = 'pending'), true) $$,
  'P0001', 'INVALID_TRANSITION', '제안한 쪽이 스스로 동의 → 실패');

-- 거절하면 지금 조건 그대로, 같은 내용은 7일 동안 다시 못 냄, 다른 내용은 바로 가능, 거두기
select tests.authenticate_as('creator_a');
select is(public.respond_agreement_change((select id from public.collaboration_agreements
            where collaboration_id = (select id from collab_a) and status = 'pending'), false), 1, '거절 → 버전 1 그대로');
select tests.authenticate_as('owner_v');
select throws_ok($$ select public.propose_agreement_change((select id from collab_a), 'fixed', 80000, 1, 30, 'organic', false, null, 'Retry')
                 $$, 'P0001', 'CONFLICT', '거절당한 같은 내용 다시 제안 → 실패');
select lives_ok($$ select public.withdraw_agreement_change(public.propose_agreement_change(
                    (select id from collab_a), 'fixed', 85000, 1, 30, 'organic', false, null, 'New offer')) $$,
  '다른 내용은 바로 제안하고 거둘 수 있다');

-- 크리에이터 변경안 → 브랜드 동의 → 버전 2
select tests.authenticate_as('creator_a');
select lives_ok($$ select public.propose_agreement_change((select id from collab_a), 'fixed', 100000, 2, 30, 'organic', false, null, 'Two cuts')
                $$, '크리에이터 변경안');
select tests.authenticate_as('manager_v');
select is(public.respond_agreement_change((select id from public.collaboration_agreements
            where collaboration_id = (select id from collab_a) and status = 'pending'), true), 2, '동의 → 버전 2');
select is((select terms ->> 'video_count' from public.collaboration_agreements
           where collaboration_id = (select id from collab_a) and version = 2), '2', '새 조건서에 바뀐 값');

-- 거절: 협업 종료, 지원 상태는 선정 그대로
select tests.authenticate_as('owner_u');
select public.save_brand_identity(tests.uid('org_u'), 'individual', 'Unverified Brand', '010-0000-0000');
select public.change_application_status((select id from app_b_canvas), 'selected');
select tests.authenticate_as('creator_b');
select lives_ok($$ select public.decline_agreement((select a.id from public.collaboration_agreements a
                    join public.collaborations c on c.id = a.collaboration_id
                    where c.application_id = (select id from app_b_canvas))) $$, '조건 거절');
select tests.as_postgres();
select is((select c.stage::text || '/' || c.end_reason::text || '/' || a.status::text
           from public.collaborations c join public.applications a on a.id = c.application_id
           where c.application_id = (select id from app_b_canvas)),
  'ended/agreement_declined/selected', '거절 → 협업 종료, 지원은 선정 그대로');

-- 만료: 기한이 지나면 동의할 수 없고, 예약 작업이 협업을 끝낸다
select tests.authenticate_as('owner_v');
select public.change_application_status((select id from app_b_single), 'selected');
select tests.as_postgres();
update public.collaboration_agreements set expires_at = now() - interval '1 minute'
where collaboration_id = (select id from public.collaborations where application_id = (select id from app_b_single));
select tests.authenticate_as('creator_b');
select throws_ok($$ select public.accept_agreement((select a.id from public.collaboration_agreements a
                     join public.collaborations c on c.id = a.collaboration_id
                     where c.application_id = (select id from app_b_single))) $$,
  'P0001', 'INVALID_TRANSITION', '기한 지난 조건서 동의 → 실패');
select tests.as_postgres();
select private.expire_agreements();
select is((select stage::text || '/' || end_reason::text from public.collaborations where application_id = (select id from app_b_single)),
  'ended/agreement_expired', '만료 → 협업 종료 (agreement_expired)');

select * from finish();
rollback;
