'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { AdDisclosureNotice } from '@/entities/org';
import { Button, Checkbox, Chip, Field, FieldGroup, Input, Notice } from '@/shared/ui';

import { completeManagerOnboarding } from '../api/completeOnboarding.action';
import { ONBOARDING_LIMITS, type ManagerInfoInput } from '../model/types';
import { useOnboardingSubmit } from '../model/useOnboardingSubmit';

const TYPES: ManagerInfoInput['type'][] = ['individual', 'agency'];

// 01-3 매니저 정보. 인증 단계 없이 시작하고, 대행할 브랜드는 다음 화면에서 연결한다.
export function ManagerInfoForm() {
  const t = useTranslations('onboarding.manager');
  const [name, setName] = useState('');
  const [type, setType] = useState<ManagerInfoInput['type']>('individual');
  const [agencyName, setAgencyName] = useState('');
  const [adAck, setAdAck] = useState(false);
  const tAd = useTranslations('adDisclosure.ack');
  const form = useOnboardingSubmit();

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        form.submit(() => completeManagerOnboarding({ name, type, agencyName, adAck }));
      }}
      className="flex flex-col gap-5 rounded-card border border-neutral-200 bg-neutral-0 p-6"
    >
      {form.message && <Notice tone="warning">{form.message}</Notice>}
      <Field label={t('name')} htmlFor="manager-name" error={form.errors.name} isRequired>
        <Input
          id="manager-name"
          value={name}
          maxLength={ONBOARDING_LIMITS.personName}
          autoComplete="name"
          onChange={(event) => {
            setName(event.target.value);
            form.clearError('name');
          }}
        />
      </Field>
      <FieldGroup legend={t('type')}>
        <div className="flex flex-wrap gap-2">
          {TYPES.map((value) => (
            <Chip
              key={value}
              type="radio"
              name="manager-type"
              label={t(`types.${value}`)}
              checked={type === value}
              onChange={() => setType(value)}
            />
          ))}
        </div>
      </FieldGroup>
      <Field
        label={t('agencyName')}
        htmlFor="manager-agency"
        error={form.errors.agencyName}
        hint={t('agencyNameHint')}
      >
        <Input
          id="manager-agency"
          value={agencyName}
          maxLength={ONBOARDING_LIMITS.agencyName}
          autoComplete="organization"
          onChange={(event) => {
            setAgencyName(event.target.value);
            form.clearError('agencyName');
          }}
        />
      </Field>
      <div className="flex flex-col gap-3">
        <AdDisclosureNotice />
        <Checkbox
          label={tAd('onboarding')}
          checked={adAck}
          aria-invalid={form.errors.adAck ? true : undefined}
          onChange={(event) => {
            setAdAck(event.target.checked);
            form.clearError('adAck');
          }}
        />
        {form.errors.adAck && (
          <p role="alert" className="text-xs text-danger">
            {form.errors.adAck}
          </p>
        )}
      </div>
      <Button type="submit" variant="primary" disabled={form.isPending}>
        {form.isPending ? t('submitting') : t('submit')}
      </Button>
    </form>
  );
}
