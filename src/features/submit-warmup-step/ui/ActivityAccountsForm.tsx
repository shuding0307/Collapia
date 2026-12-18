'use client';

import { ExternalLink } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import type { CollaborationStep } from '@/entities/collaboration';
import { platformOfLink, toSocialHandle, type PlatformKey } from '@/shared/lib';
import { Badge, Button, Checkbox, Field, Input, PlatformIcon } from '@/shared/ui';

import { submitWarmupStep, type WarmupSubmission } from '../api/submitWarmupStep.action';

const PLACEHOLDERS: Record<PlatformKey, string> = {
  tiktok: 'https://www.tiktok.com/@...',
  instagram: 'https://www.instagram.com/...',
  youtube: 'https://www.youtube.com/@...',
};

interface Props {
  collaborationId: string;
  /** 활동 계정 등록 단계 (공고의 플랫폼마다 하나, 계정 링크만 받는 것) */
  steps: CollaborationStep[];
  agreementStatus: 'pending' | 'accepted';
  /** 단계 상태 글자 (예: 제출됨 · 승인됨) */
  statusLabel: (status: CollaborationStep['status']) => string;
  onSubmitted: (step: CollaborationStep, submission: WarmupSubmission, submittedOn: string) => void;
}

function platformOf(step: CollaborationStep): PlatformKey | null {
  return step.platform ?? (step.submission?.link ? platformOfLink(step.submission.link) : null);
}

// 활동 계정 등록: 공고의 플랫폼마다 칸을 하나씩 두고 (아이콘 + 플랫폼 이름) 한 번에 제출한다 (2026-12-18).
// 이미 낸 플랫폼은 링크만 보이고, 제출 전 · 보완 요청인 플랫폼만 입력할 수 있다. 칸은 모두 필수라 하나라도 비면 아무것도 내지 않는다.
export function ActivityAccountsForm({
  collaborationId,
  steps,
  agreementStatus,
  statusLabel,
  onSubmitted,
}: Props) {
  const t = useTranslations('myCollabs.step');
  const tErrors = useTranslations('myCollabs.step.errors');
  const tPlatform = useTranslations('job.platform');
  const editable = steps.filter((step) => step.status === 'todo' || step.status === 'revision');
  const [links, setLinks] = useState<Record<string, string>>(() =>
    Object.fromEntries(editable.map((step) => [step.id, step.submission?.link ?? ''])),
  );
  const [addToProfile, setAddToProfile] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const [isPending, startTransition] = useTransition();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const blanks = editable.filter((step) => (links[step.id] ?? '').trim() === '');
    if (blanks.length > 0) {
      setErrors(Object.fromEntries(blanks.map((step) => [step.id, tErrors('linkRequired')])));
      setMessage('');
      return;
    }
    startTransition(async () => {
      const failed: Record<string, string> = {};
      let generalMessage = '';
      for (const step of editable) {
        const input: WarmupSubmission = {
          link: links[step.id] ?? '',
          photos: [],
          note: '',
          addToProfile,
        };
        const result = await submitWarmupStep(collaborationId, step.id, input, agreementStatus);
        if (result.ok) onSubmitted(step, input, result.data.submittedOn);
        else if (result.fieldErrors?.link) failed[step.id] = result.fieldErrors.link;
        else generalMessage = result.message;
      }
      setErrors(failed);
      setMessage(generalMessage);
    });
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      {message && (
        <p role="alert" className="text-sm text-danger">
          {message}
        </p>
      )}
      <ul className="flex flex-col gap-4">
        {steps.map((step) => {
          const platform = platformOf(step);
          const name = platform ? tPlatform(platform) : step.title;
          const label = (
            <span className="inline-flex items-center gap-1.5">
              {platform && <PlatformIcon platform={platform} />}
              {name}
            </span>
          );
          const isEditable = editable.includes(step);
          return (
            <li key={step.id} className="flex flex-col gap-1.5">
              {isEditable ? (
                <>
                  <Field
                    label={label}
                    htmlFor={`account-${step.id}`}
                    error={errors[step.id]}
                    isRequired
                  >
                    <Input
                      id={`account-${step.id}`}
                      type="url"
                      inputMode="url"
                      value={links[step.id] ?? ''}
                      placeholder={platform ? PLACEHOLDERS[platform] : 'https://'}
                      onChange={(event) => {
                        setLinks((current) => ({ ...current, [step.id]: event.target.value }));
                        setErrors({});
                      }}
                    />
                  </Field>
                  {step.status === 'revision' && step.revisionReason && (
                    <p className="rounded-control border-l-4 border-neutral-900 bg-neutral-100 px-3 py-2 text-sm text-neutral-900">
                      {step.revisionReason}
                    </p>
                  )}
                </>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium text-neutral-900">{label}</span>
                  <span className="flex items-center gap-2">
                    {step.submission?.link && (
                      <a
                        href={step.submission.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-sm text-neutral-900 underline underline-offset-2"
                      >
                        {toSocialHandle(step.submission.link)}
                        <ExternalLink aria-hidden size={14} strokeWidth={1.5} />
                      </a>
                    )}
                    <Badge tone={step.status === 'approved' ? 'success' : 'neutral'}>
                      {statusLabel(step.status)}
                    </Badge>
                  </span>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {editable.length > 0 && (
        <>
          <Checkbox
            label={t('addToProfile')}
            checked={addToProfile}
            onChange={(event) => setAddToProfile(event.target.checked)}
          />
          <Button type="submit" variant="primary" className="self-start" disabled={isPending}>
            {isPending
              ? t('submitting')
              : editable.some((step) => step.status === 'revision')
                ? t('resubmit')
                : t('submitAccounts')}
          </Button>
        </>
      )}
    </form>
  );
}
