'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import { HONEYPOT_FIELD, pushDataLayerEvent, toIssueCodes, useFormGuard } from '@/shared/lib';
import {
  Button,
  ChipGroup,
  ConsentCheckbox,
  Field,
  HoneypotField,
  Input,
  Notice,
} from '@/shared/ui';

import { preRegisterCreator } from '../api/preRegisterCreator.action';
import {
  CREATOR_NAME_MAX,
  CREATOR_PLATFORMS,
  creatorPreRegisterSchema,
  EMPTY_CREATOR_DRAFT,
  FACE_ON_CAMERA_OPTIONS,
  UGC_EXPERIENCES,
  type CreatorPreRegisterDraft,
} from '../model/schema';

import { CreatorPrivacyNotice } from './CreatorPrivacyNotice';

interface Props {
  onDone: (outcome: 'registered' | 'duplicate', email: string) => void;
}

// 크리에이터 사전 신청 폼. 화면에서 먼저 검사하고, 서버 액션이 같은 스키마로 다시 검사한다.
export function CreatorPreRegisterForm({ onDone }: Props) {
  const t = useTranslations('preRegister');
  const tFields = useTranslations('preRegister.creator.fields');
  const tCreator = useTranslations('preRegister.creator');
  const [draft, setDraft] = useState<CreatorPreRegisterDraft>(EMPTY_CREATOR_DRAFT);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const [isPending, startTransition] = useTransition();
  const { honeypot, setHoneypot, getGuard } = useFormGuard();

  function update<K extends keyof CreatorPreRegisterDraft>(
    key: K,
    value: CreatorPreRegisterDraft[K],
  ) {
    setDraft((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      const rest = { ...current };
      delete rest[key];
      return rest;
    });
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setMessage('');
    const parsed = creatorPreRegisterSchema.safeParse(draft);
    if (!parsed.success) {
      const codes = toIssueCodes(parsed.error);
      setErrors(
        Object.fromEntries(Object.entries(codes).map(([k, code]) => [k, t(`errors.${code}`)])),
      );
      return;
    }
    startTransition(async () => {
      const result = await preRegisterCreator(draft, getGuard());
      if (result.ok) {
        // 신청 수만 센다. 개인정보는 보내지 않는다
        if (result.data === 'registered')
          pushDataLayerEvent({ event: 'pre_register_submit', role: 'creator' });
        return onDone(result.data, parsed.data.email);
      }
      setErrors(result.fieldErrors ?? {});
      setMessage(result.message);
    });
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="relative flex flex-col gap-6">
      {message && <Notice tone="warning">{message}</Notice>}
      <Field label={tFields('name')} htmlFor="pre-creator-name" error={errors.name} isRequired>
        <Input
          id="pre-creator-name"
          autoComplete="name"
          maxLength={CREATOR_NAME_MAX}
          placeholder={tFields('namePlaceholder')}
          value={draft.name}
          onChange={(event) => update('name', event.target.value)}
        />
      </Field>
      <Field label={tFields('email')} htmlFor="pre-creator-email" error={errors.email} isRequired>
        <Input
          id="pre-creator-email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="name@example.com"
          value={draft.email}
          onChange={(event) => update('email', event.target.value)}
        />
      </Field>
      <ChipGroup
        legend={tFields('platforms')}
        name="platforms"
        hint={tFields('platformsHint')}
        isRequired
        options={CREATOR_PLATFORMS.map((value) => ({
          value,
          label: tCreator(`platform.${value}`),
        }))}
        values={draft.platforms}
        error={errors.platforms}
        onChange={(values) => update('platforms', values)}
      />
      <ChipGroup
        legend={tFields('ugcExperience')}
        name="ugcExperience"
        type="radio"
        isRequired
        options={UGC_EXPERIENCES.map((value) => ({
          value,
          label: tCreator(`ugcExperience.${value}`),
        }))}
        values={draft.ugcExperience ? [draft.ugcExperience] : []}
        error={errors.ugcExperience}
        onChange={([value]) => update('ugcExperience', value ?? null)}
      />
      <ChipGroup
        legend={`${tFields('faceOnCamera')} (${t('optional')})`}
        name="faceOnCamera"
        type="radio"
        options={FACE_ON_CAMERA_OPTIONS.map((value) => ({
          value,
          label: tCreator(`faceOnCamera.${value}`),
        }))}
        values={draft.faceOnCamera ? [draft.faceOnCamera] : []}
        onChange={([value]) => update('faceOnCamera', value ?? null)}
      />
      <div className="flex flex-col gap-3 border-t border-neutral-200 pt-6">
        <ConsentCheckbox
          label={t('consent.privacyLabel')}
          isChecked={draft.privacyConsent}
          details={<CreatorPrivacyNotice />}
          detailsLabel={t('consent.detailsLabel')}
          error={errors.privacyConsent}
          onChange={(isChecked) => update('privacyConsent', isChecked)}
        />
        <ConsentCheckbox
          label={t('consent.marketingLabel')}
          isChecked={draft.marketingOptIn}
          onChange={(isChecked) => update('marketingOptIn', isChecked)}
        />
      </div>
      <HoneypotField name={HONEYPOT_FIELD} value={honeypot} onChange={setHoneypot} />
      <Button type="submit" variant="primary" isFullWidth disabled={isPending}>
        {isPending ? t('submitting') : t('submit')}
      </Button>
    </form>
  );
}
