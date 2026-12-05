import { getViewer } from '@/entities/viewer';

// 이 매니저 프로필의 주인인지. 쿠키를 읽으므로 호출하는 쪽에서 <Suspense> 로 감싼다.
export async function viewerOwnsManager(managerId: string) {
  const viewer = await getViewer();
  return viewer?.role === 'manager' && viewer.id === managerId;
}
