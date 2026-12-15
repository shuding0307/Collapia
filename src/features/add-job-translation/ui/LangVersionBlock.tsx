'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import type { AdminJobLang, AdminJobLangVersion } from '@/entities/admin';
import { Badge, Button, ConfirmDialog, Field, Input, Notice, Textarea } from '@/shared/ui';

import { setJobTranslation } from '../api/setJobTranslation.action';

interface Props {
  jobId: string;
  lang: AdminJobLang;
  version: AdminJobLangVersion | null;
  /** 번역할 원문 (다른 언어 버전) */
  original: AdminJobLangVersion | null;
  /** 운영팀이 올리거나 고칠 수 있는지 (회사가 쓴 버전 · 임시저장은 false) */
  canTranslate: boolean;
  onSaved: (version: AdminJobLangVersion | null) => void;
}

const TITLE_MAX = 100;
const BRIEF_MAX = 5000;

// 한 언어 버전: 있으면 제목 · 브리프와 출처 배지, 없으면 "다른 언어 버전이 보여요".
// 운영팀이 올릴 수 있는 언어면 원문을 펼쳐 보며 번역을 입력한다. 지우기는 한 번 더 묻는다.
export function LangVersionBlock({ jobId, lang, version, original, canTranslate, onSaved }: Props) {
  const t = useTranslations('adminJobs.translation');
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState(version?.title ?? '');
  const [brief, setBrief] = useState(version?.brief ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<{ tone: 'info' | 'warning'; text: string } | null>(null);
  const [isRemoveOpen, setIsRemoveOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const idPrefix = `job-${lang}`;

  function save(next: { title: string; brief: string }) {
    startTransition(async () => {
      const result = await setJobTranslation(jobId, lang, next);
      setIsRemoveOpen(false);
      if (result.ok) {
        setErrors({});
        setIsEditing(false);
        setTitle(result.data.version?.title ?? '');
        setBrief(result.data.version?.brief ?? '');
        setNotice({ tone: 'info', text: result.data.version ? t('saved') : t('removed') });
        onSaved(result.data.version);
      } else {
        setErrors(result.fieldErrors ?? {});
        setNotice(result.fieldErrors ? null : { tone: 'warning', text: result.message });
      }
    });
  }

  return (
    <div className="flex flex-col gap-3 rounded-control border border-neutral-200 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium text-neutral-900">{t(`langs.${lang}`)}</span>
        {version && (
          <Badge tone="neutral">
            {version.source === 'admin' ? t('sourceAdmin') : t('sourceBrand')}
          </Badge>
        )}
      </div>
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}

      {!isEditing &&
        (version ? (
          <div className="flex flex-col gap-1 text-sm">
            <p lang={lang} className="font-medium text-neutral-900">
              {version.title}
            </p>
            <p lang={lang} className="leading-relaxed whitespace-pre-line text-neutral-700">
              {version.brief}
            </p>
          </div>
        ) : (
          <p className="text-sm text-neutral-600">{t('none')}</p>
        ))}

      {isEditing && (
        <div className="flex flex-col gap-3">
          {original && (
            <details className="rounded-control bg-neutral-50 p-3 text-sm" open>
              <summary className="cursor-pointer text-neutral-600">{t('original')}</summary>
              <p className="mt-2 font-medium text-neutral-900">{original.title}</p>
              <p className="mt-1 leading-relaxed whitespace-pre-line text-neutral-700">
                {original.brief}
              </p>
            </details>
          )}
          <Field label={t('titleField')} htmlFor={`${idPrefix}-title`} error={errors.title}>
            <Input
              id={`${idPrefix}-title`}
              lang={lang}
              value={title}
              maxLength={TITLE_MAX}
              onChange={(event) => setTitle(event.target.value)}
            />
          </Field>
          <Field
            label={t('briefField')}
            htmlFor={`${idPrefix}-brief`}
            error={errors.brief}
            hint={t('count', { count: brief.length, max: BRIEF_MAX })}
          >
            <Textarea
              id={`${idPrefix}-brief`}
              lang={lang}
              rows={8}
              value={brief}
              maxLength={BRIEF_MAX}
              onChange={(event) => setBrief(event.target.value)}
            />
          </Field>
        </div>
      )}

      {canTranslate && (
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
                  setTitle(version?.title ?? '');
                  setBrief(version?.brief ?? '');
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
                {version ? t('edit') : t('add')}
              </Button>
              {version && (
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
      )}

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
    </div>
  );
}
