-- 관리자 통계 (spec/admin.md A6). 관리자만 부를 수 있고, 개수와 비율만 돌려준다 (개인을 알아볼 수 있는 값 없음).
-- 날짜는 서울 기준. 공고 조회수는 아직 모으지 않아서 topJobs 에 views 가 없다 (열린 결정).

-- 통계에 세는 회원: 관리자 계정은 뺀다
create function private.stats_member_rows()
returns table (id uuid, account_type public.account_type, created_at timestamptz, onboarded_at timestamptz, country text)
language sql
stable
security definer
set search_path = ''
as $f$
  select p.id, p.account_type, p.created_at, p.onboarded_at, p.country
  from public.profiles p
  where not exists (select 1 from public.admins a where a.profile_id = p.id);
$f$;

revoke execute on function private.stats_member_rows() from public;

create function public.admin_stats(p_from date, p_to date)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  from_ts timestamptz := p_from::timestamp at time zone 'Asia/Seoul';
  to_ts timestamptz := (p_to + 1)::timestamp at time zone 'Asia/Seoul';
  members integer;
  gained integer;
  jobs_posted integer;
  rolling integer;
  apps integer;
  selected integer;
  signups_total integer;
  result jsonb;
begin
  if not private.is_admin() then
    perform private.raise_app_error('FORBIDDEN');
  end if;
  if p_from is null or p_to is null or p_from > p_to or p_to - p_from > 365 then
    perform private.raise_app_error('VALIDATION_FAILED', 'range');
  end if;

  select count(*) filter (where created_at < to_ts),
         count(*) filter (where created_at >= from_ts and created_at < to_ts)
  into members, gained from private.stats_member_rows();
  select count(*), count(*) filter (where is_rolling) into jobs_posted, rolling
  from public.jobs where status <> 'draft' and created_at >= from_ts and created_at < to_ts;
  select count(*) into apps from public.applications where created_at >= from_ts and created_at < to_ts;
  select count(*) into selected from public.applications
  where status = 'selected' and status_changed_at >= from_ts and status_changed_at < to_ts;
  select count(*) into signups_total from private.stats_member_rows()
  where account_type = 'creator' and created_at >= from_ts and created_at < to_ts;

  select jsonb_build_object(
    'days', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'date', d.day,
        'creators', (select count(*) from private.stats_member_rows() m where m.account_type = 'creator' and (m.created_at at time zone 'Asia/Seoul')::date = d.day),
        'companies', (select count(*) from private.stats_member_rows() m where m.account_type = 'company' and (m.created_at at time zone 'Asia/Seoul')::date = d.day),
        'managers', (select count(*) from private.stats_member_rows() m where m.account_type = 'manager' and (m.created_at at time zone 'Asia/Seoul')::date = d.day),
        'jobs', (select count(*) from public.jobs j where j.status <> 'draft' and (j.created_at at time zone 'Asia/Seoul')::date = d.day),
        'applications', (select count(*) from public.applications a where (a.created_at at time zone 'Asia/Seoul')::date = d.day),
        'selections', (select count(*) from public.applications a where a.status = 'selected' and (a.status_changed_at at time zone 'Asia/Seoul')::date = d.day),
        'verifiedBrands', (select count(*) from public.organizations o where o.verified_at is not null and (o.verified_at at time zone 'Asia/Seoul')::date <= d.day)
      ) order by d.day), '[]')
      from (select g::date as day from generate_series(p_from, p_to, interval '1 day') g) d
    ),
    'totals', jsonb_build_object(
      'members', members, 'membersGained', gained, 'jobsPosted', jobs_posted, 'rollingJobs', rolling,
      'applications', apps, 'selections', selected
    ),
    'funnel', jsonb_build_object(
      'signups', signups_total,
      'profileCompleted', (select count(*) from private.stats_member_rows() m where m.account_type = 'creator' and m.created_at >= from_ts and m.created_at < to_ts and m.onboarded_at is not null),
      'firstApplication', (select count(*) from private.stats_member_rows() m where m.account_type = 'creator' and m.created_at >= from_ts and m.created_at < to_ts
        and exists (select 1 from public.applications a where a.creator_id = m.id)),
      'firstSelection', (select count(*) from private.stats_member_rows() m where m.account_type = 'creator' and m.created_at >= from_ts and m.created_at < to_ts
        and exists (select 1 from public.applications a where a.creator_id = m.id and a.status = 'selected')),
      'reselected', (select count(*) from private.stats_member_rows() m where m.account_type = 'creator' and m.created_at >= from_ts and m.created_at < to_ts
        and (select count(*) from public.applications a where a.creator_id = m.id and a.status = 'selected') >= 2)
    ),
    'signupPaths', (
      select coalesce(jsonb_object_agg(path, round(share::numeric, 4)), '{}')
      from (
        select case when i.provider in ('google', 'kakao') then i.provider else 'email' end as path,
               count(*)::float / nullif(signups_all.total, 0) as share
        from private.stats_member_rows() m
        join lateral (select provider from auth.identities where user_id = m.id order by created_at limit 1) i on true,
             (select count(*) as total from private.stats_member_rows() where created_at >= from_ts and created_at < to_ts) signups_all
        where m.created_at >= from_ts and m.created_at < to_ts
        group by 1, signups_all.total
      ) s
    ),
    'firstResponseDays', coalesce((
      select round((avg(extract(epoch from (a.status_changed_at - a.created_at)) / 86400))::numeric, 1)
      from public.applications a
      where a.created_at >= from_ts and a.created_at < to_ts and a.status not in ('applied', 'withdrawn', 'expired')
    ), 0),
    'jobTypes', (
      select coalesce(jsonb_object_agg(job_type, total), '{}')
      from (select job_type::text, count(*) as total from public.jobs
            where status <> 'draft' and job_type is not null and created_at >= from_ts and created_at < to_ts group by 1) t
    ),
    'platforms', (
      select coalesce(jsonb_object_agg(platform, total), '{}')
      from (select p::text as platform, count(*) as total
            from public.jobs j, unnest(j.platforms) p
            where j.status <> 'draft' and j.created_at >= from_ts and j.created_at < to_ts group by 1) t
    ),
    'countries', (
      select coalesce(jsonb_object_agg(country, total), '{}')
      from (select coalesce(country, '') as country, count(*) as total
            from private.stats_member_rows() where account_type = 'creator' group by 1) t
    ),
    'operations', jsonb_build_object(
      'openChatRooms', (select count(*) from public.conversations where status = 'active'),
      'offerAcceptRate', coalesce((
        select count(*) filter (where status = 'active')::float / nullif(count(*) filter (where status in ('active', 'declined', 'expired')), 0)
        from public.conversations where requested_at >= from_ts and requested_at < to_ts
      ), 0),
      'reportsReceived', (select count(*) from public.reports where created_at >= from_ts and created_at < to_ts),
      'reportsHandled', (select count(*) from public.reports where resolved_at >= from_ts and resolved_at < to_ts),
      'verificationApprovalDays', coalesce((
        select round((avg(extract(epoch from (r.updated_at - r.created_at)) / 86400))::numeric, 1)
        from public.verification_requests r
        where r.status = 'approved' and r.updated_at >= from_ts and r.updated_at < to_ts
      ), 0)
    ),
    'consent', (
      select jsonb_build_object(
        'activityEmail', coalesce(count(*) filter (where c.consent_type = 'job_info_email' and c.granted)::float / nullif(members_all.total, 0), 0),
        'promoEmail', coalesce(count(*) filter (where c.consent_type = 'marketing_email' and c.granted)::float / nullif(members_all.total, 0), 0),
        'marketingData', coalesce(count(*) filter (where c.consent_type = 'marketing_use' and c.granted)::float / nullif(members_all.total, 0), 0)
      )
      from (select count(*) as total from private.stats_member_rows()) members_all
      left join (select distinct on (user_id, consent_type) user_id, consent_type, granted
                 from public.consent_records order by user_id, consent_type, created_at desc) c
        on c.user_id in (select id from private.stats_member_rows())
      group by members_all.total
    ),
    'topJobs', (
      select coalesce(jsonb_agg(row_to_json(t)), '[]')
      from (
        select j.id, coalesce(j.title, '') as title, o.name as "brandName",
               count(a.id) as applications, count(a.id) filter (where a.status = 'selected') as selections
        from public.jobs j
        join public.organizations o on o.id = j.org_id
        join public.applications a on a.job_id = j.id and a.created_at >= from_ts and a.created_at < to_ts
        group by j.id, j.title, o.name
        order by count(a.id) desc, j.created_at desc
        limit 5
      ) t
    )
  ) into result;
  return result;
end;
$$;

grant execute on function public.admin_stats(date, date) to authenticated;
