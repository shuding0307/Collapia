import {
  STATS_EARLIEST,
  STATS_LATEST,
  type AdminStats,
  type DailyStat,
  type StatsQuery,
} from '../model/stats';

// TODO(6단계): 집계 뷰·RPC (admin_stats) 로 바꾼다. 지금은 날짜별로 정해진 값이 나오는 화면 퍼블리싱용 목업이다.
const DAY = 86_400_000;

// 같은 날짜는 항상 같은 값이 나오는 간단한 흔들림 (0 ~ 1)
function wobble(index: number, salt: number) {
  const x = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function buildAllDays(): DailyStat[] {
  const start = Date.parse(STATS_EARLIEST);
  const end = Date.parse(STATS_LATEST);
  const days: DailyStat[] = [];
  let verified = 8;
  for (let time = start, i = 0; time <= end; time += DAY, i += 1) {
    const growth = 1 + i / 90;
    const creators = Math.round((0.6 + wobble(i, 1) * 1.6) * growth);
    const companies = wobble(i, 2) > 0.8 ? 1 : 0;
    const managers = wobble(i, 3) > 0.88 ? 1 : 0;
    const jobs = wobble(i, 4) > 0.45 ? 1 : 0;
    const applications = Math.round((6 + wobble(i, 5) * 6) * growth);
    const selections = Math.round(wobble(i, 6) * 1.6 + 0.4);
    if (wobble(i, 7) > 0.8) verified += 1;
    days.push({
      date: new Date(time).toISOString().slice(0, 10),
      creators,
      companies,
      managers,
      jobs,
      applications,
      selections,
      verifiedBrands: verified,
    });
  }
  return days;
}

const ALL_DAYS = buildAllDays();
// 목업 자료 시작 전에 이미 가입해 있던 회원 수
const MEMBERS_BEFORE_WINDOW = 30;
const allSignups = ALL_DAYS.reduce(
  (total, day) => total + day.creators + day.companies + day.managers,
  0,
);

export async function getAdminStats(query: StatsQuery): Promise<AdminStats> {
  const days = ALL_DAYS.filter((day) => day.date >= query.from && day.date <= query.to);
  const sum = (pick: (day: DailyStat) => number) =>
    days.reduce((total, day) => total + pick(day), 0);
  const creators = sum((d) => d.creators);
  const companies = sum((d) => d.companies);
  const managers = sum((d) => d.managers);
  const jobs = sum((d) => d.jobs);
  const applications = sum((d) => d.applications);
  const selections = sum((d) => d.selections);
  const scale = Math.max(days.length / 30, 0.1);
  const scaled = (value: number) => Math.max(1, Math.round(value * scale));

  const rows = <K extends string>(items: Array<[K, number]>) =>
    items.map(([key, count]) => ({ key, count: scaled(count) }));

  return {
    query,
    days,
    totals: {
      members: MEMBERS_BEFORE_WINDOW + allSignups,
      membersGained: creators + companies + managers,
      jobsPosted: jobs,
      rollingJobs: Math.round(jobs * 0.15),
      applications,
      applicationsPerJob: jobs > 0 ? Math.round((applications / jobs) * 10) / 10 : 0,
      selections,
      selectionRate: applications > 0 ? selections / applications : 0,
    },
    funnel: {
      signups: creators,
      profileCompleted: Math.round(creators * 0.69),
      firstApplication: Math.round(creators * 0.48),
      firstSelection: Math.round(creators * 0.18),
      reselected: Math.round(creators * 0.05),
    },
    signupPaths: { kakao: 0.64, email: 0.36, google: 0 },
    firstResponseDays: 1.8,
    categories: rows([
      ['app', 11],
      ['beauty', 6],
      ['food', 4],
      ['fashion', 3],
      ['game', 2],
      ['other', 1],
    ]),
    platforms: rows([
      ['tiktok', 19],
      ['instagram', 15],
      ['youtube', 9],
      ['naverClip', 4],
      ['other', 2],
    ]),
    countries: rows([
      ['KR', 96],
      ['US', 41],
      ['JP', 17],
      ['VN', 10],
      ['other', 8],
    ]),
    operations: {
      openChatRooms: 212,
      offerAcceptRate: 0.63,
      reportsReceived: scaled(16),
      reportsHandled: scaled(14),
      verificationApprovalDays: 1.4,
    },
    consent: { activityEmail: 0.78, promoEmail: 0.34, marketingData: 0.31 },
    topJobs: [
      {
        id: 'job-003',
        title: '간식 구독 서비스 숏폼',
        brandName: 'Snacko',
        views: scaled(1240),
        applications: scaled(31),
        selections: scaled(6),
      },
      {
        id: 'job-004',
        title: '홈트 앱 30일 챌린지',
        brandName: '핏플랜',
        views: scaled(980),
        applications: scaled(22),
        selections: scaled(8),
      },
      {
        id: 'job-001',
        title: '앱 리뷰 캔버스 UGC · 영상 30개',
        brandName: '핏플랜',
        views: scaled(610),
        applications: scaled(14),
        selections: scaled(1),
      },
    ],
  };
}
