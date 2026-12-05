'use client';

import { useTranslations } from 'next-intl';

import { Checkbox, Field, Textarea } from '@/shared/ui';

import { useApplyForm } from '../model/ApplyFormContext';
import { MAX_MESSAGE_LENGTH } from '../model/application-input';

// 회사에 남길 말(선택)과 "답변 미리 채우기" 선택. 미리 채우기는 저장 방식이 아직 정해지지 않았다 (worklog 참고).
export function ApplyMessageField() {
  const t = useTranslations('apply.message');
  const { initial, fieldErrors } = useApplyForm();

  return (
    <div className="flex flex-col gap-4">
      <Field
        label={
          <>
            {t('label')} <span className="font-normal text-neutral-500">({t('optional')})</span>
          </>
        }
        htmlFor="apply-message"
        error={fieldErrors.message}
      >
        <Textarea
          id="apply-message"
          name="message"
          rows={4}
          maxLength={MAX_MESSAGE_LENGTH}
          defaultValue={initial.message}
          placeholder={t('placeholder')}
        />
      </Field>
      <Checkbox name="prefill" defaultChecked={initial.prefill} label={t('prefill')} />
    </div>
  );
}
