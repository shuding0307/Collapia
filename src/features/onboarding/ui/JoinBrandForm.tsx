'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState, useTransition } from 'react';

import { OrgVerifiedBadge, CollaborationTermsNotice, type BrandSearchResult } from '@/entities/org';
import { Avatar, Button, Checkbox, Field, Input, Notice } from '@/shared/ui';

import {
  completeCompanyJoinOnboarding,
  searchBrandsToJoin,
} from '../api/completeOnboarding.action';
import { ONBOARDING_LIMITS } from '../model/types';
import { useOnboardingSubmit } from '../model/useOnboardingSubmit';

// 01-3 회사 · 기존 브랜드에 합류. 이름 + 합류할 브랜드를 찾아 요청을 보낸다 (그 브랜드 owner · admin 이 수락해야 들어간다).
export function JoinBrandForm() {
  const t = useTranslations('onboarding.company.join');
  const tTerms = useTranslations('brandTerms.ack');
  const [name, setName] = useState('');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<BrandSearchResult[] | null>(null);
  const [orgId, setOrgId] = useState('');
  const [termsAck, setTermsAck] = useState(false);
  const [, startSearch] = useTransition();
  const form = useOnboardingSubmit();

  useEffect(() => {
    const text = query.trim();
    if (text === '') return;
    const timer = setTimeout(() => {
      startSearch(async () => {
        const result = await searchBrandsToJoin(text);
        if (result.ok) setResults(result.data);
      });
    }, 250);
    return () => clearTimeout(timer);
  }, [query]);

  const shownResults = query.trim() === '' ? null : results;

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        form.submit(() => completeCompanyJoinOnboarding({ name, orgId, termsAck }));
      }}
      className="flex flex-col gap-5 rounded-card border border-neutral-200 bg-neutral-0 p-6"
    >
      {form.message && <Notice tone="warning">{form.message}</Notice>}
      <Field label={t('name')} htmlFor="join-name" error={form.errors.name} isRequired>
        <Input
          id="join-name"
          value={name}
          maxLength={ONBOARDING_LIMITS.personName}
          autoComplete="name"
          onChange={(event) => {
            setName(event.target.value);
            form.clearError('name');
          }}
        />
      </Field>
      <Field
        label={t('brand')}
        htmlFor="join-brand-search"
        error={form.errors.orgId}
        hint={t('brandHint')}
        isRequired
      >
        <Input
          id="join-brand-search"
          type="search"
          value={query}
          placeholder={t('searchPlaceholder')}
          autoComplete="off"
          onChange={(event) => {
            setQuery(event.target.value);
            setOrgId('');
            form.clearError('orgId');
          }}
        />
      </Field>
      {shownResults && (
        <div
          role="radiogroup"
          aria-label={t('results')}
          className="-mt-3 overflow-hidden rounded-control border border-neutral-200"
        >
          {shownResults.length === 0 ? (
            <p className="px-4 py-3 text-sm text-neutral-600">{t('noResults')}</p>
          ) : (
            shownResults.map((brand) => (
              <label
                key={brand.id}
                className="flex cursor-pointer items-center gap-3 border-b border-neutral-200 px-4 py-3 last:border-b-0 has-[:checked]:bg-neutral-100"
              >
                <input
                  type="radio"
                  name="join-brand"
                  value={brand.id}
                  checked={orgId === brand.id}
                  onChange={() => {
                    setOrgId(brand.id);
                    form.clearError('orgId');
                  }}
                  className="peer sr-only"
                />
                <Avatar name={brand.name} shape="square" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="flex flex-wrap items-center gap-2 text-sm font-medium text-neutral-900">
                    {brand.name}
                    {brand.isVerified && <OrgVerifiedBadge domain={null} />}
                  </span>
                  <span className="text-sm text-neutral-600">
                    {brand.domain ? `${brand.industry} · ${brand.domain}` : brand.industry}
                  </span>
                </span>
                <span className="hidden text-xs font-medium text-neutral-900 peer-checked:inline">
                  {t('selected')}
                </span>
              </label>
            ))
          )}
        </div>
      )}
      <Notice>{t('approvalNotice')}</Notice>
      <div className="flex flex-col gap-3">
        <CollaborationTermsNotice />
        <Checkbox
          label={tTerms('onboarding')}
          checked={termsAck}
          aria-invalid={form.errors.termsAck ? true : undefined}
          onChange={(event) => {
            setTermsAck(event.target.checked);
            form.clearError('termsAck');
          }}
        />
        {form.errors.termsAck && (
          <p role="alert" className="text-xs text-danger">
            {form.errors.termsAck}
          </p>
        )}
      </div>
      <Button type="submit" variant="primary" disabled={form.isPending}>
        {form.isPending ? t('submitting') : t('submit')}
      </Button>
    </form>
  );
}
