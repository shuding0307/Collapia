'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState, useTransition } from 'react';

import {
  OrgVerifiedBadge,
  REQUEST_MESSAGE_MAX,
  type BrandSearchResult,
  type SentRequest,
} from '@/entities/org';
import { Link } from '@/shared/i18n';
import { Avatar, Badge, Button, Card, Field, Input, Notice, Textarea } from '@/shared/ui';

import { searchBrands, sendConnectionRequest } from '../api/connectBrand.action';

interface Props {
  requests: SentRequest[];
  onSent: (request: SentRequest) => void;
}

// 브랜드에 연결 요청 보내기: 이름으로 검색 → 하나 고르기 → 남길 말(선택) → 요청. 없는 브랜드는 새로 등록한다.
export function RequestForm({ requests, onSent }: Props) {
  const t = useTranslations('brandLinks.request');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<BrandSearchResult[] | null>(null);
  const [selectedId, setSelectedId] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState('');
  const [sentName, setSentName] = useState('');
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    const text = query.trim();
    if (text === '') return;
    const timer = setTimeout(() => {
      startTransition(async () => {
        const result = await searchBrands(text);
        if (result.ok) setResults(result.data);
      });
    }, 250);
    return () => clearTimeout(timer);
  }, [query]);

  const shownResults = query.trim() === '' ? null : results;

  function stateOf(brandId: string): 'pending' | 'connected' | undefined {
    const status = requests.find(
      (item) =>
        item.orgId === brandId && (item.status === 'pending' || item.status === 'connected'),
    )?.status;
    return status === 'pending' || status === 'connected' ? status : undefined;
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!selectedId) {
      setErrors({ brand: t('errors.selectBrand') });
      return;
    }
    startTransition(async () => {
      const result = await sendConnectionRequest(selectedId, message);
      if (result.ok) {
        onSent(result.data);
        setSentName(result.data.orgName);
        setSelectedId('');
        setMessage('');
        setQuery('');
        setErrors({});
        setNotice('');
      } else {
        setSentName('');
        setErrors(result.fieldErrors ?? {});
        setNotice(result.fieldErrors ? '' : result.message);
      }
    });
  }

  return (
    <Card as="section" className="flex flex-col gap-4">
      <h2 className="text-base font-semibold text-neutral-900">{t('title')}</h2>
      <form noValidate onSubmit={submit} className="flex flex-col gap-4">
        {notice && <Notice tone="warning">{notice}</Notice>}
        <Field label={t('searchLabel')} htmlFor="brand-search" error={errors.brand}>
          <Input
            id="brand-search"
            type="search"
            value={query}
            placeholder={t('searchPlaceholder')}
            autoComplete="off"
            onChange={(event) => {
              setQuery(event.target.value);
              setSelectedId('');
              setErrors({});
              setSentName('');
            }}
          />
        </Field>

        {shownResults && (
          <div
            role="radiogroup"
            aria-label={t('results')}
            className="overflow-hidden rounded-control border border-neutral-200"
          >
            {shownResults.length === 0 ? (
              <p className="px-4 py-3 text-sm text-neutral-600">{t('noResults')}</p>
            ) : (
              shownResults.map((brand) => {
                const state = brand.isConnected ? 'connected' : stateOf(brand.id);
                return (
                  <label
                    key={brand.id}
                    className="flex cursor-pointer items-center gap-3 border-b border-neutral-200 px-4 py-3 last:border-b-0 has-[:checked]:bg-neutral-100 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60"
                  >
                    <input
                      type="radio"
                      name="brand"
                      value={brand.id}
                      disabled={Boolean(state)}
                      checked={selectedId === brand.id}
                      onChange={() => {
                        setSelectedId(brand.id);
                        setErrors({});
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
                    {state ? (
                      <Badge>{t(`state.${state}`)}</Badge>
                    ) : (
                      <span className="hidden text-xs font-medium text-neutral-900 peer-checked:inline">
                        {t('selected')}
                      </span>
                    )}
                  </label>
                );
              })
            )}
          </div>
        )}

        <Field
          label={t('messageLabel')}
          htmlFor="brand-message"
          error={errors.message}
          hint={t('messageCount', { count: message.length, max: REQUEST_MESSAGE_MAX })}
        >
          <Textarea
            id="brand-message"
            rows={3}
            value={message}
            maxLength={REQUEST_MESSAGE_MAX}
            placeholder={t('messagePlaceholder')}
            onChange={(event) => {
              setMessage(event.target.value);
              setErrors({});
            }}
          />
        </Field>

        {sentName && (
          <p role="status" className="text-sm text-success">
            {t('sent', { brand: sentName })}
          </p>
        )}
        <div className="flex justify-end">
          <Button type="submit" variant="primary" disabled={isPending}>
            {isPending ? t('sending') : t('submit')}
          </Button>
        </div>
        <p className="text-sm leading-relaxed text-neutral-600">
          {t.rich('note', {
            verify: (chunks) => (
              <Link href="/me/verify" className="text-neutral-900 underline underline-offset-4">
                {chunks}
              </Link>
            ),
            create: (chunks) => (
              <Link href="/me/brands/new" className="text-neutral-900 underline underline-offset-4">
                {chunks}
              </Link>
            ),
          })}
        </p>
      </form>
    </Card>
  );
}
