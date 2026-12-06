import 'server-only';

import { getLocale } from 'next-intl/server';

import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { ERROR_CODES, toMinorUnits, type ErrorCode } from '@/shared/lib';
import type { Json } from '@/shared/types/database';

import { JOB_LIMITS, type JobDraft, type QuestionDraft } from '../model/draft';

// 실제 로그인 계정의 공고 저장 (RLS 가 그 브랜드 멤버만 허용한다). 임시저장은 jobs 행 + 질문 + 웜업 단계를 통째로 다시 쓰고, 게시는 publish_job RPC 가 한다.
// TODO(5단계 후반): 여러 테이블에 걸친 임시저장을 RPC 로 묶는다 (dev-plan 1-3). 지금은 순서대로 쓰고 실패하면 거기서 멈춘다.

type DbError = { code?: string; message: string };

export interface JobSaveOutcome {
  error?: ErrorCode;
  jobId?: string;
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

export async function saveJobDraftDb(
  userId: string,
  draft: JobDraft,
  existingJobId: string | null,
): Promise<JobSaveOutcome> {
  const supabase = await createSupabaseServerClient();

  const amount = draft.payAmount.trim();
  const isCanvas = draft.jobType === 'canvas_ugc';
  const row = {
    title: draft.title.trim() || null,
    job_type: draft.jobType,
    brief: draft.brief.trim() || null,
    reference_video_urls: draft.referenceUrls.map((url) => url.trim()).filter(Boolean),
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
    video_count: toInt(draft.videosPerCreator),
    is_rolling: draft.isRolling,
    // 마감일은 그날 끝(한국 시간)까지
    deadline: draft.isRolling || draft.deadline === '' ? null : `${draft.deadline}T23:59:59+09:00`,
    product_shipping: draft.productShipping,
    usage_rights: draft.usageRights,
    sample_required: draft.sampleRequired,
    auto_reject_on_knockout: draft.questions.some(
      (question) =>
        (question.kind === 'yes_no' && question.knockoutOnNo) ||
        (question.kind === 'number' && question.minValue.trim() !== ''),
    ),
  };

  let jobId = existingJobId;
  if (jobId) {
    const { data, error } = await supabase
      .from('jobs')
      .update(row)
      .eq('id', jobId)
      .eq('status', 'draft')
      .select('id');
    if (error) return { error: toErrorCode(error) };
    if (!data || data.length === 0) return { error: 'NOT_FOUND' };
  } else {
    const { data, error } = await supabase
      .from('jobs')
      .insert({ org_id: draft.orgId, posted_by: userId, ...row })
      .select('id')
      .single();
    if (error || !data) return { error: error ? toErrorCode(error) : 'INTERNAL' };
    jobId = data.id;
  }

  // 질문·웜업 단계는 통째로 다시 쓴다 (임시저장은 지원자가 없어 잠기지 않는다)
  const clearQuestions = await supabase.from('job_questions').delete().eq('job_id', jobId);
  if (clearQuestions.error) return { error: toErrorCode(clearQuestions.error), jobId };
  const presets = isCanvas ? await canvasPresetQuestions(supabase) : [];
  const questions = [
    ...presets,
    ...draft.questions.map((question, index) => ({
      ...toQuestionRow(question, presets.length + index),
      preset_key: null as string | null,
    })),
  ];
  if (questions.length > 0) {
    const inserted = await supabase
      .from('job_questions')
      .insert(questions.map((question) => ({ job_id: jobId, ...question })));
    if (inserted.error) return { error: toErrorCode(inserted.error), jobId };
  }

  const clearSteps = await supabase.from('job_warmup_steps').delete().eq('job_id', jobId);
  if (clearSteps.error) return { error: toErrorCode(clearSteps.error), jobId };
  if (isCanvas && draft.warmupSteps.length > 0) {
    const inserted = await supabase.from('job_warmup_steps').insert(
      draft.warmupSteps.map((step, index) => ({
        job_id: jobId,
        sort_order: index,
        title: step.title.trim(),
        description: step.description.trim() || null,
        platform: step.platform === '' ? null : step.platform,
        require_account_link: step.requireAccountLink,
        require_photo: step.requirePhoto,
        require_note: step.requireNote,
      })),
    );
    if (inserted.error) return { error: toErrorCode(inserted.error), jobId };
  }
  return { jobId };
}

export async function publishJobDb(jobId: string): Promise<{ error?: ErrorCode }> {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc('publish_job', { p_job_id: jobId });
  return error ? { error: toErrorCode(error) } : {};
}

// 캔버스 UGC 는 자동 질문 2개가 들어가서 직접 만드는 질문은 그만큼 줄어든다.
export const CANVAS_AUTO_QUESTIONS = 2;
export const MAX_CUSTOM_QUESTIONS_CANVAS = JOB_LIMITS.questionsMax - CANVAS_AUTO_QUESTIONS;
