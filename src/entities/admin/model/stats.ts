import { ADMIN_MOCK_TODAY } from './verification';

// A6 통계 (spec/admin.md A6). 영상 조회수는 다루지 않고, 개인을 알아볼 수 있는 값도 보여주지 않는다.
export const STATS_RANGES = ['7d', '30d', '90d', 'custom'] as const;
export type StatsRange = (typeof STATS_RANGES)[number];

// 목업 자료는 오늘로부터 90일 전까지만 있다.
export const STATS_MAX_DAYS = 90;

export interface StatsQuery {
  range: StatsRange;
  /** 직접 선택일 때의 시작·끝 ("YYYY-MM-DD") */
  from: string;
  to: string;
}

function shiftDate(date: string, days: number) {
  return new Date(Date.parse(date) + days * 86_400_000).toISOString().slice(0, 10);
}

// 고를 수 있는 가장 이른 날 (오늘로부터 90일 전까지)
export function statsEarliest(today: string) {
  return shiftDate(today, -(STATS_MAX_DAYS - 1));
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// 주소 쿼리에서 기간을 읽는다. 값이 이상하면 30일로 돌아간다.
export function parseStatsQuery(
  params: Record<string, string | string[] | undefined>,
  today: string = ADMIN_MOCK_TODAY,
): StatsQuery {
  const pick = (key: string) => {
    const value = params[key];
    return typeof value === 'string' ? value : undefined;
  };
  const range = STATS_RANGES.find((item) => item === pick('range')) ?? '30d';
  const earliest = statsEarliest(today);
  if (range === 'custom') {
    const from = pick('from');
    const to = pick('to');
    if (
      from &&
      to &&
      DATE_PATTERN.test(from) &&
      DATE_PATTERN.test(to) &&
      !Number.isNaN(Date.parse(from)) &&
      !Number.isNaN(Date.parse(to)) &&
      from <= to &&
      from >= earliest &&
      to <= today
    ) {
      return { range, from, to };
    }
    return { range: '30d', from: shiftDate(today, -29), to: today };
  }
  const days = range === '7d' ? 7 : range === '90d' ? 90 : 30;
  return { range, from: shiftDate(today, -(days - 1)), to: today };
}

export const STATS_EARLIEST = statsEarliest(ADMIN_MOCK_TODAY);
export const STATS_LATEST = ADMIN_MOCK_TODAY;

export interface DailyStat {
  /** "YYYY-MM-DD" */
  date: string;
  creators: number;
  companies: number;
  managers: number;
  jobs: number;
  applications: number;
  selections: number;
  /** 그날까지 누적 인증 브랜드 수 */
  verifiedBrands: number;
}

// 공고에는 카테고리가 없어서 공고 유형(job_type)으로 나눈다
export type StatsCategory = 'canvas_ugc' | 'single_ugc' | 'review_unboxing';
export type StatsPlatform = 'tiktok' | 'instagram' | 'youtube' | 'naverClip' | 'other';
export type StatsCountry = 'KR' | 'US' | 'JP' | 'VN' | 'other';

export interface BreakdownRow<K extends string> {
  key: K;
  count: number;
}

export interface TopJob {
  id: string;
  title: string;
  brandName: string;
  /** 공고 조회수는 아직 모으지 않는다 (열린 결정). 모으기 전에는 null */
  views: number | null;
  applications: number;
  selections: number;
}

export interface AdminStats {
  query: StatsQuery;
  days: DailyStat[];
  totals: {
    members: number;
    membersGained: number;
    jobsPosted: number;
    rollingJobs: number;
    applications: number;
    applicationsPerJob: number;
    selections: number;
    selectionRate: number;
  };
  funnel: {
    signups: number;
    profileCompleted: number;
    firstApplication: number;
    firstSelection: number;
    reselected: number;
  };
  signupPaths: { kakao: number; email: number; google: number };
  firstResponseDays: number;
  categories: BreakdownRow<StatsCategory>[];
  platforms: BreakdownRow<StatsPlatform>[];
  countries: BreakdownRow<StatsCountry>[];
  operations: {
    openChatRooms: number;
    offerAcceptRate: number;
    reportsReceived: number;
    reportsHandled: number;
    verificationApprovalDays: number;
  };
  consent: { activityEmail: number; promoEmail: number; marketingData: number };
  topJobs: TopJob[];
}
