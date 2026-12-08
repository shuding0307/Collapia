import 'server-only';

import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { isUuid } from '@/shared/lib';

import type { CreatorContactState } from '../model/review';
import { getCreatorContactState, getMockCreatorByHandle } from './getCreatorByHandle.query';

export interface CreatorContact {
  state: CreatorContactState;
  /** 열린 방이면 그 방 id (목업은 없음) */
  conversationId: string | null;
}

// 크리에이터 프로필 주소로 크리에이터 id (DB 크리에이터만. 목업 크리에이터는 null)
export async function getCreatorIdByHandle(handle: string): Promise<string | null> {
  if (await getMockCreatorByHandle(handle)) return null;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from('creator_profiles')
    .select('profile_id')
    .eq('handle', handle)
    .maybeSingle();
  return data?.profile_id ?? null;
}

// 이 브랜드와 크리에이터의 채팅 관계 (방은 브랜드 ↔ 크리에이터 단위, ADR-0015): 열린 방 / 요청 대기 / 없음.
// 거절·만료된 요청과 차단된 방은 "없음"으로 보고, 다시 보낼 때 RPC 가 막을 것을 막는다. RLS 로 그 브랜드 멤버에게만 읽힌다.
export async function getCreatorContact(handle: string, orgId: string): Promise<CreatorContact> {
  if (await getMockCreatorByHandle(handle)) {
    return { state: await getCreatorContactState(handle, orgId), conversationId: null };
  }
  const creatorId = isUuid(orgId) ? await getCreatorIdByHandle(handle) : null;
  if (!creatorId) return { state: 'none', conversationId: null };
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from('conversations')
    .select('id, status, blocked_by')
    .eq('org_id', orgId)
    .eq('creator_id', creatorId)
    .maybeSingle();
  if (!data || data.blocked_by) return { state: 'none', conversationId: null };
  if (data.status === 'active') return { state: 'room', conversationId: data.id };
  if (data.status === 'pending') return { state: 'requested', conversationId: null };
  return { state: 'none', conversationId: null };
}
