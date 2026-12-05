import { PageContainer } from '@/shared/ui';

export function ChatSkeleton() {
  return (
    <div aria-hidden>
      <PageContainer className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-[20rem_minmax(0,1fr)]">
        <div className="h-96 rounded-card border border-neutral-200 bg-neutral-0" />
        <div className="hidden h-96 rounded-card border border-neutral-200 bg-neutral-0 md:block" />
      </PageContainer>
    </div>
  );
}
