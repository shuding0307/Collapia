import { ADMIN_MOCK_TODAY } from './verification';

// A3 공고 관리 (spec/admin.md A3, policy/reports-and-sanctions)
export const ADMIN_JOB_STATUSES = ['open', 'draft', 'closed', 'hidden'] as const;
export type AdminJobStatus = (typeof ADMIN_JOB_STATUSES)[number];

export const ADMIN_JOB_TABS = ['open', 'draft', 'closed', 'hidden', 'review'] as const;
export type AdminJobTab = (typeof ADMIN_JOB_TABS)[number];

export function parseAdminJobTab(value: string | null | undefined): AdminJobTab {
  return ADMIN_JOB_TABS.find((tab) => tab === value) ?? 'open';
}

// 검토가 필요한 이유: 자동 감지 규칙(초안: 브리프·제목에 전화번호·이메일·메신저 아이디, 보수 0원)과 신고
export const JOB_REVIEW_FLAGS = ['phone', 'email', 'messenger', 'zeroPay', 'reported'] as const;
export type JobReviewFlag = (typeof JOB_REVIEW_FLAGS)[number];

export const ADMIN_JOB_TYPES = ['canvas_ugc', 'single_ugc', 'review_unboxing'] as const;
export type AdminJobType = (typeof ADMIN_JOB_TYPES)[number];

export const ADMIN_JOB_SORTS = ['recent', 'deadline', 'applicants'] as const;
export type AdminJobSort = (typeof ADMIN_JOB_SORTS)[number];

export type AdminJobLang = 'en' | 'ko';

// 공고 글의 한 언어 버전. 회사가 작성 화면에서 쓰거나(brand) 운영팀이 번역해서 올린다(admin) (2026-12-15)
export interface AdminJobLangVersion {
  title: string;
  brief: string;
  source: 'brand' | 'admin';
}

export interface AdminJob {
  id: string;
  title: string;
  /** 공고 페이지 (공개 공고만). 임시저장은 null */
  href: string | null;
  brandName: string;
  brandVerified: boolean;
  registrant: { name: string; role: 'company' | 'manager' };
  jobType: AdminJobType;
  payType: 'per_video' | 'fixed';
  /** 통화별 최소 단위 */
  payAmount: number;
  currency: 'USD' | 'KRW' | 'EUR';
  applicantCount: number;
  /** 마감일 ("YYYY-MM-DD"), 상시모집·임시저장은 null */
  deadline: string | null;
  createdOn: string;
  status: AdminJobStatus;
  /** 아직 처리하지 않은 검토 사유. 비어 있으면 검토 필요가 아니다 */
  reviewFlags: JobReviewFlag[];
  reportCount: number;
  /** 브리프 앞부분 (검토 사유가 된 문장 근처) */
  briefPreview: string;
  /** 언어별 공고 글. 없는 언어는 null (그 언어 화면에는 다른 언어 버전이 보인다) */
  versions: Record<AdminJobLang, AdminJobLangVersion | null>;
  /** 수정 요청을 보냈는지 */
  isEditRequested: boolean;
  /** 숨김 · 수정 요청 때 등록자에게 보인 사유 */
  message: string | null;
  decidedOn: string | null;
}

export function needsReview(job: AdminJob) {
  return job.status !== 'draft' && job.reviewFlags.length > 0;
}

export function matchesAdminJobTab(job: AdminJob, tab: AdminJobTab) {
  return tab === 'review' ? needsReview(job) : job.status === tab;
}

// 숨김을 풀면 마감 전이면 게시 중, 지났으면 마감으로 돌아간다. today 는 실제 공고면 오늘(서울), 목업이면 ADMIN_MOCK_TODAY
export function statusAfterUnhide(
  job: Pick<AdminJob, 'deadline'>,
  today: string = ADMIN_MOCK_TODAY,
): AdminJobStatus {
  return job.deadline && job.deadline < today ? 'closed' : 'open';
}

// 자동 감지 (초안, spec/admin A3): 제목·브리프에 전화번호·이메일·메신저 아이디가 있거나 보수가 0원
const PHONE = /(?:\+?\d{1,3}[\s-]?)?0\d{1,2}[\s-]?\d{3,4}[\s-]?\d{4}/;
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;
const MESSENGER =
  /(?:카톡|카카오톡?|kakao(?:talk)?|라인|line|텔레그램|telegram|위챗|wechat|디엠|dm)\s*(?:id|아이디)?\s*[:：]?\s*@?[\w.-]{3,}/i;

export function detectJobFlags(
  text: string,
  payAmount: number,
): Array<Exclude<JobReviewFlag, 'reported'>> {
  const flags: Array<Exclude<JobReviewFlag, 'reported'>> = [];
  if (PHONE.test(text)) flags.push('phone');
  if (EMAIL.test(text)) flags.push('email');
  if (MESSENGER.test(text)) flags.push('messenger');
  if (payAmount === 0) flags.push('zeroPay');
  return flags;
}

// 검토 사유가 된 문장 근처를 잘라 보여준다. 걸린 곳이 없으면 앞부분
export function briefExcerpt(brief: string, radius = 70): string {
  const hit = [PHONE, EMAIL, MESSENGER]
    .map((pattern) => pattern.exec(brief))
    .find((match) => match !== null);
  if (!hit) return brief.length > radius * 2 ? `${brief.slice(0, radius * 2)}…` : brief;
  const start = Math.max(0, hit.index - radius);
  const end = Math.min(brief.length, hit.index + hit[0].length + radius);
  return `${start > 0 ? '…' : ''}${brief.slice(start, end)}${end < brief.length ? '…' : ''}`;
}

export const JOB_ACTION_MESSAGE_MAX = 500;
