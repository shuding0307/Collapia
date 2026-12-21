import 'server-only';

import { getLocale } from 'next-intl/server';

import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { ERROR_CODES, toMinorUnits, type ErrorCode } from '@/shared/lib';
import type { Json } from '@/shared/types/database';

import { JOB_LIMITS, type JobDraft, type QuestionDraft } from '../model/draft';

// 실제 로그인 계정의 공고 저장. 임시저장은 save_job_draft RPC 가 jobs 행 + 질문 + 웜업 단계를 한 트랜잭션으로 통째로 다시 쓰고
// (security invoker 라 RLS 가 그 브랜드 멤버만 허용한다), 게시는 publish_job RPC 가 한다.

type DbError = { code?: string; message: string; details?: string };

export interface JobSaveOutcome {
  error?: ErrorCode;
  jobId?: string;
}

export interface JobUpdateOutcome {
  error?: ErrorCode;
  /** 지원이 생겨서 더 이상 고칠 수 없다 (CONFLICT 중에서도 이 경우만) */
  isLocked?: boolean;
}

function toErrorCode(error: DbError): ErrorCode {
  if ((ERROR_CODES as readonly string[]).includes(error.message)) return error.message as ErrorCode;
  console.error('[job-save] unexpected database error', error.code, error.message);
  return 'INTERNAL';
}

function toInt(text: string) {
  const value = text.trim();
  return value === '' ? null : Number(value);
}

function toQuestionRow(question: QuestionDraft, order: number) {
  const options = question.options.map((option) => option.trim()).filter(Boolean);
  const kind =
    question.kind === 'choice'
      ? question.allowMultiple
        ? ('multi_choice' as const)
        : ('single_choice' as const)
      : question.kind;
  let knockout: Json | null = null;
  if (question.kind === 'yes_no' && question.knockoutOnNo) knockout = { equals: true };
  if (question.kind === 'number' && question.minValue.trim() !== '') {
    knockout = { min: Number(question.minValue.trim()) };
  }
  return {
    sort_order: order,
    kind,
    label: question.label.trim(),
    required: question.required,
    options:
      question.kind === 'choice'
        ? options.map((label, i) => ({ id: `opt_${i + 1}`, label }))
        : null,
    knockout,
  };
}

// 캔버스 UGC 는 "전용 계정 운영 가능 여부"와 "하루 업로드 수"가 자동으로 들어간다 (spec/jobs.md 07). 질문 글은 question_presets 에서 가져온다.
async function canvasPresetQuestions(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
) {
  const locale = await getLocale();
  const { data } = await supabase
    .from('question_presets')
    .select('key, kind, label_ko, label_en, sort_order')
    .eq('job_type', 'canvas_ugc')
    .order('sort_order');
  return (data ?? []).map((preset, index) => ({
    sort_order: index,
    kind: preset.kind,
    label: locale === 'en' ? preset.label_en : preset.label_ko,
    required: true,
    options: null,
    knockout: preset.key === 'dedicated_account' ? { equals: true } : null,
    preset_key: preset.key,
  }));
}

