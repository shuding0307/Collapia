'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import { HONEYPOT_FIELD, pushDataLayerEvent, toIssueCodes, useFormGuard } from '@/shared/lib';
import { Button, ConsentCheckbox, HoneypotField, Notice } from '@/shared/ui';

import { preRegisterBrand } from '../api/preRegisterBrand.action';
import {
  brandPreRegisterSchema,
  EMPTY_BRAND_DRAFT,
  type BrandPreRegisterDraft,
  type UpdateBrandDraft,
} from '../model/schema';

import { BrandContactFields } from './BrandContactFields';
import { BrandPlanFields } from './BrandPlanFields';
import { BrandPrivacyNotice } from './BrandPrivacyNotice';

interface Props {
  onDone: (outcome: 'registered' | 'duplicate', email: string) => void;
}

// 기업 파트너 사전 신청 폼. 화면에서 먼저 검사하고, 서버 액션이 같은 스키마로 다시 검사한다.
export function BrandPreRegisterForm({ onDone }: Props) {
  const t = useTranslations('preRegister');
  const [draft, setDraft] = useState<BrandPreRegisterDraft>(EMPTY_BRAND_DRAFT);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const [isPending, startTransition] = useTransition();
  const { honeypot, setHoneypot, getGuard } = useFormGuard();

  const update: UpdateBrandDraft = (key, value) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      const rest = { ...current };
      delete rest[key];
      return rest;
    });
  };

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setMessage('');
    const parsed = brandPreRegisterSchema.safeParse(draft);
    if (!parsed.success) {
      const codes = toIssueCodes(parsed.error);
      setErrors(
        Object.fromEntries(Object.entries(codes).map(([key, code]) => [key, t(`errors.${code}`)])),
      );
      return;
    }
    startTransition(async () => {
      const result = await preRegisterBrand(draft, getGuard());
      if (result.ok) {
        // 신청 수만 센다. 개인정보는 보내지 않는다
        if (result.data === 'registered')
          pushDataLayerEvent({ event: 'pre_register_submit', role: 'brand' });
        return onDone(result.data, parsed.data.email);
      }
      setErrors(result.fieldErrors ?? {});
      setMessage(result.message);
    });
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="relative flex flex-col gap-6">
      {message && <Notice tone="warning">{message}</Notice>}
      <BrandContactFields draft={draft} errors={errors} onChange={update} />
      <BrandPlanFields draft={draft} errors={errors} onChange={update} />
      <div className="flex flex-col gap-3 border-t border-neutral-200 pt-6">
        <ConsentCheckbox
          label={t('consent.privacyLabel')}
          isChecked={draft.privacyConsent}
          details={<BrandPrivacyNotice />}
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
