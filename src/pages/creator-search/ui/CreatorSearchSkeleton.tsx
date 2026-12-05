import { PageContainer } from '@/shared/ui';

export function CreatorSearchSkeleton() {
  return (
    <div aria-hidden>
      <PageContainer className="flex flex-col gap-6">
        <div className="h-16" />
        <div className="h-11 rounded-control border border-neutral-200 bg-neutral-0" />
        <div className="grid gap-6 md:grid-cols-[18rem_minmax(0,1fr)]">
          <div className="hidden h-96 rounded-card border border-neutral-200 bg-neutral-0 md:block" />
          <div className="grid gap-3 md:grid-cols-2">
            {Array.from({ length: 4 }, (_, index) => (
              <div
                key={index}
                className="h-32 rounded-card border border-neutral-200 bg-neutral-0"
              />
            ))}
          </div>
        </div>
      </PageContainer>
    </div>
  );
}
