import { MOCK_DATA_ENABLED } from '@/shared/config/preview-role';
import { MOCK_MANAGERS } from './mockManagers';
import type { ManagerProfile } from '../model/types';

export function listMockManagerIds() {
  return MOCK_MANAGERS.map((manager) => manager.id);
}

// 목업: 가짜 데이터에서 찾는다. 5단계에서 getManagerProfile(Supabase) 로 바꾼다.
export async function getManagerById(id: string): Promise<ManagerProfile | null> {
  if (!MOCK_DATA_ENABLED) return null;
  return MOCK_MANAGERS.find((manager) => manager.id === id) ?? null;
}
