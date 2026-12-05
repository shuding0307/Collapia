'use client';

import { useSearchParams } from 'next/navigation';
import { useCallback, useMemo } from 'react';

import {
  parseApplicantFilters,
  serializeApplicantFilters,
  type ApplicantFilters,
} from '@/entities/applicant';
import { usePathname, useRouter } from '@/shared/i18n';

// 필터·보기·상태 칩은 주소 쿼리가 원본이다 (공유·뒤로 가기·서버 렌더링이 같은 값을 본다).
export function useApplicantFilters() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const filters = useMemo(
    () => parseApplicantFilters(new URLSearchParams(searchParams?.toString())),
    [searchParams],
  );

  const apply = useCallback(
    (next: ApplicantFilters) => {
      const query = serializeApplicantFilters(next).toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [router, pathname],
  );

  return { filters, apply };
}
