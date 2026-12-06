import { PageContainer } from '@/shared/ui';

export function NotificationSettingsSkeleton() {
  return (
    <div aria-hidden>
      <PageContainer size="medium" className="flex flex-col gap-6">
        <div className="h-14" />
        <div className="h-96 rounded-card border border-neutral-200 bg-neutral-0" />
      </PageContainer>
    </div>
  );
}
