import { PageContainer } from '@/shared/ui';

export function MfaSetupSkeleton() {
  return (
    <PageContainer size="narrow" className="flex flex-col gap-6 py-10">
      <div className="h-8 w-48 animate-pulse rounded-control bg-neutral-100" />
      <div className="h-48 animate-pulse rounded-card bg-neutral-100" />
    </PageContainer>
  );
}
