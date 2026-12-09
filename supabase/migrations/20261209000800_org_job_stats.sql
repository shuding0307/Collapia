-- 브랜드 둘러보기(17)의 정렬(진행 중 공고 많은 순·최근 공고순)을 DB 쿼리로 하려고, 브랜드마다 게시 중 공고 수와 마지막 게시 시각을 둔다.
-- 익명은 RPC 를 못 쓰므로(보안 기본 규칙) 집계를 컬럼으로 두고 jobs 트리거가 고친다. 사용자는 이 컬럼을 고칠 수 없다 (update 는 컬럼 권한만).
-- 공개 목록과 같게, 숨긴 공고(hidden_at)는 세지 않는다.

alter table public.organizations
  add column open_job_count integer not null default 0,
  add column latest_job_at timestamptz;

create function private.refresh_org_job_stats(p_org_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.organizations o
  set open_job_count = s.job_count, latest_job_at = s.latest
  from (
    select count(*)::int as job_count, max(j.published_at) as latest
    from public.jobs j
    where j.org_id = p_org_id and j.status = 'open' and j.hidden_at is null and j.published_at is not null
  ) s
  where o.id = p_org_id;
$$;

create function private.jobs_refresh_org_stats()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op <> 'INSERT' then
    perform private.refresh_org_job_stats(old.org_id);
  end if;
  if tg_op = 'INSERT' or new.org_id is distinct from old.org_id then
    perform private.refresh_org_job_stats(new.org_id);
  end if;
  return null;
end;
$$;

create trigger jobs_refresh_org_stats
  after insert or delete or update of status, hidden_at, published_at, org_id on public.jobs
  for each row execute function private.jobs_refresh_org_stats();

-- 집계만 바뀐 것은 브랜드 정보 수정이 아니라서 updated_at 을 올리지 않는다
drop trigger organizations_set_updated_at on public.organizations;
create trigger organizations_set_updated_at before update on public.organizations
  for each row
  when (old.open_job_count is not distinct from new.open_job_count
        and old.latest_job_at is not distinct from new.latest_job_at)
  execute function private.set_updated_at();

update public.organizations o
set open_job_count = s.job_count, latest_job_at = s.latest
from (
  select j.org_id, count(*)::int as job_count, max(j.published_at) as latest
  from public.jobs j
  where j.status = 'open' and j.hidden_at is null and j.published_at is not null
  group by j.org_id
) s
where o.id = s.org_id;

create index organizations_directory_jobs_idx
  on public.organizations (open_job_count desc, latest_job_at desc nulls last, name);
create index organizations_directory_recent_idx
  on public.organizations (latest_job_at desc nulls last, name);
