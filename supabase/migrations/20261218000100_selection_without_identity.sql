-- 선정할 때 브랜드 신원정보를 더 요구하지 않는다 (2026-12-18, 수현).
-- 신원정보 입력 칸을 없앴으므로 조건서에는 브랜드 이름만 담는다. 이미 입력된 신원정보는 그대로 쓴다.
-- 나머지는 20261215000200 과 같다.

create or replace function private.create_collaboration(app public.applications, job public.jobs)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  collaboration_id uuid;
  is_long_term boolean := job.job_type = 'canvas_ugc';
  identity public.brand_identities;
  org_name text;
  p public.platform;
  idx integer := 0;
begin
  select * into identity from public.brand_identities where org_id = job.org_id;
  select name into org_name from public.organizations where id = job.org_id;

  insert into public.collaborations (application_id, job_id, org_id, creator_id, kind, stage)
  values (
    app.id, job.id, job.org_id, app.creator_id,
    case when is_long_term then 'long_term'::public.collaboration_kind else 'single'::public.collaboration_kind end,
    'agreement'
  )
  returning id into collaboration_id;

  insert into public.collaboration_agreements (
    collaboration_id, proposed_by, proposed_side, terms, clauses_version, brand_identity, expires_at
  )
  values (
    collaboration_id, (select auth.uid()), 'brand',
    jsonb_build_object(
      'pay_type', job.pay_type,
      'pay_amount', job.pay_amount,
      'currency', job.currency,
      'video_count', job.video_count,
      'video_count_text', job.video_count_text,
      'max_length_sec', job.video_length_sec,
      'platforms', to_jsonb(job.platforms),
      'usage_rights', job.usage_rights,
      'usage_rights_text', job.usage_rights_detail ->> 'text',
      'product_shipping', job.product_shipping,
      'additional', null
    ),
    '2026-12-07',
    -- 신원정보는 더 받지 않는다. 예전에 입력해 둔 게 있으면 그대로 담고, 없으면 브랜드 이름만 담는다
    case
      when identity.org_id is not null then jsonb_build_object(
        'kind', identity.kind,
        'name', identity.name,
        'representative', identity.representative,
        'address', identity.address,
        'phone', identity.phone,
        'registration_number', identity.registration_number
      )
      else jsonb_build_object('name', org_name)
    end,
    now() + interval '7 days'
  );

  if is_long_term then
    foreach p in array job.platforms loop
      insert into public.collaboration_steps (collaboration_id, kind, sort_order, title, platform, require_account_link)
      values (collaboration_id, 'activity_account', idx, p::text, p, true);
      idx := idx + 1;
    end loop;

    insert into public.collaboration_steps (
      collaboration_id, kind, sort_order, title, description, platform, require_account_link, require_photo, require_note
    )
    select collaboration_id, 'warmup', idx + row_number() over (order by s.sort_order, s.created_at),
      s.title, s.description, s.platform, s.require_account_link, s.require_photo, s.require_note
    from public.job_warmup_steps s
    where s.job_id = job.id;
  end if;

  return collaboration_id;
end;
$$;
