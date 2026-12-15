'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import type { AdminJob, AdminJobKoreanVersion } from '@/entities/admin';
import { Badge, Button, ConfirmDialog, Field, Input, Notice, Textarea } from '@/shared/ui';

import { setJobKoreanVersion } from '../api/setJobKoreanVersion.action';

interface Props {
  job: Pick<AdminJob, 'id' | 'status' | 'title' | 'brief' | 'koVersion'>;
  onSaved: (koVersion: AdminJobKoreanVersion | null) => void;
}

const TITLE_MAX = 100;
const BRIEF_MAX = 5000;

// A3 공고 상세의 "한국어 버전": 회사가 한국어 버전을 올리지 않았으면 운영팀이 영어 원문을 보고 직접 번역해 올린다.
// 회사가 올린 한국어 버전도 고치거나 지울 수 있다 (고치면 출처가 운영팀 번역으로 바뀐다). 임시저장 공고는 게시 뒤에.
export function JobKoreanVersionPanel({ job, onSaved }: Props) {
  const t = useTranslations('adminJobs.korean');
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState(job.koVersion?.title ?? '');
  const [brief, setBrief] = useState(job.koVersion?.brief ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<{ tone: 'info' | 'warning'; text: string } | null>(null);
  const [isRemoveOpen, setIsRemoveOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  function save(next: { title: string; brief: string }) {
    startTransition(async () => {
      const result = await setJobKoreanVersion(job.id, next);
      setIsRemoveOpen(false);
      if (result.ok) {
        setErrors({});
        setIsEditing(false);
        setTitle(result.data.koVersion?.title ?? '');
        setBrief(result.data.koVersion?.brief ?? '');
        setNotice({ tone: 'info', text: result.data.koVersion ? t('saved') : t('removed') });
        onSaved(result.data.koVersion);
      } else {
        setErrors(result.fieldErrors ?? {});
        setNotice(result.fieldErrors ? null : { tone: 'warning', text: result.message });
      }
    });
  }

  const heading = (
    <div className="flex flex-wrap items-center gap-2">
      <h3 id="job-korean" className="text-sm font-medium text-neutral-900">
        {t('title')}
      </h3>
      {job.koVersion && (
        <Badge tone="neutral">
          {job.koVersion.source === 'admin' ? t('sourceAdmin') : t('sourceBrand')}
        </Badge>
      )}
    </div>
  );

  if (job.status === 'draft') {
    return (
      <section aria-labelledby="job-korean" className="flex flex-col gap-2">
        {heading}
        <p className="text-sm text-neutral-600">{t('draft')}</p>
      </section>
    );
  }

  return (
    <section aria-labelledby="job-korean" className="flex flex-col gap-3">
      {heading}
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}

      {!isEditing &&
        (job.koVersion ? (
          <div className="flex flex-col gap-2 rounded-control border border-neutral-200 p-3 text-sm">
            <p lang="ko" className="font-medium text-neutral-900">
              {job.koVersion.title}
            </p>
            <p lang="ko" className="leading-relaxed whitespace-pre-line text-neutral-700">
              {job.koVersion.brief}
            </p>
          </div>
        ) : (
          <p className="text-sm text-neutral-600">{t('none')}</p>
        ))}

      {isEditing && (
        <div className="flex flex-col gap-3">
          {/* 번역할 영어 원문 */}
          <details className="rounded-control border border-neutral-200 p-3 text-sm" open>
            <summary className="cursor-pointer text-neutral-600">{t('english')}</summary>
            <p lang="en" className="mt-2 font-medium text-neutral-900">
              {job.title}
            </p>
            <p lang="en" className="mt-1 leading-relaxed whitespace-pre-line text-neutral-700">
              {job.brief}
            </p>
          </details>
          <Field label={t('titleKo')} htmlFor="job-title-ko" error={errors.title}>
            <Input
              id="job-title-ko"
              lang="ko"
              value={title}
              maxLength={TITLE_MAX}
              onChange={(event) => setTitle(event.target.value)}
            />
          </Field>
          <Field
            label={t('briefKo')}
            htmlFor="job-brief-ko"
            error={errors.brief}
            hint={t('count', { count: brief.length, max: BRIEF_MAX })}
          >
            <Textarea
              id="job-brief-ko"
              lang="ko"
              rows={8}
              value={brief}
              maxLength={BRIEF_MAX}
              onChange={(event) => setBrief(event.target.value)}
            />
          </Field>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {isEditing ? (
          <>
            <Button variant="primary" disabled={isPending} onClick={() => save({ title, brief })}>
              {t('save')}
            </Button>
            <Button
              disabled={isPending}
              onClick={() => {
                setIsEditing(false);
                setErrors({});
                setTitle(job.koVersion?.title ?? '');
                setBrief(job.koVersion?.brief ?? '');
              }}
            >
              {t('cancel')}
            </Button>
          </>
        ) : (
          <>
            <Button
              onClick={() => {
                setNotice(null);
                setIsEditing(true);
              }}
            >
              {job.koVersion ? t('edit') : t('add')}
            </Button>
            {job.koVersion && (
              <Button
                variant="ghost"
                className="text-danger"
                disabled={isPending}
                onClick={() => setIsRemoveOpen(true)}
              >
                {t('remove')}
              </Button>
            )}
          </>
        )}
      </div>

      <ConfirmDialog
        isOpen={isRemoveOpen}
        title={t('remove')}
        description={t('removeConfirm')}
        confirmLabel={t('remove')}
        cancelLabel={t('cancel')}
        isPending={isPending}
        onConfirm={() => save({ title: '', brief: '' })}
        onClose={() => setIsRemoveOpen(false)}
      />
    </section>
  );
}
