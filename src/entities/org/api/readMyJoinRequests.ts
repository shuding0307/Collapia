import 'server-only';

import { createSupabaseServerClient } from '@/shared/api/supabase/server';

export interface JoinRequest {
  orgName: string;
  /** requested: 수락 대기, active: 수락돼서 합류함 */
  status: 'requested' | 'active';
}

// 내가 보낸 합류 요청 (로그인 세션 + RLS: 내 멤버 행만 보인다). 거절되면 행이 지워진다.
export async function readMyJoinRequests(userId: string): Promise<JoinRequest[]> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from('org_members')
    .select('status, organizations(name)')
    .eq('profile_id', userId)
    .in('status', ['requested', 'active'])
    .order('created_at', { ascending: false });
  return (data ?? []).flatMap((row) =>
    row.organizations && (row.status === 'requested' || row.status === 'active')
      ? [{ orgName: row.organizations.name, status: row.status }]
      : [],
  );
}
