import { PageContainer } from '@/shared/ui';

export function OrgManagersSkeleton() {
  return (
    <div aria-hidden>
      <PageContainer size="medium" className="flex flex-col gap-6">
        <div className="h-24" />
        <div className="h-44 rounded-card border border-neutral-200 bg-neutral-0" />
        <div className="h-72 rounded-card border border-neutral-200 bg-neutral-0" />
      </PageContainer>
    </div>
  );
}
