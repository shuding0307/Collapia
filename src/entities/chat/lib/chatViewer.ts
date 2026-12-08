import type { ChatViewerContext } from '../model/types';

interface ViewerLike {
  id: string;
  role: 'creator' | 'company' | 'manager' | 'admin';
  profileHref: string | null;
  orgs: { slug: string }[];
}

// 로그인한 사람을 채팅에서 보는 쪽으로 바꾼다. 관리자는 대화방에 들어갈 수 없다 (신고된 메시지는 별도 열람, 감사 로그).
export function chatViewerFrom(viewer: ViewerLike): ChatViewerContext | null {
  if (viewer.role === 'creator') {
    return {
      viewerId: viewer.id,
      side: 'creator',
      creatorHandle: viewer.profileHref?.split('/').pop() ?? null,
      orgSlugs: [],
    };
  }
  if (viewer.role === 'company' || viewer.role === 'manager') {
    return {
      viewerId: viewer.id,
      side: 'brand',
      creatorHandle: null,
      orgSlugs: viewer.orgs.map((org) => org.slug),
    };
  }
  return null;
}
