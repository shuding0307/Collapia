-- 공고의 지원 수·선정 수를 jobs 컬럼으로 둔다. 지원서 행은 RLS 로 막혀 있어서 지금까지는 앱이 service role 로 행을 읽어 셌다 (readJobs TODO).
-- applications 트리거가 고치고, 사용자는 이 컬럼을 고칠 수 없다 (update 는 컬럼 권한만). 숫자만 있고 지원자 정보는 없다.
-- 지원 수는 취소·만료된 지원을 빼고 센다 (예전 앱 계산과 같다).

alter table public.jobs
  add column applicant_count integer not null default 0,
  add column selected_count integer not null default 0;

create function private.refresh_job_application_counts(p_job_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.jobs j
  set applicant_count = s.applicants, selected_count = s.selected
  from (
    select count(*) filter (where a.status not in ('withdrawn', 'expired'))::int as applicants,
           count(*) filter (where a.status = 'selected')::int as selected
    from public.applications a
    where a.job_id = p_job_id
  ) s
  where j.id = p_job_id;
$$;

create function private.applications_refresh_job_counts()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op <> 'INSERT' then
    perform private.refresh_job_application_counts(old.job_id);
  end if;
  if tg_op = 'INSERT' or new.job_id is distinct from old.job_id then
    perform private.refresh_job_application_counts(new.job_id);
  end if;
  return null;
end;
$$;

create trigger applications_refresh_job_counts
  after insert or delete or update of status, job_id on public.applications
  for each row execute function private.applications_refresh_job_counts();

-- 숫자만 바뀐 것은 공고 수정이 아니라서 updated_at 을 올리지 않는다
drop trigger jobs_set_updated_at on public.jobs;
create trigger jobs_set_updated_at before update on public.jobs
  for each row
  when (old.applicant_count is not distinct from new.applicant_count
        and old.selected_count is not distinct from new.selected_count)
  execute function private.set_updated_at();

update public.jobs j
set applicant_count = s.applicants, selected_count = s.selected
from (
  select a.job_id,
         count(*) filter (where a.status not in ('withdrawn', 'expired'))::int as applicants,
         count(*) filter (where a.status = 'selected')::int as selected
  from public.applications a
  group by a.job_id
) s
where j.id = s.job_id;
