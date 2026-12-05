'use client';

import { useSearchParams } from 'next/navigation';
import { useCallback, useMemo } from 'react';

import { usePathname, useRouter } from '@/shared/i18n';
import { parseJobFilters, serializeJobFilters, type JobFilters } from '@/entities/job';

// 필터 상태는 주소 쿼리가 원본이다 (공유·뒤로 가기·서버 렌더링이 같은 값을 본다).
export function useJobFilters() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const filters = useMemo(
    () => parseJobFilters(new URLSearchParams(searchParams?.toString())),
    [searchParams],
  );

  // 필터를 바꾸면 항상 1페이지로 돌아간다 (spec/jobs.md).
  const apply = useCallback(
    (next: JobFilters) => {
      const query = serializeJobFilters({ ...next, page: 1 }).toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [router, pathname],
  );

  return { filters, apply };
}
