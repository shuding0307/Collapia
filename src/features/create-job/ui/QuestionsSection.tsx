'use client';

import { useTranslations } from 'next-intl';

import { Badge, Button, Checkbox, Field, Input, Notice, Select } from '@/shared/ui';

import { JOB_LIMITS, type QuestionDraft, type QuestionDraftKind } from '../model/draft';
import {
  buildPresetQuestions,
  QUESTION_PRESET_KEYS,
  type QuestionPresetKey,
} from '../model/presets';

import { FormSection } from './FormSection';
import type { SectionProps } from './section-types';

const KINDS: QuestionDraftKind[] = ['yes_no', 'short_text', 'long_text', 'choice', 'number', 'url'];

function move<T>(list: T[], from: number, to: number) {
  const next = [...list];
  const [item] = next.splice(from, 1);
  if (item !== undefined) next.splice(to, 0, item);
  return next;
}

// 5. 지원서 질문: 회사가 직접 만드는 질문 (최대 10개). 필수·자동 불합격 조건은 크리에이터에게 보이지 않는다.
// 게시 중 공고에 지원자가 생기면 기존 질문은 잠기고 새 질문은 선택 질문으로만 더한다 (API 3-5).
export function QuestionsSection({ draft, errors, onChange, locks }: SectionProps) {
  const t = useTranslations('jobCreate.questions');
  const tPreset = useTranslations('jobCreate.questions.presetText');
  const questions = draft.questions;
  const lockedIds = new Set(locks?.lockedQuestionIds ?? []);
  const onlyOptional = lockedIds.size > 0;

  function patch(id: string, change: Partial<QuestionDraft>) {
    onChange({
      questions: questions.map((item) => (item.id === id ? { ...item, ...change } : item)),
    });
  }

  function addPreset(key: QuestionPresetKey) {
    const room = JOB_LIMITS.questionsMax - questions.length;
    const texts = {
      canvasAccount: tPreset('canvas.account'),
      canvasDaily: tPreset('canvas.daily'),
      deviceLabel: tPreset('device.label'),
      deviceIphone: tPreset('device.iphone'),
      deviceGalaxy: tPreset('device.galaxy'),
    };
    const added = buildPresetQuestions(key, texts).slice(0, room);
    onChange({
      questions: [
        ...questions,
        ...(onlyOptional ? added.map((question) => ({ ...question, required: false })) : added),
      ],
    });
  }

  return (
    <FormSection
      id="job-questions"
      number={5}
      title={t('title')}
      aside={t('aside', { max: JOB_LIMITS.questionsMax })}
      action={
        <Select
          aria-label={t('loadPreset')}
          value=""
          className="w-48"
          onChange={(event) =>
            event.target.value && addPreset(event.target.value as QuestionPresetKey)
          }
        >
          <option value="">{t('loadPreset')}</option>
          {QUESTION_PRESET_KEYS.map((key) => (
            <option key={key} value={key}>
              {t(`presets.${key}`)}
            </option>
          ))}
        </Select>
      }
    >
      <p className="text-sm text-neutral-600">{t('intro')}</p>
      {onlyOptional && <Notice>{t('lockedNotice')}</Notice>}

      {draft.jobType === 'canvas_ugc' && (
        <div className="flex items-center justify-between gap-3 rounded-card border border-neutral-200 bg-neutral-50 p-4 text-sm">
          <p className="text-neutral-900">{t('canvasAuto')}</p>
          <Badge>{t('autoAdded')}</Badge>
        </div>
      )}

      {errors.questions && (
        <p role="alert" className="text-sm text-danger">
          {errors.questions}
        </p>
      )}

      {questions.map((question, index) => {
        const key = `questions.${index}`;
        const isLocked = lockedIds.has(question.id);
        const previous = questions[index - 1];
        return (
          <fieldset
            key={question.id}
            disabled={isLocked}
            className="flex min-w-0 flex-col gap-3 rounded-card border border-neutral-200 p-4 disabled:bg-neutral-50"
          >
            <div className="grid items-start gap-3 md:grid-cols-[1fr_10rem]">
              <Field
                label={t('questionLabel', { n: index + 1 })}
                htmlFor={`q-label-${question.id}`}
                error={errors[`${key}.label`]}
              >
                <Input
                  id={`q-label-${question.id}`}
                  value={question.label}
                  maxLength={JOB_LIMITS.questionLabel}
                  onChange={(event) => patch(question.id, { label: event.target.value })}
                />
              </Field>
              <Field label={t('kind')} htmlFor={`q-kind-${question.id}`}>
                <Select
                  id={`q-kind-${question.id}`}
                  value={question.kind}
                  onChange={(event) =>
                    patch(question.id, {
                      kind: event.target.value as QuestionDraftKind,
                      options:
                        event.target.value === 'choice' && question.options.length === 0
                          ? ['', '']
                          : question.options,
                    })
                  }
                >
                  {KINDS.map((kind) => (
                    <option key={kind} value={kind}>
                      {t(`kinds.${kind}`)}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>

            {question.kind === 'choice' && (
              <div className="flex flex-col gap-2">
                {question.options.map((option, optionIndex) => (
                  <div key={optionIndex} className="flex items-center gap-2">
                    <Input
                      aria-label={t('optionItem', { n: optionIndex + 1 })}
                      value={option}
                      maxLength={JOB_LIMITS.optionLabel}
                      onChange={(event) =>
                        patch(question.id, {
                          options: question.options.map((item, i) =>
                            i === optionIndex ? event.target.value : item,
                          ),
                        })
                      }
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={t('removeOption', { n: optionIndex + 1 })}
                      onClick={() =>
                        patch(question.id, {
                          options: question.options.filter((_, i) => i !== optionIndex),
                        })
                      }
                    >
                      {t('remove')}
                    </Button>
                  </div>
                ))}
                {errors[`${key}.options`] && (
                  <p role="alert" className="text-xs text-danger">
                    {errors[`${key}.options`]}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-3">
                  {question.options.length < JOB_LIMITS.questionOptionsMax && (
                    <Button
                      size="sm"
                      onClick={() => patch(question.id, { options: [...question.options, ''] })}
                    >
                      {t('addOption')}
                    </Button>
                  )}
                  <Checkbox
                    label={t('allowMultiple')}
                    checked={question.allowMultiple}
                    onChange={() => patch(question.id, { allowMultiple: !question.allowMultiple })}
                  />
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <Checkbox
                label={t('required')}
                checked={question.required}
                disabled={onlyOptional}
                onChange={() => patch(question.id, { required: !question.required })}
              />
              {question.kind === 'yes_no' && (
                <Checkbox
                  label={t('knockoutOnNo')}
                  checked={question.knockoutOnNo}
                  onChange={() => patch(question.id, { knockoutOnNo: !question.knockoutOnNo })}
                />
              )}
              {question.kind === 'number' && (
                <label className="flex items-center gap-2 text-sm text-neutral-900">
                  {t('minValue')}
                  <Input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    value={question.minValue}
                    aria-invalid={errors[`${key}.minValue`] ? true : undefined}
                    className="h-9 w-24 tabular-nums"
                    onChange={(event) => patch(question.id, { minValue: event.target.value })}
                  />
                </label>
              )}
              <div className="ml-auto flex flex-wrap gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={index === 0 || (previous !== undefined && lockedIds.has(previous.id))}
                  onClick={() => onChange({ questions: move(questions, index, index - 1) })}
                >
                  {t('moveUp')}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={index === questions.length - 1}
                  onClick={() => onChange({ questions: move(questions, index, index + 1) })}
                >
                  {t('moveDown')}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={questions.length >= JOB_LIMITS.questionsMax}
                  onClick={() => {
                    const copy = {
                      ...question,
                      id: `new-${crypto.randomUUID()}`,
                      options: [...question.options],
                    };
                    const next = [...questions];
                    next.splice(index + 1, 0, copy);
                    onChange({ questions: next });
                  }}
                >
                  {t('duplicate')}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    onChange({ questions: questions.filter((item) => item.id !== question.id) })
                  }
                >
                  {t('remove')}
                </Button>
              </div>
            </div>
          </fieldset>
        );
      })}

      <Button
        size="sm"
        className="self-start"
        disabled={questions.length >= JOB_LIMITS.questionsMax}
        onClick={() =>
          onChange({
            questions: [
              ...questions,
              {
                id: `new-${crypto.randomUUID()}`,
                kind: 'yes_no',
                label: '',
                required: false,
                knockoutOnNo: false,
                minValue: '',
                options: [],
                allowMultiple: false,
              },
            ],
          })
        }
      >
        {t('add')}
      </Button>
    </FormSection>
  );
}
