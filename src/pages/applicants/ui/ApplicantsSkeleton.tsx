import { PageContainer } from '@/shared/ui';

export function ApplicantsSkeleton() {
  return (
    <div aria-hidden>
      <PageContainer className="flex flex-col gap-6">
        <div className="h-16" />
        <div className="grid gap-4 md:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="h-72 rounded-card bg-neutral-100" />
          ))}
        </div>
      </PageContainer>
    </div>
  );
}
