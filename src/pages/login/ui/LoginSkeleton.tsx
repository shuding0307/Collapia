import { PageContainer } from '@/shared/ui';

export function LoginSkeleton() {
  return (
    <div aria-hidden>
      <PageContainer size="narrow" className="flex flex-col gap-6 py-10">
        <div className="h-16" />
        <div className="h-11" />
        <div className="h-72 rounded-card border border-neutral-200 bg-neutral-0" />
      </PageContainer>
    </div>
  );
}
