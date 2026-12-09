import 'server-only';

import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { toMajorUnits } from '@/shared/lib';

import {
  EMPTY_JOB_DRAFT,
  type JobDraft,
  type QuestionDraft,
  type QuestionDraftKind,
} from '../model/draft';

const DAY = 24 * 60 * 60 * 1000;

function toKstDate(iso: string) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date(iso));
}

function toQuestionDraft(row: {
  id: string;
  kind: string;
  label: string;
  required: boolean;
  options: unknown;
  knockout: unknown;
}): QuestionDraft {
  const isChoice = row.kind === 'single_choice' || row.kind === 'multi_choice';
  const knockout = (row.knockout ?? {}) as { equals?: boolean; min?: number };
  const options = Array.isArray(row.options)
    ? (row.options as { label?: string }[]).map((option) => option.label ?? '')
    : [];
  return {
    id: row.id,
    kind: (isChoice ? 'choice' : row.kind) as QuestionDraftKind,
    label: row.label,
    required: row.required,
    knockoutOnNo: row.kind === 'yes_no' && knockout.equals === true,
    minValue: row.kind === 'number' && knockout.min !== undefined ? String(knockout.min) : '',
    options,
    allowMultiple: row.kind === 'multi_choice',
  };
}

// 저장한 공고를 07 폼 값으로 되돌린다. 그 브랜드 멤버만 임시저장·마감 공고를 읽는다 (RLS).
// 캔버스 UGC 의 자동 질문(preset)은 저장할 때 다시 넣으므로 폼에는 직접 만든 질문만 담는다.
async function readJobForm(jobId: string) {
  const supabase = await createSupabaseServerClient();
  const { data: job } = await supabase
    .from('jobs')
    .select(
      'org_id, status, title, job_type, brief, reference_video_urls, headcount, pay_type, pay_amount, currency, face_requirement, languages, countries, platforms, other_platforms, video_length_sec, video_count, is_rolling, deadline, product_shipping, usage_rights, sample_required',
    )
    .eq('id', jobId)
    .maybeSingle();
  if (!job) return null;

  const [questions, steps] = await Promise.all([
    supabase.rpc('get_job_questions_for_brand', { p_job_id: jobId }),
    supabase.from('job_warmup_steps').select('*').eq('job_id', jobId).order('sort_order'),
  ]);

  const currency = job.currency ?? EMPTY_JOB_DRAFT.currency;
  const draft: JobDraft = {
    ...EMPTY_JOB_DRAFT,
    orgId: job.org_id,
    title: job.title ?? '',
    jobType: job.job_type ?? EMPTY_JOB_DRAFT.jobType,
    headcount: job.headcount === null ? '' : String(job.headcount),
    payType: job.pay_type ?? EMPTY_JOB_DRAFT.payType,
    payAmount: job.pay_amount === null ? '' : String(toMajorUnits(job.pay_amount, currency)),
    currency,
    videosPerCreator: job.video_count === null ? '' : String(job.video_count),
    videoLengthSec: job.video_length_sec === null ? '' : String(job.video_length_sec),
    isRolling: job.is_rolling,
    deadline: job.deadline ? toKstDate(job.deadline) : '',
    deadlineDaysLeft: job.deadline
      ? Math.max(0, Math.floor((new Date(job.deadline).getTime() - Date.now()) / DAY))
      : null,
    platforms: job.platforms,
    otherPlatforms: job.other_platforms,
    faceRequirement: job.face_requirement,
    languages: job.languages,
    countries: job.countries,
    productShipping: job.product_shipping,
    sampleRequired: job.sample_required,
    usageRights: job.usage_rights ?? EMPTY_JOB_DRAFT.usageRights,
    brief: job.brief ?? '',
    referenceUrls: job.reference_video_urls,
    questions: (questions.data ?? []).filter((row) => row.preset_key === null).map(toQuestionDraft),
    warmupSteps: (steps.data ?? []).map((step) => ({
      id: step.id,
      title: step.title,
      description: step.description ?? '',
      platform: step.platform ?? '',
      requireAccountLink: step.require_account_link,
      requirePhoto: step.require_photo,
      requireNote: step.require_note,
    })),
  };
  return { status: job.status, draft };
}

// 임시저장 "이어서 작성"
export async function loadJobDraft(jobId: string): Promise<JobDraft | null> {
  const form = await readJobForm(jobId);
  return form?.status === 'draft' ? form.draft : null;
}

export interface OpenJobForm {
  draft: JobDraft;
  /** 지원자가 생겨 바꿀 수 없는 질문 id (지원자가 없으면 빈 목록). 취소한 지원도 답변이 남아 있어 센다 */
  lockedQuestionIds: string[];
}

// 게시 중 공고 수정. 마감·임시저장 공고는 null (임시저장은 이어서 작성으로).
export async function loadOpenJob(jobId: string): Promise<OpenJobForm | null> {
  const form = await readJobForm(jobId);
  if (form?.status !== 'open') return null;
  const supabase = await createSupabaseServerClient();
  const { count } = await supabase
    .from('applications')
    .select('id', { count: 'exact', head: true })
    .eq('job_id', jobId);
  return {
    draft: form.draft,
    lockedQuestionIds: (count ?? 0) > 0 ? form.draft.questions.map((question) => question.id) : [],
  };
}
