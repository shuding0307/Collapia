-- 공고 상세 조회 기록. 화면 어디에도 보여주지 않고 쌓기만 한다 (정책 accounts.md 조회수, 2026-12-10).
-- 나중에 그 브랜드 멤버만 읽는 집계를 붙인다. 지금은 읽는 권한이 없다 (RLS 만 켜고 정책·grant 를 두지 않음).
-- 같은 사람이 같은 공고를 하루(서울 기준)에 여러 번 봐도 1번, 로그인한 사람만 센다. 그 브랜드 멤버가 보는 건 세지 않는다.
create table public.job_views (
  job_id uuid not null references public.jobs (id) on delete cascade,
  viewer_id uuid not null references public.profiles (id) on delete cascade,
  viewed_on date not null,
  primary key (job_id, viewer_id, viewed_on)
);

create index job_views_day_idx on public.job_views (viewed_on);

alter table public.job_views enable row level security;

create function public.record_job_view(p_job_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
begin
  if uid is null then
    return;
  end if;
  insert into public.job_views (job_id, viewer_id, viewed_on)
  select j.id, uid, (now() at time zone 'Asia/Seoul')::date
  from public.jobs j
  where j.id = p_job_id
    and j.status in ('open', 'closed')
    and j.hidden_at is null
    and not private.is_org_member(j.org_id)
  on conflict do nothing;
end;
$$;

grant execute on function public.record_job_view(uuid) to authenticated;
