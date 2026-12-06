import { PageContainer } from '@/shared/ui';

export function NotificationsSkeleton() {
  return (
    <div aria-hidden>
      <PageContainer size="medium" className="flex flex-col gap-6">
        <div className="h-16" />
        <div className="h-40 rounded-card border border-neutral-200 bg-neutral-0" />
      </PageContainer>
    </div>
  );
}
