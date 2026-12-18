import 'server-only';

import { createSupabaseServerClient } from '@/shared/api/supabase/server';

// owner·admin 이 아니어도 브랜드 정보를 고칠 수 있는 경우: owner 가 없는 브랜드를 내가 만들었을 때 (매니저가 먼저 만든 브랜드).
// DB 의 private.is_org_admin 과 같은 규칙이라, 화면이 읽기 전용이어도 저장은 되는 일이 없게 맞춘다.
export async function readIsCreatorOfOwnerlessOrg(orgId: string, userId: string): Promise<boolean> {
  const supabase = await createSupabaseServerClient();
  const [{ data: org }, { count }] = await Promise.all([
    supabase.from('organizations').select('created_by').eq('id', orgId).maybeSingle(),
    supabase
      .from('org_members')
      .select('profile_id', { count: 'exact', head: true })
      .eq('org_id', orgId)
      .eq('role', 'owner')
      .eq('status', 'active'),
  ]);
  return org?.created_by === userId && (count ?? 0) === 0;
}

// 이 사람이 브랜드를 고칠 수 있는가: 활성 owner · admin 이거나, owner 가 없는 브랜드를 만든 사람 (DB 의 private.is_org_admin 과 같은 규칙).
export async function readCanManageOrg(orgId: string, userId: string): Promise<boolean> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from('org_members')
    .select('role')
    .eq('org_id', orgId)
    .eq('profile_id', userId)
    .eq('status', 'active')
    .in('role', ['owner', 'admin'])
    .maybeSingle();
  if (data) return true;
  return readIsCreatorOfOwnerlessOrg(orgId, userId);
}
