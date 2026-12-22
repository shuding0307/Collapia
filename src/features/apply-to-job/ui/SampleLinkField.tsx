'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';

import { SAMPLE_RETENTION_NOTICE_ENABLED } from '@/shared/config/features';
import { getDriveFileId, isDriveLink } from '@/shared/lib';
import { Field, InfoDisclosure, Input } from '@/shared/ui';

import { useApplyForm } from '../model/ApplyFormContext';

const RETENTION_KEYS = ['rejected', 'closed', 'rolling'] as const;

// 이 공고 전용 샘플 영상: 구글 드라이브 링크를 붙여 넣고, 바로 재생되는지 미리 본다 (spec/applications.md 10).
export function SampleLinkField() {
  const t = useTranslations('apply.sample');
  const { initial, fieldErrors } = useApplyForm();
  const [url, setUrl] = useState(initial.sampleUrl);
  const hint = ['guide1', 'guide2', 'guide3', 'guide4'] as const;
  const fileId = isDriveLink(url) ? getDriveFileId(url) : null;
  const hasUnsupportedLink = url !== '' && isDriveLink(url) && !fileId;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-neutral-600">{t('intro')}</p>
      <ul className="flex list-disc flex-col gap-1 pl-5 text-sm text-neutral-600">
        {hint.map((key) => (
          <li key={key}>{t(key)}</li>
        ))}
      </ul>
      <Field label={t('label')} htmlFor="sample-url" error={fieldErrors.sampleUrl}>
        <Input
          id="sample-url"
          name="sampleUrl"
          type="url"
          inputMode="url"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          placeholder="https://drive.google.com/file/d/…"
          aria-invalid={fieldErrors.sampleUrl ? true : undefined}
          maxLength={2000}
        />
      </Field>
      {fileId && (
        <div className="flex flex-col gap-2">
          <iframe
            title={t('previewTitle')}
            src={`https://drive.google.com/file/d/${encodeURIComponent(fileId)}/preview`}
            referrerPolicy="no-referrer"
            loading="lazy"
            allow="autoplay"
            className="aspect-[9/16] w-48 rounded-control border border-neutral-200 bg-neutral-100"
          />
          <p className="text-xs text-neutral-500">{t('previewFail')}</p>
        </div>
      )}
      {hasUnsupportedLink && <p className="text-xs text-neutral-500">{t('previewUnavailable')}</p>}
      <p className="text-sm text-neutral-600">{t('usage')}</p>
      <p className="text-sm text-neutral-600">{t('visibleOnly')}</p>
      {SAMPLE_RETENTION_NOTICE_ENABLED && (
        <InfoDisclosure label={t('retention')} title={t('retentionTitle')}>
          <ul className="flex flex-col gap-1">
            {RETENTION_KEYS.map((key) => (
              <li key={key}>{t(`retentionItems.${key}`)}</li>
            ))}
          </ul>
        </InfoDisclosure>
      )}
    </div>
  );
}
