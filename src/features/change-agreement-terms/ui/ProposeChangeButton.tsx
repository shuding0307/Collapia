'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import type { Agreement, AgreementChange, CollaborationStage } from '@/entities/collaboration';
import { Button, Checkbox, Dialog, Field, Input, Notice, Select, Textarea } from '@/shared/ui';

import { proposeAgreementChange } from '../api/agreementChange.action';
import { draftFromTerms, LIMITS, USAGE_RIGHTS, type ChangeDraft } from '../model/draft';

interface Props {
  collaborationId: string;
  stage: CollaborationStage;
  agreement: Agreement;
  onProposed: (change: AgreementChange) => void;
}

// 조건 변경 제안: 지금 조건에서 바꿀 것만 고치고 이유를 적어 보낸다. 상대가 동의해야 적용된다.
// 창은 열 때마다 지금 조건으로 새로 시작한다.
export function ProposeChangeButton({ collaborationId, stage, agreement, onProposed }: Props) {
  const t = useTranslations('agreementChange.propose');
  const [isOpen, setIsOpen] = useState(false);
  const [openCount, setOpenCount] = useState(0);

  return (
    <>
      <Button
        size="sm"
        className="self-start"
        onClick={() => {
          setOpenCount((count) => count + 1);
          setIsOpen(true);
        }}
      >
        {t('open')}
      </Button>
      <Dialog
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title={t('title')}
        closeLabel={t('close')}
      >
        <ProposeForm
          key={openCount}
          collaborationId={collaborationId}
          stage={stage}
          agreement={agreement}
          onProposed={(change) => {
            setIsOpen(false);
            onProposed(change);
          }}
          onCancel={() => setIsOpen(false)}
        />
      </Dialog>
    </>
  );
}

interface FormProps extends Omit<Props, never> {
  onCancel: () => void;
}

function ProposeForm({ collaborationId, stage, agreement, onProposed, onCancel }: FormProps) {
  const t = useTranslations('agreementChange.propose');
  const tJob = useTranslations('job');
  const [draft, setDraft] = useState<ChangeDraft>(() => draftFromTerms(agreement.terms));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState('');
  const [isPending, startTransition] = useTransition();

  function change<K extends keyof ChangeDraft>(key: K, value: ChangeDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
    setErrors({});
  }

  function submit() {
    startTransition(async () => {
      const result = await proposeAgreementChange(collaborationId, draft, {
        agreementStatus: agreement.status,
        stage,
        hasPending: agreement.changes.some((item) => item.status === 'pending'),
        terms: agreement.terms,
        changeCount: agreement.changes.length,
      });
      if (result.ok) onProposed(result.data);
      else {
        setErrors(result.fieldErrors ?? {});
        setNotice(result.fieldErrors ? '' : result.message);
      }
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-neutral-600">{t('intro')}</p>
      {(notice || errors.form) && <Notice tone="warning">{notice || errors.form}</Notice>}

      <div className="grid gap-3 sm:grid-cols-[1fr_1fr]">
        <Field label={t('payType')} htmlFor="chg-pay-type">
          <Select
            id="chg-pay-type"
            value={draft.payType}
            onChange={(event) => change('payType', event.target.value as ChangeDraft['payType'])}
          >
            <option value="per_video">{tJob('payType.per_video')}</option>
            <option value="fixed">{tJob('payType.fixed')}</option>
          </Select>
        </Field>
        <Field
          label={t('payAmount', { currency: agreement.terms.currency })}
          htmlFor="chg-pay-amount"
          error={errors.payAmount}
        >
          <Input
            id="chg-pay-amount"
            type="number"
            inputMode="decimal"
            min={0}
            value={draft.payAmount}
            className="tabular-nums"
            onChange={(event) => change('payAmount', event.target.value)}
          />
        </Field>
        <Field label={t('videoCount')} htmlFor="chg-videos" error={errors.videoCount}>
          <Input
            id="chg-videos"
            type="number"
            inputMode="numeric"
            min={1}
            max={LIMITS.videoCountMax}
            value={draft.videoCount}
            className="tabular-nums"
            onChange={(event) => change('videoCount', event.target.value)}
          />
        </Field>
        <Field label={t('maxLength')} htmlFor="chg-length" error={errors.maxLengthSec}>
          <Input
            id="chg-length"
            type="number"
            inputMode="numeric"
            min={LIMITS.maxLengthMin}
            max={LIMITS.maxLengthMax}
            value={draft.maxLengthSec}
            className="tabular-nums"
            onChange={(event) => change('maxLengthSec', event.target.value)}
          />
        </Field>
      </div>
      <Field label={t('usageRights')} htmlFor="chg-usage" hint={t('usageHint')}>
        <Select
          id="chg-usage"
          value={draft.usageRights}
          onChange={(event) =>
            change('usageRights', event.target.value as ChangeDraft['usageRights'])
          }
        >
          {USAGE_RIGHTS.map((value) => (
            <option key={value} value={value}>
              {tJob(`usageRights.${value}`)}
            </option>
          ))}
        </Select>
      </Field>
      <Checkbox
        label={t('productShipping')}
        checked={draft.productShipping}
        onChange={(event) => change('productShipping', event.target.checked)}
      />
      <Field
        label={t('additional')}
        htmlFor="chg-additional"
        error={errors.additional}
        hint={t('additionalHint', { count: draft.additional.length, max: LIMITS.additional })}
      >
        <Textarea
          id="chg-additional"
          rows={3}
          value={draft.additional}
          onChange={(event) => change('additional', event.target.value)}
        />
      </Field>
      <p className="text-xs text-neutral-500">{t('fixedHint')}</p>
      <Field
        label={t('note')}
        htmlFor="chg-note"
        error={errors.note}
        hint={t('noteHint', { count: draft.note.length, max: LIMITS.note })}
        isRequired
      >
        <Textarea
          id="chg-note"
          rows={3}
          value={draft.note}
          maxLength={LIMITS.note}
          placeholder={t('notePlaceholder')}
          onChange={(event) => change('note', event.target.value)}
        />
      </Field>
      <div className="flex justify-end gap-2">
        <Button onClick={onCancel}>{t('cancel')}</Button>
        <Button variant="primary" disabled={isPending} onClick={submit}>
          {isPending ? t('sending') : t('send')}
        </Button>
      </div>
    </div>
  );
}
