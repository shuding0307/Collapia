import { PageContainer } from '@/shared/ui';

export function ManagerProfileEditSkeleton() {
  return (
    <PageContainer size="medium" className="flex flex-col gap-6">
      <div className="h-8 w-48 animate-pulse rounded-control bg-neutral-100" />
      <div className="h-96 animate-pulse rounded-card bg-neutral-100" />
    </PageContainer>
  );
}
