'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';

import type { StatsQuery } from '@/entities/admin';
import { useRouter } from '@/shared/i18n';
import { Button, Field, Input } from '@/shared/ui';

// 기간 직접 선택: 시작일 · 끝일을 고르면 주소 쿼리가 바뀐다 (최대 90일 전까지).
export function CustomRangeForm({
  query,
  earliest,
  latest,
}: {
  query: StatsQuery;
  earliest: string;
  latest: string;
}) {
  const t = useTranslations('adminStats.range');
  const router = useRouter();
  const [from, setFrom] = useState(query.from);
  const [to, setTo] = useState(query.to);
  const isInvalid = from === '' || to === '' || from > to;

  return (
    <form
      className="flex flex-wrap items-end gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (!isInvalid) router.push(`/admin/stats?range=custom&from=${from}&to=${to}`);
      }}
    >
      <Field label={t('from')} htmlFor="stats-from">
        <Input
          id="stats-from"
          type="date"
          value={from}
          min={earliest}
          max={latest}
          onChange={(event) => setFrom(event.target.value)}
        />
      </Field>
      <Field label={t('to')} htmlFor="stats-to">
        <Input
          id="stats-to"
          type="date"
          value={to}
          min={earliest}
          max={latest}
          onChange={(event) => setTo(event.target.value)}
        />
      </Field>
      <Button type="submit" variant="primary" disabled={isInvalid}>
        {t('apply')}
      </Button>
      {isInvalid && from !== '' && to !== '' && (
        <p role="alert" className="pb-2 text-xs text-danger">
          {t('invalid')}
        </p>
      )}
    </form>
  );
}
