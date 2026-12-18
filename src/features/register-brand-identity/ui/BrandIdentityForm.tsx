'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import type { BrandIdentity } from '@/entities/collaboration';
import { Button, Chip, Field, FieldGroup, Input, Notice } from '@/shared/ui';

import { saveBrandIdentity } from '../api/saveBrandIdentity.action';
import { IDENTITY_LIMITS } from '../model/validate';

const KINDS: BrandIdentity['kind'][] = ['business', 'individual'];

// 브랜드 신원정보 폼: 사업자(상호·대표자·주소·전화번호·사업자등록번호) / 개인(이름·연락처). 선정 전 입력 창과 브랜드 설정이 같이 쓴다.
export function BrandIdentityForm({
  orgSlug,
  orgName,
  initial = null,
  submitLabel,
  onSaved,
  onCancel,
}: {
  orgSlug: string;
  orgName: string;
  /** 이미 등록한 신원정보 (고칠 때) */
  initial?: BrandIdentity | null;
  /** 저장 버튼 문구 (없으면 "저장하고 선정하기") */
  submitLabel?: string;
  onSaved: (identity: BrandIdentity) => void;
  onCancel?: () => void;
}) {
  const t = useTranslations('brandIdentity');
  const [kind, setKind] = useState<BrandIdentity['kind']>(initial?.kind ?? 'business');
  const [name, setName] = useState(initial?.name ?? orgName);
  const [representative, setRepresentative] = useState(initial?.representative ?? '');
  const [address, setAddress] = useState(initial?.address ?? '');
  const [phone, setPhone] = useState(initial?.phone ?? '');
  const [registrationNumber, setRegistrationNumber] = useState(initial?.registrationNumber ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const [isPending, startTransition] = useTransition();
  const isBusiness = kind === 'business';

  function clear(field: string) {
    setErrors((current) => {
      const rest = { ...current };
      delete rest[field];
      return rest;
    });
  }

  function submit() {
    startTransition(async () => {
      const result = await saveBrandIdentity(orgSlug, {
        kind,
        name,
        representative: isBusiness ? representative : null,
        address: isBusiness ? address : null,
        phone,
        registrationNumber: isBusiness ? registrationNumber : null,
      });
      if (result.ok) onSaved(result.data);
      else {
        setErrors(result.fieldErrors ?? {});
        setMessage(result.fieldErrors ? '' : result.message);
      }
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-neutral-600">{t('intro')}</p>
      {message && <Notice tone="warning">{message}</Notice>}
      <FieldGroup legend={t('kind')} isRequired>
        <div className="flex flex-wrap gap-2">
          {KINDS.map((value) => (
            <Chip
              key={value}
              type="radio"
              name="identity-kind"
              label={t(`kinds.${value}`)}
              checked={kind === value}
              onChange={() => {
                setKind(value);
                setErrors({});
              }}
            />
          ))}
        </div>
      </FieldGroup>
      <Field
        label={t(isBusiness ? 'companyName' : 'personName')}
        htmlFor="identity-name"
        error={errors.name}
        isRequired
      >
        <Input
          id="identity-name"
          value={name}
          maxLength={IDENTITY_LIMITS.name}
          onChange={(event) => {
            setName(event.target.value);
            clear('name');
          }}
        />
      </Field>
      {isBusiness && (
        <>
          <Field
            label={t('representative')}
            htmlFor="identity-rep"
            error={errors.representative}
            isRequired
          >
            <Input
              id="identity-rep"
              value={representative}
              maxLength={IDENTITY_LIMITS.representative}
              onChange={(event) => {
                setRepresentative(event.target.value);
                clear('representative');
              }}
            />
          </Field>
          <Field label={t('address')} htmlFor="identity-address" error={errors.address} isRequired>
            <Input
              id="identity-address"
              value={address}
              maxLength={IDENTITY_LIMITS.address}
              autoComplete="street-address"
              onChange={(event) => {
                setAddress(event.target.value);
                clear('address');
              }}
            />
          </Field>
        </>
      )}
      <Field label={t('phone')} htmlFor="identity-phone" error={errors.phone} isRequired>
        <Input
          id="identity-phone"
          type="tel"
          inputMode="tel"
          value={phone}
          maxLength={IDENTITY_LIMITS.phone}
          autoComplete="tel"
          onChange={(event) => {
            setPhone(event.target.value);
            clear('phone');
          }}
        />
      </Field>
      {isBusiness && (
        <Field
          label={t('registrationNumber')}
          htmlFor="identity-reg"
          error={errors.registrationNumber}
          hint={t('registrationHint')}
          isRequired
        >
          <Input
            id="identity-reg"
            inputMode="numeric"
            value={registrationNumber}
            maxLength={IDENTITY_LIMITS.registrationNumber}
            placeholder="000-00-00000"
            onChange={(event) => {
              setRegistrationNumber(event.target.value);
              clear('registrationNumber');
            }}
          />
        </Field>
      )}
      <p className="text-xs text-neutral-500">{t('shownToCreator')}</p>
      <div className="flex justify-end gap-2">
        {onCancel && <Button onClick={onCancel}>{t('cancel')}</Button>}
        <Button variant="primary" disabled={isPending} onClick={submit}>
          {isPending ? t('saving') : (submitLabel ?? t('saveAndContinue'))}
        </Button>
      </div>
    </div>
  );
}
