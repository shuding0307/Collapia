import { PageContainer } from '@/shared/ui';

export function AdminStatsSkeleton() {
  return (
    <div aria-hidden>
      <PageContainer className="flex flex-col gap-6">
        <div className="h-10" />
        <div className="h-9" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="h-32 rounded-card border border-neutral-200 bg-neutral-0" />
          ))}
        </div>
        <div className="h-72 rounded-card border border-neutral-200 bg-neutral-0" />
      </PageContainer>
    </div>
  );
}
