import { PageContainer } from '@/shared/ui';

export function BrandSettingsSkeleton() {
  return (
    <div aria-hidden>
      <PageContainer size="medium" className="flex flex-col gap-6">
        <div className="h-5" />
        <div className="h-9" />
        <div className="h-96 rounded-card border border-neutral-200 bg-neutral-0" />
      </PageContainer>
    </div>
  );
}
