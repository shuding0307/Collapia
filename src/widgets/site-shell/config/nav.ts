import type { ViewerRole } from '@/entities/viewer';

export type NavLabelKey =
  | 'jobs'
  | 'myApplications'
  | 'myCollaborations'
  | 'messages'
  | 'postJob'
  | 'applicants'
  | 'creatorManagement'
  | 'creatorSearch'
  | 'adminDashboard'
  | 'adminVerifications'
  | 'adminJobs'
  | 'adminUsers'
  | 'adminReports'
  | 'adminStats';

export interface NavItem {
  href: string;
  labelKey: NavLabelKey;
}

const STUDIO_NAV: NavItem[] = [
  { href: '/studio/jobs/new', labelKey: 'postJob' },
  { href: '/studio/jobs', labelKey: 'applicants' },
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
  ],
};
