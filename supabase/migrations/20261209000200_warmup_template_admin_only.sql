-- 브랜드 기본 웜업 템플릿은 그 브랜드의 owner · admin 만 저장한다 (API 3-10 saveWarmupTemplate 👑, 브랜드 설정과 같은 권한).
-- 읽기는 그대로 멤버 모두 (공고 등록 때 매니저도 불러온다).
drop policy warmup_templates_insert on public.warmup_templates;
drop policy warmup_templates_update on public.warmup_templates;

create policy warmup_templates_insert on public.warmup_templates
  for insert to authenticated
  with check ((select private.is_org_admin(org_id)) and (select private.is_onboarded()));

create policy warmup_templates_update on public.warmup_templates
  for update to authenticated
  using ((select private.is_org_admin(org_id)) and (select private.is_onboarded()))
  with check ((select private.is_org_admin(org_id)));
