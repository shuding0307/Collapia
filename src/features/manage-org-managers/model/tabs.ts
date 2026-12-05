export const MANAGER_TABS = ['requests', 'invites', 'managers'] as const;
export type ManagerTab = (typeof MANAGER_TABS)[number];
