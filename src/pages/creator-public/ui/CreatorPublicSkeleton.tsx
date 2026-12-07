import { PageContainer } from '@/shared/ui';

export function CreatorPublicSkeleton() {
  return (
    <div aria-hidden>
      <PageContainer className="flex flex-col gap-6">
        <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="flex flex-col gap-6">
            <div className="h-40 rounded-card border border-neutral-200 bg-neutral-0" />
            <div className="h-56 rounded-card border border-neutral-200 bg-neutral-0" />
            <div className="h-72 rounded-card border border-neutral-200 bg-neutral-0" />
          </div>
          <div className="hidden h-96 rounded-card border border-neutral-200 bg-neutral-0 md:block" />
        </div>
      </PageContainer>
    </div>
  );
}
