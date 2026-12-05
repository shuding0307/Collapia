import { setRequestLocale } from 'next-intl/server';

import { JobListPage } from '@/pages/job-list';
import type { Locale } from '@/shared/i18n';

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function Page({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  return <JobListPage searchParams={searchParams} />;
}
