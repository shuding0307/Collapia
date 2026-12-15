import 'server-only';

import { getTranslations } from 'next-intl/server';

import { createSupabaseServerClient } from '@/shared/api/supabase/server';

import { isApplicantStatus, type Applicant } from '../model/types';

const DAY_MS = 24 * 60 * 60 * 1000;

// DB 시각(UTC)을 화면이 쓰는 서울 시각 "YYYY-MM-DDTHH:mm" 으로
export function toSeoulMinute(iso: string) {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
    .format(new Date(iso))
    .replace(' ', 'T');
}

type CreatorEmbed = {
  handle: string;
  face_visibility: Applicant['creator']['faceVisibility'];
  profiles: { display_name: string | null; country: string | null; languages: string[] } | null;
} | null;

type QuestionRow = {
  id: string;
  kind: string;
  label: string;
  options: { id: string; label: string }[] | null;
};

type AuthorEmbed = { display_name: string | null } | null;

const FACE_MATCH: Record<string, Applicant['creator']['faceVisibility'][]> = {
  required: ['yes', 'any'],
  not_allowed: ['no', 'any'],
};

// 13 지원자 관리: 그 공고의 지원자 (RLS 로 그 브랜드 멤버·관리자만 읽힌다). 취소·만료된 지원은 보드에 없고 "재지원" 표시에만 쓴다.
export async function readApplicants(jobId: string, viewerId: string): Promise<Applicant[]> {
  const supabase = await createSupabaseServerClient();
  const [{ data: job }, { data: rows }, { data: questions }, t] = await Promise.all([
    supabase
      .from('jobs')
      .select('languages, countries, face_requirement')
      .eq('id', jobId)
      .maybeSingle(),
    supabase
      .from('applications')
      .select(
        `id, creator_id, status, meets_requirements, created_at, status_changed_at, rejection_reason_code, rejection_reason,
         creator_profiles(handle, face_visibility, profiles!creator_profiles_profile_id_fkey(display_name, country, languages))`,
      )
      .eq('job_id', jobId)
      .order('created_at', { ascending: false }),
    supabase
      .from('job_questions')
      .select('id, kind, label, options')
      .eq('job_id', jobId)
      .order('sort_order')
      .order('created_at'),
    getTranslations('apply.questions'),
  ]);
  if (!job || !rows) return [];

  const visible = rows.filter((row) => isApplicantStatus(row.status));
  const ids = visible.map((row) => row.id);
  if (ids.length === 0) return [];

  const [samples, portfolio, answers, notes, feedback] = await Promise.all([
    supabase
      .from('application_samples')
      .select('application_id, url, created_at')
      .in('application_id', ids)
      .order('created_at'),
    supabase
      .from('application_portfolio_items')
      .select('application_id, sort_order, title_snapshot, url_snapshot')
      .in('application_id', ids)
      .order('sort_order'),
    supabase
      .from('application_answers')
      .select('application_id, question_id, value, passes_knockout')
      .in('application_id', ids),
    supabase
      .from('application_notes')
      .select('id, application_id, author_id, body, created_at, profiles(display_name)')
      .in('application_id', ids)
      .order('created_at'),
    supabase
      .from('application_feedback')
      .select('id, application_id, body, created_at, read_at, profiles(display_name)')
      .in('application_id', ids)
      .order('created_at'),
  ]);

  const group = <T extends { application_id: string }>(items: T[] | null) => {
    const map = new Map<string, T[]>();
    for (const item of items ?? []) {
      map.set(item.application_id, [...(map.get(item.application_id) ?? []), item]);
    }
    return map;
  };
  const samplesBy = group(samples.data);
  const portfolioBy = group(portfolio.data);
  const answersBy = group(answers.data);
  const notesBy = group(notes.data);
  const feedbackBy = group(feedback.data);
  const questionList = (questions ?? []) as unknown as QuestionRow[];

  // 답변 값(jsonb)을 화면 문장으로: 예/아니요, 선택지 이름, 숫자, 글. 글 답변만 언어를 붙여 "번역 보기" 대상으로 둔다.
  function formatAnswer(question: QuestionRow, value: unknown): Applicant['answers'][number] {
    const label = (id: unknown) =>
      question.options?.find((option) => option.id === id)?.label ?? '';
    switch (question.kind) {
      case 'yes_no':
        return { question: question.label, answer: value === true ? t('yes') : t('no') };
      case 'single_choice':
        return { question: question.label, answer: label(value) };
      case 'multi_choice':
        return {
          question: question.label,
          answer: Array.isArray(value) ? value.map(label).join(', ') : '',
        };
      case 'number':
        return { question: question.label, answer: String(value) };
      default: {
        const text = typeof value === 'string' ? value : '';
        return {
          question: question.label,
          answer: text,
          lang: /[가-힣]/.test(text) ? 'ko' : 'en',
        };
      }
    }
  }

  const now = Date.now();

  return visible.map((row): Applicant => {
    const creator = row.creator_profiles as unknown as CreatorEmbed;
    const country = creator?.profiles?.country ?? '';
    const languages = creator?.profiles?.languages ?? [];
    const face = creator?.face_visibility ?? 'any';
    const rowAnswers = answersBy.get(row.id) ?? [];
    const rowFeedback = feedbackBy.get(row.id) ?? [];
    const firstFeedbackAt = rowFeedback[0]?.created_at ?? null;

    const failed: Applicant['requirements']['failed'] = [];
    if (job.languages.length > 0 && !languages.some((code) => job.languages.includes(code))) {
      failed.push('language');
    }
    if (job.countries.length > 0 && !job.countries.includes(country)) failed.push('country');
    const allowedFaces = job.face_requirement ? FACE_MATCH[job.face_requirement] : undefined;
    if (allowedFaces && !allowedFaces.includes(face)) failed.push('face');
    if (!row.meets_requirements || rowAnswers.some((answer) => !answer.passes_knockout)) {
      failed.push('question');
    }

    const changedAt = toSeoulMinute(row.status_changed_at);
    const status = row.status as Applicant['status'];

    return {
      id: row.id,
      creator: {
        handle: creator?.handle ?? '',
        name: creator?.profiles?.display_name ?? creator?.handle ?? '',
        country,
        languages,
        faceVisibility: face,
      },
      status,
      appliedOn: toSeoulMinute(row.created_at).slice(0, 10),
      reapplied: rows.some(
        (other) =>
          other.id !== row.id &&
          other.creator_id === row.creator_id &&
          other.created_at < row.created_at,
      ),
      samples: (samplesBy.get(row.id) ?? []).map((sample) => ({
        url: sample.url,
        addedOn: toSeoulMinute(sample.created_at).slice(0, 10),
        afterFeedback: firstFeedbackAt !== null && sample.created_at > firstFeedbackAt,
      })),
      requirements: { failed },
      answers: questionList.flatMap((question) => {
        const answer = rowAnswers.find((item) => item.question_id === question.id);
        return answer ? [formatAnswer(question, answer.value)] : [];
      }),
      portfolio: (portfolioBy.get(row.id) ?? []).map((item) => ({
        id: `${row.id}-${item.sort_order}`,
        title: item.title_snapshot ?? item.url_snapshot,
        url: item.url_snapshot,
      })),
      selectedOn: status === 'selected' ? changedAt.slice(0, 10) : null,
      rejection:
        status === 'rejected'
          ? {
              code: row.rejection_reason_code,
              note: row.rejection_reason,
              at: changedAt,
              canReopen: now - Date.parse(row.status_changed_at) < DAY_MS,
            }
          : null,
      notes: (notesBy.get(row.id) ?? []).map((note) => ({
        id: note.id,
        authorName: (note.profiles as unknown as AuthorEmbed)?.display_name ?? '',
        body: note.body,
        at: toSeoulMinute(note.created_at),
        isMine: note.author_id === viewerId,
      })),
      feedbacks: rowFeedback.map((item) => ({
        id: item.id,
        authorName: (item.profiles as unknown as AuthorEmbed)?.display_name ?? '',
        body: item.body,
        at: toSeoulMinute(item.created_at),
        readAt: item.read_at ? toSeoulMinute(item.read_at) : null,
      })),
    };
  });
}
