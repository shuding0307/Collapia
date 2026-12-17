'use client';

import { useEffect } from 'react';

import { recordJobView } from '../api/recordJobView.action';

// 공고 상세를 열면 한 번 조회를 기록한다. 아무것도 그리지 않는다.
export function JobViewRecorder({ jobId }: { jobId: string }) {
  useEffect(() => {
    void recordJobView(jobId);
  }, [jobId]);
  return null;
}
