'use client';

import { Info } from 'lucide-react';
import { useId, useState } from 'react';
import { useTranslations } from 'next-intl';

import { getDriveFileId, isDriveLink } from '@/shared/lib';
import { Field, Input } from '@/shared/ui';

import { useApplyForm } from '../model/ApplyFormContext';

const RETENTION_KEYS = ['rejected', 'closed', 'rolling'] as const;

// 샘플 보관 기간 안내 (policy/content-and-retention 샘플 영상). 정보 아이콘을 누르면 펼쳐진다.
function RetentionHint() {
  const t = useTranslations('apply.sample');
  const [isOpen, setIsOpen] = useState(false);
  const panelId = useId();

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => setIsOpen((prev) => !prev)}
        className="inline-flex items-center gap-1.5 self-start rounded-md text-sm text-neutral-600 underline underline-offset-2 hover:text-neutral-900"
      >
        <Info aria-hidden size={16} strokeWidth={1.5} />
        {t('retention')}
      </button>
      {isOpen && (
        <div
          id={panelId}
          className="rounded-control border border-neutral-200 bg-neutral-50 p-4 text-sm"
        >
          <p className="font-medium text-neutral-900">{t('retentionTitle')}</p>
          <ul className="mt-2 flex flex-col gap-1 text-neutral-600">
            {RETENTION_KEYS.map((key) => (
              <li key={key}>{t(`retentionItems.${key}`)}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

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
      <RetentionHint />
    </div>
  );
}
