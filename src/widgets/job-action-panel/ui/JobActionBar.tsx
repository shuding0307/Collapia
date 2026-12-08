import { Suspense } from 'react';

import type { JobDetail } from '@/entities/job';

import { JobActions } from './JobActions';

interface Props {
  job: JobDetail;
}

// 모바일 하단 고정 바. 하단 탭(z-20) 위에 겹쳐 "지원하기" 만 보이게 한다 (M3).
export function JobActionBar({ job }: Props) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-neutral-200 bg-neutral-0 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
      <Suspense fallback={<div className="h-11" />}>
        <JobActions
          jobId={job.id}
          jobTitle={job.title}
          orgSlug={job.org.slug}
          jobStatus={job.status}
          variant="bar"
        />
      </Suspense>
    </div>
  );
}
