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

// 공고를 07 폼 값으로 되돌린다. accept 가 허용한 상태의 공고만 열린다. 질문은 그 브랜드 멤버만 읽는다 (RPC).
// 캔버스 UGC 의 자동 질문(preset)은 저장할 때 다시 넣으므로 폼에는 직접 만든 질문만 담는다.
async function loadJobForm(
  jobId: string,
  accept: (status: string) => boolean,
): Promise<JobDraft | null> {
  const supabase = await createSupabaseServerClient();
  const { data: job } = await supabase
    .from('jobs')
    .select(
      'org_id, status, title_en, title_ko, job_type, brief_en, brief_ko, reference_video_urls, attachment_paths, attachment_names, headcount, pay_type, pay_amount, currency, face_requirement, languages, countries, platforms, other_platforms, video_length_sec, video_count, is_rolling, deadline, product_shipping, usage_rights, usage_rights_detail, video_count_text, sample_required',
    )
    .eq('id', jobId)
    .maybeSingle();
  if (!job || !accept(job.status)) return null;

  const [questions, steps] = await Promise.all([
    supabase.rpc('get_job_questions_for_brand', { p_job_id: jobId }),
    supabase.from('job_warmup_steps').select('*').eq('job_id', jobId).order('sort_order'),
  ]);

  const currency = job.currency ?? EMPTY_JOB_DRAFT.currency;
  return {
    ...EMPTY_JOB_DRAFT,
    orgId: job.org_id,
    title: job.title_en ?? '',
    titleKo: job.title_ko ?? '',
    jobType: job.job_type ?? EMPTY_JOB_DRAFT.jobType,
    headcount: job.headcount === null ? '' : String(job.headcount),
    payType: job.pay_type ?? EMPTY_JOB_DRAFT.payType,
    payAmount: job.pay_amount === null ? '' : String(toMajorUnits(job.pay_amount, currency)),
    currency,
    videosPerCreator:
      job.video_count_text ?? (job.video_count === null ? '' : String(job.video_count)),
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
    usageRightsText: (job.usage_rights_detail as { text?: string } | null)?.text ?? '',
    brief: job.brief_en ?? '',
    briefKo: job.brief_ko ?? '',
    referenceUrls: job.reference_video_urls,
    attachments: job.attachment_paths.map((path, index) => ({
      path,
      name: job.attachment_names[index] ?? path,
    })),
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
}

// 임시저장 "이어서 작성". 그 브랜드 멤버의 임시저장만 열린다 (RLS + 상태 확인).
export function loadJobDraft(jobId: string) {
  return loadJobForm(jobId, (status) => status === 'draft');
}

// 게시한 공고 수정 (지원자가 생기기 전까지). 지원이 없는지는 호출하는 쪽이 canEditOpenJob 으로 먼저 확인한다.
export function loadOpenJobForEdit(jobId: string) {
  return loadJobForm(jobId, (status) => status === 'open');
}

// "이 내용으로 새 공고 쓰기": 임시저장이 아닌 공고(게시 중 · 마감)의 내용을 새 글의 시작값으로 가져온다.
// 마감일은 지난 날짜일 수 있어 비우고(상시모집은 그대로), 협업 계약 책임 동의는 게시할 때마다 새로 받는다.
export async function loadJobForCopy(jobId: string): Promise<JobDraft | null> {
  const draft = await loadJobForm(jobId, (status) => status !== 'draft');
  if (!draft) return null;
  return {
    ...draft,
    termsAck: false,
    deadline: draft.isRolling ? draft.deadline : '',
    deadlineDaysLeft: null,
  };
}
