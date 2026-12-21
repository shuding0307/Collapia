import type { ViewerRole } from '@/entities/viewer';

export type NavLabelKey =
  | 'jobs'
  | 'myApplications'
  | 'myCollaborations'
  | 'messages'
  | 'postJob'
  | 'myJobs'
  | 'creatorManagement'
  | 'creatorSearch'
  | 'adminDashboard'
  | 'adminVerifications'
  | 'adminJobs'
  | 'adminUsers'
  | 'adminReports'
  | 'adminStats'
  | 'adminFeedback';

export type TabLabelKey = NavLabelKey | 'myProfile' | 'companyPage';
export type TabIcon =
  | 'search'
  | 'applications'
  | 'collaborations'
  | 'messages'
  | 'postJob'
  | 'applicants'
  | 'profile'
  | 'company';

export interface TabItem {
  /** 'profile' 은 로그인한 사용자의 내 프로필 주소로 바뀐다 */
  href: string;
  labelKey: TabLabelKey;
  icon: TabIcon;
}

export interface NavItem {
  href: string;
  labelKey: NavLabelKey;
}

const STUDIO_NAV: NavItem[] = [
  { href: '/studio/jobs', labelKey: 'myJobs' },
  { href: '/jobs', labelKey: 'jobs' },
  { href: '/studio/creators', labelKey: 'creatorManagement' },
  { href: '/creators', labelKey: 'creatorSearch' },
];

// 역할별 상단 메뉴 (와이어프레임 헤더 · spec/creator-management.md). 순서도 와이어프레임을 따른다.
// 채팅은 알림 옆 아이콘, 공고 등록은 프로필 메뉴에 둔다 (2026-12-19).
export const NAV_BY_ROLE: Record<ViewerRole | 'guest', NavItem[]> = {
  // 로그인하기 전에는 메뉴가 없다. 공고 목록은 랜딩의 "공고 둘러보기"로 들어간다 (2026-12-19, 수현)
  guest: [],
  creator: [
    { href: '/jobs', labelKey: 'jobs' },
    { href: '/me/applications', labelKey: 'myApplications' },
    { href: '/me/collaborations', labelKey: 'myCollaborations' },
  ],
  company: STUDIO_NAV,
  manager: STUDIO_NAV,
  admin: [
    { href: '/admin', labelKey: 'adminDashboard' },
    { href: '/admin/verifications', labelKey: 'adminVerifications' },
    { href: '/admin/jobs', labelKey: 'adminJobs' },
    { href: '/admin/users', labelKey: 'adminUsers' },
    { href: '/admin/reports', labelKey: 'adminReports' },
    { href: '/admin/stats', labelKey: 'adminStats' },
    { href: '/admin/feedback', labelKey: 'adminFeedback' },
  ],
};

// 모바일 서랍 메뉴 항목 (spec/mobile.md). 관리자는 탭이 없어 상단 메뉴를 그대로 쓰고, 비로그인은 메뉴가 없다.
export const TABS_BY_ROLE: Partial<Record<ViewerRole, TabItem[]>> = {
  creator: [
    { href: '/jobs', labelKey: 'jobs', icon: 'search' },
    { href: '/me/applications', labelKey: 'myApplications', icon: 'applications' },
    { href: '/me/collaborations', labelKey: 'myCollaborations', icon: 'collaborations' },
    { href: '/messages', labelKey: 'messages', icon: 'messages' },
    { href: 'profile', labelKey: 'myProfile', icon: 'profile' },
  ],
  company: [
    { href: '/studio/jobs/new', labelKey: 'postJob', icon: 'postJob' },
    { href: '/studio/jobs', labelKey: 'myJobs', icon: 'applicants' },
    { href: '/jobs', labelKey: 'jobs', icon: 'search' },
    { href: '/studio/creators', labelKey: 'creatorManagement', icon: 'collaborations' },
    { href: '/messages', labelKey: 'messages', icon: 'messages' },
    { href: 'profile', labelKey: 'companyPage', icon: 'company' },
  ],
  manager: [
    { href: '/studio/jobs/new', labelKey: 'postJob', icon: 'postJob' },
    { href: '/studio/jobs', labelKey: 'myJobs', icon: 'applicants' },
    { href: '/jobs', labelKey: 'jobs', icon: 'search' },
    { href: '/studio/creators', labelKey: 'creatorManagement', icon: 'collaborations' },
    { href: '/messages', labelKey: 'messages', icon: 'messages' },
    { href: 'profile', labelKey: 'myProfile', icon: 'profile' },
  ],
};
