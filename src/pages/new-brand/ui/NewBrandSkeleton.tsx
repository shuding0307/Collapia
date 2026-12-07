import { PageContainer } from '@/shared/ui';

export function NewBrandSkeleton() {
  return (
    <div aria-hidden>
      <PageContainer size="narrow" className="flex flex-col gap-6">
        <div className="h-24" />
        <div className="h-96 rounded-card border border-neutral-200 bg-neutral-0" />
      </PageContainer>
    </div>
  );
}