// 임시저장(save_job_draft)과 게시한 공고 수정(update_open_job)이 같이 쓰는 값: 공고 행 + 질문 + 웜업 단계
async function buildJobPayload(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  draft: JobDraft,
) {
  const amount = draft.payAmount.trim();
  const isCanvas = draft.jobType === 'canvas_ugc';
  const row = {
    job_type: draft.jobType,
    // 공고 글 언어별 칸 (비우면 지운다). 대표 글 title · brief 는 DB 트리거가 채운다
    title_en: draft.title.trim() || null,
    brief_en: draft.brief.trim() || null,
    title_ko: draft.titleKo.trim() || null,
    brief_ko: draft.briefKo.trim() || null,
    reference_video_urls: draft.referenceUrls.map((url) => url.trim()).filter(Boolean),
    attachment_paths: draft.attachments.map((item) => item.path),
    attachment_names: draft.attachments.map((item) => item.name),
    headcount: toInt(draft.headcount),
    pay_type: draft.payType,
    pay_amount: amount === '' ? null : toMinorUnits(Number(amount), draft.currency),
    currency: draft.currency,
    face_requirement: draft.faceRequirement,
    languages: draft.languages,
    countries: draft.countries,
    platforms: draft.platforms,
    other_platforms: draft.otherPlatforms.map((value) => value.trim()).filter(Boolean),
    video_length_sec: toInt(draft.videoLengthSec),
    // 1인당 영상 수는 글자 그대로, 숫자만 썼으면 숫자 칸에도 (협업 조건 변경 등은 숫자를 쓴다)
    video_count: /^\d+$/.test(draft.videosPerCreator.trim()) ? toInt(draft.videosPerCreator) : null,
    video_count_text: draft.videosPerCreator.trim() || null,
    is_rolling: draft.isRolling,
    // 마감일은 그날 끝(한국 시간)까지
    deadline: draft.isRolling || draft.deadline === '' ? null : `${draft.deadline}T23:59:59+09:00`,
    product_shipping: draft.productShipping,
    usage_rights: draft.usageRights,
    usage_rights_detail:
      draft.usageRights === 'custom' ? { text: draft.usageRightsText.trim() } : null,
    sample_required: draft.sampleRequired,
    auto_reject_on_knockout: draft.questions.some(
      (question) =>
        (question.kind === 'yes_no' && question.knockoutOnNo) ||
        (question.kind === 'number' && question.minValue.trim() !== ''),
    ),
  };

  const presets = isCanvas ? await canvasPresetQuestions(supabase) : [];
  const questions = [
    ...presets,
    ...draft.questions.map((question, index) => ({
      ...toQuestionRow(question, presets.length + index),
      preset_key: null as string | null,
    })),
  ];
  const steps = isCanvas
    ? draft.warmupSteps.map((step, index) => ({
        sort_order: index,
        title: step.title.trim(),
        description: step.description.trim() || null,
        platform: step.platform === '' ? null : step.platform,
        require_account_link: step.requireAccountLink,
        require_photo: step.requirePhoto,
        require_note: step.requireNote,
      }))
    : [];

  return {
    p_job: row as unknown as Json,
    p_questions: questions as unknown as Json,
    p_warmup_steps: steps as unknown as Json,
  };
}

export async function saveJobDraftDb(
  draft: JobDraft,
  existingJobId: string | null,
): Promise<JobSaveOutcome> {
  const supabase = await createSupabaseServerClient();
  // 질문·웜업 단계는 save_job_draft 가 공고 행과 한 트랜잭션으로 통째로 다시 쓴다 (실패하면 아무것도 남지 않는다)
  const payload = await buildJobPayload(supabase, draft);
  const { data, error } = await supabase.rpc('save_job_draft', {
    p_job_id: existingJobId ?? undefined,
    p_org_id: draft.orgId,
    ...payload,
  });
  if (error || !data) return { error: error ? toErrorCode(error) : 'INTERNAL' };
  return { jobId: data };
}

// 게시한 공고 수정: 지원이 하나도 없을 때만 DB(update_open_job)가 받는다. 게시할 때와 같은 필수 항목을 DB 가 다시 확인한다.
export async function updateOpenJobDb(draft: JobDraft, jobId: string): Promise<JobUpdateOutcome> {
  const supabase = await createSupabaseServerClient();
  const payload = await buildJobPayload(supabase, draft);
  const { error } = await supabase.rpc('update_open_job', { p_job_id: jobId, ...payload });
  if (!error) return {};
  const code = toErrorCode(error);
  return { error: code, isLocked: code === 'CONFLICT' && error.details === 'has applications' };
}

export async function publishJobDb(jobId: string): Promise<{ error?: ErrorCode }> {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc('publish_job', { p_job_id: jobId });
  return error ? { error: toErrorCode(error) } : {};
}

// 캔버스 UGC 는 자동 질문 2개가 들어가서 직접 만드는 질문은 그만큼 줄어든다.
export const CANVAS_AUTO_QUESTIONS = 2;
export const MAX_CUSTOM_QUESTIONS_CANVAS = JOB_LIMITS.questionsMax - CANVAS_AUTO_QUESTIONS;
