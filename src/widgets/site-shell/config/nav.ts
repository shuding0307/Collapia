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
  { href: '/studio/jobs/new', labelKey: 'postJob' },
  { href: '/studio/jobs', labelKey: 'myJobs' },
  { href: '/jobs', labelKey: 'jobs' },
  { href: '/studio/creators', labelKey: 'creatorManagement' },
  { href: '/creators', labelKey: 'creatorSearch' },
  { href: '/messages', labelKey: 'messages' },
];

// 역할별 상단 메뉴 (와이어프레임 헤더 · spec/creator-management.md). 순서도 와이어프레임을 따른다.
export const NAV_BY_ROLE: Record<ViewerRole | 'guest', NavItem[]> = {
  guest: [{ href: '/jobs', labelKey: 'jobs' }],
  creator: [
    { href: '/jobs', labelKey: 'jobs' },
    { href: '/me/applications', labelKey: 'myApplications' },
    { href: '/me/collaborations', labelKey: 'myCollaborations' },
    { href: '/messages', labelKey: 'messages' },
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

// 모바일 하단 탭 (spec/mobile.md). 관리자·비로그인은 탭 없이 상단 헤더만 쓴다.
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
    { href: '/studio/creators', labelKey: 'creatorManagement', icon: 'collaborations' },
    { href: '/messages', labelKey: 'messages', icon: 'messages' },
    { href: 'profile', labelKey: 'companyPage', icon: 'company' },
  ],
  manager: [
    { href: '/studio/jobs/new', labelKey: 'postJob', icon: 'postJob' },
    { href: '/studio/jobs', labelKey: 'myJobs', icon: 'applicants' },
    { href: '/studio/creators', labelKey: 'creatorManagement', icon: 'collaborations' },
    { href: '/messages', labelKey: 'messages', icon: 'messages' },
    { href: 'profile', labelKey: 'myProfile', icon: 'profile' },
  ],
};
