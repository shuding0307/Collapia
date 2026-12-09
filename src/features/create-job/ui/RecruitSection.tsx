'use client';

import { useTranslations } from 'next-intl';

import { PAY_TYPES } from '@/entities/job';
import type { CurrencyCode } from '@/shared/lib';
import { Checkbox, Chip, Field, FieldGroup, InfoDisclosure, Input, Select } from '@/shared/ui';

import { JOB_LIMITS, VIDEO_LENGTH_PRESETS } from '../model/draft';

import { FormSection } from './FormSection';
import type { SectionProps } from './section-types';

const CURRENCIES: CurrencyCode[] = ['USD', 'KRW', 'EUR'];

// 마감까지 남은 날(오늘 = 0). 날짜 입력을 바꿀 때 한 번만 계산해 미리보기에 쓴다.
function daysUntil(date: string) {
  const startOfToday = new Date().setHours(0, 0, 0, 0);
  return Math.round((Date.parse(`${date}T00:00:00`) - startOfToday) / 86_400_000);
}

// 2. 모집 · 보수: 인원, 보수 방식·금액·통화, 1인당 영상 수, 영상 길이(초, 1~90), 마감일 또는 상시 모집.
export function RecruitSection({ draft, errors, onChange, locks }: SectionProps) {
  const t = useTranslations('jobCreate.recruit');
  const tJob = useTranslations('job');

  return (
    <FormSection id="job-recruit" number={2} title={t('title')}>
      <div className="grid gap-4 md:grid-cols-3">
        <Field label={t('headcount')} htmlFor="job-headcount" error={errors.headcount} isRequired>
          <Input
            id="job-headcount"
            type="number"
            inputMode="numeric"
            min={1}
            max={JOB_LIMITS.headcountMax}
            value={draft.headcount}
            className="tabular-nums"
            onChange={(event) => onChange({ headcount: event.target.value })}
          />
        </Field>
        <FieldGroup legend={t('payType')}>
          <div className="flex gap-2">
            {PAY_TYPES.map((type) => (
              <Chip
                key={type}
                type="radio"
                name="job-pay-type"
                label={tJob(`payType.${type}`)}
                checked={draft.payType === type}
                onChange={() => onChange({ payType: type })}
              />
            ))}
          </div>
        </FieldGroup>
        <Field
          label={t('amount')}
          htmlFor="job-pay-amount"
          error={errors.payAmount}
          hint={locks ? t('currencyLocked') : t('amountHint')}
          isRequired
        >
          <div className="grid grid-cols-[1fr_6rem] gap-2">
            <Input
              id="job-pay-amount"
              type="number"
              inputMode="decimal"
              min={0}
              value={draft.payAmount}
              className="tabular-nums"
              onChange={(event) => onChange({ payAmount: event.target.value })}
            />
            <Select
              aria-label={t('currency')}
              value={draft.currency}
              disabled={Boolean(locks)}
              onChange={(event) => onChange({ currency: event.target.value as CurrencyCode })}
            >
              {CURRENCIES.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </Select>
          </div>
        </Field>

        <Field
          label={t('videosPerCreator')}
          htmlFor="job-videos"
          error={errors.videosPerCreator}
          isRequired
        >
          <Input
            id="job-videos"
            type="number"
            inputMode="numeric"
            min={1}
            max={JOB_LIMITS.videosMax}
            value={draft.videosPerCreator}
            className="tabular-nums"
            onChange={(event) => onChange({ videosPerCreator: event.target.value })}
          />
        </Field>
        <Field
          label={t('videoLength')}
          htmlFor="job-video-length"
          error={errors.videoLengthSec}
          hint={t('videoLengthHint', { max: JOB_LIMITS.videoLengthMax })}
          isRequired
        >
          <div className="flex flex-col gap-2">
            <Input
              id="job-video-length"
              type="number"
              inputMode="numeric"
              min={1}
              max={JOB_LIMITS.videoLengthMax}
              value={draft.videoLengthSec}
              className="tabular-nums"
              onChange={(event) => onChange({ videoLengthSec: event.target.value })}
            />
            <div className="flex flex-wrap gap-2">
              {VIDEO_LENGTH_PRESETS.map((seconds) => (
                <Chip
                  key={seconds}
                  type="radio"
                  name="job-video-length-preset"
                  label={t('seconds', { seconds })}
                  checked={draft.videoLengthSec === String(seconds)}
                  onChange={() => onChange({ videoLengthSec: String(seconds) })}
                />
              ))}
            </div>
          </div>
        </Field>
        <div className="flex flex-col gap-2">
          <Field
            label={t('deadline')}
            htmlFor="job-deadline"
            error={errors.deadline}
            isRequired={!draft.isRolling}
          >
            <Input
              id="job-deadline"
              type="date"
              value={draft.deadline}
              disabled={draft.isRolling}
              onChange={(event) =>
                onChange({
                  deadline: event.target.value,
                  deadlineDaysLeft: event.target.value ? daysUntil(event.target.value) : null,
                })
              }
            />
          </Field>
          <Checkbox
            label={t('rolling')}
            description={t('rollingHint')}
            checked={draft.isRolling}
            onChange={() => onChange({ isRolling: !draft.isRolling })}
          />
          <InfoDisclosure label={t('rollingRulesLabel')} title={t('rollingRulesTitle')}>
            {t('rollingRules')}
          </InfoDisclosure>
        </div>
      </div>
    </FormSection>
  );
}
