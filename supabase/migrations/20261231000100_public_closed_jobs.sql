-- 마감된 공고도 공고 찾기에서 보이게 한다 (2026-12-31, 수현).
--   · 누구나(비로그인 포함) 읽는 공고 조건에 closed · filled 를 더한다. 숨긴 공고(hidden_at)와 정지한 계정의 공고는 그대로 안 보인다.
--   · 마감 공고는 지원을 받지 않는다 (지원 · 선정은 공고 상태가 open 이어야 한다. 20261222000100 과 앱의 JobActions 가 막는다).
--   · 게시 중 공고 수 · 최근 공고 시각(org_job_stats)은 status = 'open' 만 센다. 그대로다.
--   · 공고 첨부 파일의 읽기 조건(is_visible_job_attachment)은 이미 open · closed 를 포함해서 바꾸지 않는다.

drop policy jobs_select on public.jobs;
create policy jobs_select on public.jobs
  for select to anon, authenticated
  using (
    (status in ('open', 'closed', 'filled') and hidden_at is null and private.is_profile_active(posted_by))
    or (status = 'draft' and posted_by = (select auth.uid()))
    or private.is_job_org_member(id)
    or private.has_job_relation(id)
    or (select private.is_admin())
  );
