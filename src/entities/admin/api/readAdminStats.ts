import 'server-only';

import { createSupabaseServerClient } from '@/shared/api/supabase/server';

import type {
  AdminStats,
  BreakdownRow,
  DailyStat,
  StatsCategory,
  StatsCountry,
  StatsPlatform,
  StatsQuery,
  TopJob,
} from '../model/stats';

type Counts = Record<string, number>;

const JOB_TYPES: StatsCategory[] = ['canvas_ugc', 'single_ugc', 'review_unboxing'];
const PLATFORMS: Record<string, StatsPlatform> = {
  tiktok: 'tiktok',
  instagram: 'instagram',
  youtube: 'youtube',
};
const COUNTRIES: StatsCountry[] = ['KR', 'US', 'JP', 'VN'];

type Raw = {
  days: DailyStat[];
  totals: {
    members: number;
    membersGained: number;
    jobsPosted: number;
    rollingJobs: number;
    applications: number;
    selections: number;
  };
  funnel: AdminStats['funnel'];
  signupPaths: Counts;
  firstResponseDays: number;
  jobTypes: Counts;
  platforms: Counts;
  countries: Counts;
  operations: AdminStats['operations'];
  consent: AdminStats['consent'];
  topJobs: Array<Omit<TopJob, 'views'>>;
};

const round1 = (value: number) => Math.round(value * 10) / 10;

// A6 통계: admin_stats RPC 한 번으로 읽는다. RPC 가 관리자인지 확인하고 개수·비율만 돌려준다.
export async function readAdminStats(query: StatsQuery): Promise<AdminStats> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc('admin_stats', {
    p_from: query.from,
    p_to: query.to,
  });
  if (error || !data) throw new Error(error?.message ?? 'admin_stats failed');
  const raw = data as unknown as Raw;

  const platformCounts: Counts = {};
  for (const [key, count] of Object.entries(raw.platforms)) {
    const mapped = PLATFORMS[key] ?? 'other';
    platformCounts[mapped] = (platformCounts[mapped] ?? 0) + count;
  }
  const countryCounts: Counts = {};
  for (const [key, count] of Object.entries(raw.countries)) {
    const mapped = (COUNTRIES as string[]).includes(key) ? key : 'other';
    countryCounts[mapped] = (countryCounts[mapped] ?? 0) + count;
  }
  const rows = <K extends string>(keys: readonly K[], counts: Counts): BreakdownRow<K>[] =>
    keys.map((key) => ({ key, count: counts[key] ?? 0 }));
  const otherRow = <K extends string>(key: K, counts: Counts) =>
    counts[key] ? [{ key, count: counts[key] }] : [];

  const { totals } = raw;
  return {
    query,
    days: raw.days,
    totals: {
      ...totals,
      applicationsPerJob:
        totals.jobsPosted > 0 ? round1(totals.applications / totals.jobsPosted) : 0,
      selectionRate: totals.applications > 0 ? totals.selections / totals.applications : 0,
    },
    funnel: raw.funnel,
    signupPaths: {
      kakao: raw.signupPaths.kakao ?? 0,
      email: raw.signupPaths.email ?? 0,
      google: raw.signupPaths.google ?? 0,
    },
    firstResponseDays: raw.firstResponseDays,
    categories: rows(JOB_TYPES, raw.jobTypes),
    platforms: [
      ...rows(['tiktok', 'instagram', 'youtube'] as const, platformCounts),
      ...otherRow('other' as StatsPlatform, platformCounts),
    ],
    countries: [
      ...rows(COUNTRIES, countryCounts),
      ...otherRow('other' as StatsCountry, countryCounts),
    ],
    operations: raw.operations,
    consent: raw.consent,
    topJobs: raw.topJobs.map((job) => ({ ...job, views: null })),
  };
}
