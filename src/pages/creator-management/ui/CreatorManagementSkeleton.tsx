import { PageContainer } from '@/shared/ui';

export function CreatorManagementSkeleton() {
  return (
    <div aria-hidden>
      <PageContainer className="flex flex-col gap-6">
        <div className="h-16" />
        <div className="h-10" />
        <div className="h-96 rounded-card border border-neutral-200 bg-neutral-0" />
      </PageContainer>
    </div>
  );
}
