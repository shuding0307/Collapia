'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import type { BrandIdentity } from '@/entities/collaboration';
import { Button, Chip, Dialog, Field, FieldGroup, Input, Notice } from '@/shared/ui';

import { saveBrandIdentity } from '../api/saveBrandIdentity.action';
import { IDENTITY_LIMITS } from '../model/validate';

interface Props {
  isOpen: boolean;
  orgSlug: string;
  orgName: string;
  onSaved: (identity: BrandIdentity) => void;
  onClose: () => void;
}

const KINDS: BrandIdentity['kind'][] = ['business', 'individual'];

// 선정할 때 브랜드 신원정보가 없으면 뜨는 입력 창. 크리에이터가 동의하기 전에 보는 정보라서 선정 전에 꼭 필요하다.
// 창은 열 때마다 새로 시작한다 (닫으면 폼을 지운다).
export function BrandIdentityDialog({ isOpen, orgSlug, orgName, onSaved, onClose }: Props) {
  const t = useTranslations('brandIdentity');
  return (
    <Dialog isOpen={isOpen} onClose={onClose} title={t('title')} closeLabel={t('close')}>
      {isOpen && (
        <IdentityForm orgSlug={orgSlug} orgName={orgName} onSaved={onSaved} onCancel={onClose} />
      )}
    </Dialog>
  );
}

function IdentityForm({
  orgSlug,
  orgName,
  onSaved,
  onCancel,
}: Pick<Props, 'orgSlug' | 'orgName' | 'onSaved'> & { onCancel: () => void }) {
  const t = useTranslations('brandIdentity');
  const [kind, setKind] = useState<BrandIdentity['kind']>('business');
  const [name, setName] = useState(orgName);
  const [representative, setRepresentative] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [registrationNumber, setRegistrationNumber] = useState('');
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
      <FieldGroup legend={t('kind')}>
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
        <Button onClick={onCancel}>{t('cancel')}</Button>
        <Button variant="primary" disabled={isPending} onClick={submit}>
          {isPending ? t('saving') : t('saveAndContinue')}
        </Button>
      </div>
    </div>
  );
}
