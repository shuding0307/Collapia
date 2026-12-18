import { PageContainer } from '@/shared/ui';

export function BrandPendingSkeleton() {
  return (
    <div aria-hidden>
      <PageContainer size="narrow" className="flex flex-col gap-6 py-10">
        <div className="h-20" />
        <div className="h-16 rounded-card border border-neutral-200 bg-neutral-0" />
      </PageContainer>
    </div>
  );
}
