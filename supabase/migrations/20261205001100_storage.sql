-- Storage 버킷 · 정책 (MVP 는 이미지·PDF 만, 영상 없음 — ADR-0011)
-- 설계: ARCHITECTURE 7장, SECURITY 4장. 경로 첫 폴더에 소유 정보를 넣고 정책이 그 폴더로 권한을 검사한다
-- 업로드는 서버가 경로를 정해 발급하는 토큰(/api/uploads/sign)으로만 하지만, 정책도 같은 규칙을 강제한다

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  -- 프로필 사진: {profile_id}/{uuid}.ext · 브랜드 로고·커버: orgs/{org_id}/{uuid}.ext
  ('avatars', 'avatars', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  -- 인증 증빙: {org_id}/{uuid}.ext — 관리자만 읽기, org 멤버는 쓰기만
  ('verification', 'verification', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']),
  -- 채팅 첨부: {conversation_id}/{uuid}.ext — 대화 참여자만
  ('chat-attachments', 'chat-attachments', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']),
  -- 서비스 의견 스크린샷: {profile_id}/{uuid}.ext — 관리자만 읽기, 작성자는 쓰기만
  ('feedback-attachments', 'feedback-attachments', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  -- 웜업 인증 사진: {collaboration_id}/{uuid}.ext — 그 크리에이터와 그 브랜드 멤버만
  ('warmup-proofs', 'warmup-proofs', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create function private.storage_folder(name text, depth integer)
returns text
language sql
immutable
as $$
  select (storage.foldername(name))[depth];
$$;

create function private.is_collaboration_creator(collaboration uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.collaborations where id = collaboration and creator_id = (select auth.uid()));
$$;

create function private.is_collaboration_party(collaboration uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.collaborations c
    where c.id = collaboration
      and (c.creator_id = (select auth.uid()) or private.is_org_member(c.org_id))
  );
$$;

grant execute on function
  private.storage_folder(text, integer),
  private.is_collaboration_creator(uuid),
  private.is_collaboration_party(uuid)
to anon, authenticated, service_role;

-- avatars (공개 버킷: 읽기는 URL 로 누구나, 쓰기·삭제는 본인 경로 또는 그 org 의 owner·admin)
create policy avatars_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (
      private.storage_folder(name, 1) = (select auth.uid())::text
      or (private.storage_folder(name, 1) = 'orgs' and private.is_org_admin(private.try_uuid(private.storage_folder(name, 2))))
    )
  );

create policy avatars_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'avatars'
    and (
      private.storage_folder(name, 1) = (select auth.uid())::text
      or (private.storage_folder(name, 1) = 'orgs' and private.is_org_admin(private.try_uuid(private.storage_folder(name, 2))))
    )
  );

create policy avatars_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'avatars'
    and (
      private.storage_folder(name, 1) = (select auth.uid())::text
      or (private.storage_folder(name, 1) = 'orgs' and private.is_org_admin(private.try_uuid(private.storage_folder(name, 2))))
    )
  );

-- verification
create policy verification_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'verification' and private.is_org_member(private.try_uuid(private.storage_folder(name, 1))));

create policy verification_select_admin on storage.objects
  for select to authenticated
  using (bucket_id = 'verification' and (select private.is_admin()));

-- chat-attachments
create policy chat_attachments_select on storage.objects
  for select to authenticated
  using (bucket_id = 'chat-attachments' and private.is_conversation_participant(private.try_uuid(private.storage_folder(name, 1))));

create policy chat_attachments_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'chat-attachments' and private.is_conversation_participant(private.try_uuid(private.storage_folder(name, 1))));

-- feedback-attachments
create policy feedback_attachments_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'feedback-attachments' and private.storage_folder(name, 1) = (select auth.uid())::text);

create policy feedback_attachments_select_admin on storage.objects
  for select to authenticated
  using (bucket_id = 'feedback-attachments' and (select private.is_admin()));

-- warmup-proofs
create policy warmup_proofs_select on storage.objects
  for select to authenticated
  using (bucket_id = 'warmup-proofs' and private.is_collaboration_party(private.try_uuid(private.storage_folder(name, 1))));

create policy warmup_proofs_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'warmup-proofs' and private.is_collaboration_creator(private.try_uuid(private.storage_folder(name, 1))));
