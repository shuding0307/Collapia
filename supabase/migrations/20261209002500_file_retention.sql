-- 보관 기간이 지난 파일·기록 정리 (policy/content-and-retention.md 보관 기간, API 4-1 예약 작업).
--   1. 공고가 마감되면 그 공고 지원의 샘플 링크 기록에 삭제 예정일을 건다 (선정 안 된 지원 30일, 선정된 지원 90일)
--   2. purge_sample_links(): 삭제 예정일이 지난 샘플 링크 기록을 지우고 크리에이터에게 "드라이브 파일을 지워도 돼요"를 알린다 (pg_cron 매일)
--   3. 파일 정리용 service role 함수: 웜업 인증 사진(협업 종료 90일 뒤), 인증 증빙(결정 90일 뒤), 24시간 넘게 연결 안 된 업로드.
--      실제 파일 삭제는 Storage API 로 해야 해서 앱 서버(/api/cron/cleanup-files)가 이 함수들로 대상을 받아 지운다.

-- 1) 공고가 닫히면(직접 마감 · 마감일 · 정원 충족) 아직 삭제 예정이 없는 샘플 링크에 삭제 예정일을 건다
create function private.schedule_sample_purge()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.application_samples s
  set delete_after = now() + case when a.status = 'selected' then interval '90 days' else interval '30 days' end
  from public.applications a
  where a.job_id = new.id and s.application_id = a.id and s.delete_after is null;
  return null;
end;
$$;

create trigger jobs_schedule_sample_purge
  after update of status on public.jobs
  for each row
  when (old.status = 'open' and new.status in ('closed', 'filled'))
  execute function private.schedule_sample_purge();

-- 2) 삭제 예정일이 지난 샘플 링크 기록을 지우고 크리에이터에게 알린다 (지원마다 한 번)
create function private.purge_sample_links()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  purged integer;
  app record;
begin
  create temporary table if not exists purged_samples (application_id uuid) on commit drop;
  truncate purged_samples;
  with due as (
    delete from public.application_samples where delete_after is not null and delete_after <= now() returning application_id
  )
  insert into purged_samples select application_id from due;
  get diagnostics purged = row_count;

  for app in
    select distinct a.id, a.creator_id, a.job_id
    from purged_samples p join public.applications a on a.id = p.application_id
  loop
    perform private.notify(array[app.creator_id], 'application.sample_purged', '/me/applications',
      jsonb_build_object('job_id', app.job_id, 'application_id', app.id));
  end loop;
  return purged;
end;
$$;

revoke execute on function private.purge_sample_links() from public;

select cron.schedule('purge-sample-links', '50 18 * * *', 'select private.purge_sample_links()');

-- 3) 파일 정리: 지울 파일 목록과 끝낸 표시. service role(앱 서버) 전용
create function public.due_file_cleanups()
returns table (kind text, ref_id uuid, bucket text, paths text[])
language sql
stable
security definer
set search_path = ''
as $$
  -- 협업이 끝나고 90일이 지난 웜업 인증 사진
  select 'warmup'::text, c.id, 'warmup-proofs'::text,
         coalesce((select array_agg(p) from public.collaboration_steps st, unnest(st.photo_paths) p where st.collaboration_id = c.id), '{}')
  from public.collaborations c
  where c.photos_delete_after is not null and c.photos_delete_after <= now()
  union all
  -- 승인·반려·취소로 결정된 지 90일이 지난 인증 증빙
  select 'evidence'::text, r.id, 'verification'::text, r.evidence_paths
  from public.verification_requests r
  where r.status in ('approved', 'rejected', 'revoked')
    and r.updated_at <= now() - interval '90 days'
    and cardinality(r.evidence_paths) > 0;
$$;

-- 파일을 지운 뒤 DB 의 경로 목록을 비운다 (파일 삭제에 실패하면 부르지 않아서 다음에 다시 시도한다)
create function public.finish_file_cleanup(p_kind text, p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_kind = 'warmup' then
    update public.collaboration_steps set photo_paths = '{}' where collaboration_id = p_id;
    update public.collaborations set photos_delete_after = null where id = p_id;
  elsif p_kind = 'evidence' then
    update public.verification_requests set evidence_paths = '{}' where id = p_id;
  else
    raise exception 'VALIDATION_FAILED';
  end if;
end;
$$;

-- 올라갔지만 어떤 프로필·브랜드·인증 신청·메시지·의견·웜업 제출에도 연결되지 않은 채 p_min_age 가 지난 파일 (최대 p_limit 개)
create function public.orphan_storage_objects(p_min_age interval default '24 hours', p_limit integer default 500)
returns table (bucket_id text, name text)
language sql
stable
security definer
set search_path = ''
as $$
  select o.bucket_id, o.name
  from storage.objects o
  where o.bucket_id in ('avatars', 'verification', 'chat-attachments', 'feedback-attachments', 'warmup-proofs')
    and o.created_at <= now() - p_min_age
    and not case o.bucket_id
      when 'avatars' then
        exists (select 1 from public.profiles where avatar_path = o.name)
        or exists (select 1 from public.organizations where logo_path = o.name or cover_path = o.name)
      when 'verification' then exists (select 1 from public.verification_requests where o.name = any (evidence_paths))
      when 'chat-attachments' then
        exists (select 1 from public.messages where attachments @> jsonb_build_array(jsonb_build_object('path', o.name)))
      when 'feedback-attachments' then exists (select 1 from public.service_feedback where o.name = any (screenshot_paths))
      when 'warmup-proofs' then exists (select 1 from public.collaboration_steps where o.name = any (photo_paths))
      else true
    end
  order by o.created_at
  limit greatest(p_limit, 1);
$$;
