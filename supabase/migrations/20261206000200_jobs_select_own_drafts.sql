-- 공고를 올린 사람은 자기가 만든 임시저장을 바로 볼 수 있다.
-- 이유: `insert ... returning` 은 새 행이 select 정책을 통과해야 하는데, 정책의 is_job_org_member(id) 는 같은 문장 안에서
-- 막 넣은 행을 보지 못해서(안정 함수는 문장 시작 시점을 본다) 임시저장 첫 저장이 RLS 위반으로 막혔다.
drop policy jobs_select on public.jobs;

create policy jobs_select on public.jobs
  for select to anon, authenticated
  using (
    (status = 'open' and hidden_at is null)
    or (status = 'draft' and posted_by = (select auth.uid()))
    or private.is_job_org_member(id)
    or private.has_job_relation(id)
    or (select private.is_admin())
  );
