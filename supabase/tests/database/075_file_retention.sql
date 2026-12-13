-- 보관 기간 정리: 공고가 닫히면 샘플 삭제 예정, 예정일이 지나면 링크 기록 삭제 + 알림, 파일 정리 대상(웜업 사진·증빙·연결 안 된 업로드)과 끝낸 표시, service role 전용
begin;
select plan(14);
select tests.create_fixtures();

create temp table app as select tests.apply_canvas_as_creator_a() as id;
grant select on app to authenticated;

-- 1) 공고가 닫히면 샘플 링크에 삭제 예정일 (선정 전이라 30일)
select is((select delete_after from public.application_samples where application_id = (select id from app)), null, '지원 직후에는 삭제 예정이 없다');
update public.jobs set status = 'closed', closed_at = now() where id = tests.uid('job_canvas');
select is((select delete_after > now() + interval '29 days' and delete_after < now() + interval '31 days' from public.application_samples where application_id = (select id from app)), true, '선정 안 된 지원은 30일 뒤');

-- 2) 예정일이 지나면 지우고 크리에이터에게 알린다
update public.application_samples set delete_after = now() - interval '1 minute' where application_id = (select id from app);
select is(private.purge_sample_links(), 1, '예정일이 지난 링크 기록 1건 삭제');
select is((select count(*)::int from public.application_samples where application_id = (select id from app)), 0, '링크 기록이 없다');
select is((select count(*)::int from public.notifications where user_id = tests.uid('creator_a') and type = 'application.sample_purged'), 1, '크리에이터에게 알림');
select is(private.purge_sample_links(), 0, '다시 돌려도 더 지울 게 없다');

-- 3) 파일 정리 대상: 인증 증빙 (결정 90일 뒤), 웜업 사진 (협업 종료 90일 뒤)
insert into public.verification_requests (org_id, submitted_by, role_title, methods, evidence_paths, status, updated_at)
values (tests.uid('org_v'), tests.uid('owner_v'), 'employee', array['business_registration']::public.verification_method[],
        array[tests.uid('org_v') || '/old.pdf'], 'approved', now() - interval '91 days'),
       (tests.uid('org_u'), tests.uid('owner_u'), 'employee', array['business_registration']::public.verification_method[],
        array[tests.uid('org_u') || '/new.pdf'], 'approved', now() - interval '10 days');
select is((select count(*)::int from public.due_file_cleanups() where kind = 'evidence'), 1, '90일이 지난 증빙만 대상');
select is((select bucket from public.due_file_cleanups() where kind = 'evidence'), 'verification', '증빙 버킷');
select public.finish_file_cleanup('evidence', (select ref_id from public.due_file_cleanups() where kind = 'evidence'));
select is((select count(*)::int from public.due_file_cleanups() where kind = 'evidence'), 0, '끝낸 증빙은 다시 안 나온다');

update public.applications set status = 'withdrawn' where id = (select id from app);
-- 협업 종료 90일 지난 웜업 사진
insert into public.collaborations (application_id, job_id, org_id, creator_id, kind, stage, activated_at, ended_at, photos_delete_after)
select (select id from app), tests.uid('job_canvas'), tests.uid('org_u'), tests.uid('creator_a'), 'single', 'ended', now() - interval '100 days', now() - interval '91 days', now() - interval '1 day';
select is((select count(*)::int from public.due_file_cleanups() where kind = 'warmup'), 1, '90일이 지난 웜업 사진 협업이 대상');
select public.finish_file_cleanup('warmup', (select ref_id from public.due_file_cleanups() where kind = 'warmup'));
select is((select photos_delete_after from public.collaborations where application_id = (select id from app)), null, '끝낸 협업은 예정이 지워진다');

-- 4) 연결 안 된 업로드: 24시간이 지났고 어디에도 안 걸린 파일만
update public.profiles set avatar_path = tests.uid('creator_a') || '/linked.webp' where id = tests.uid('creator_a');
insert into storage.objects (bucket_id, name, created_at) values
  ('avatars', tests.uid('creator_a') || '/linked.webp', now() - interval '3 days'),
  ('avatars', tests.uid('creator_a') || '/orphan.webp', now() - interval '3 days'),
  ('avatars', tests.uid('creator_b') || '/fresh.webp', now() - interval '1 hour');
select is((select array_agg(name) from public.orphan_storage_objects()), array[tests.uid('creator_a') || '/orphan.webp'], '연결 안 된 오래된 파일만 나온다');

-- 5) 권한: service role 전용
select tests.authenticate_as('admin');
select throws_ok($$ select * from public.due_file_cleanups() $$, '42501', null, '관리자도 직접 못 부른다');
select throws_ok($$ select * from public.orphan_storage_objects() $$, '42501', null, '연결 안 된 업로드 목록도 service role 만');

select * from finish();
