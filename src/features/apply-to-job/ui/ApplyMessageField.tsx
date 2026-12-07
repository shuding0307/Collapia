'use client';

import { useTranslations } from 'next-intl';

import { Field, Textarea } from '@/shared/ui';

import { useApplyForm } from '../model/ApplyFormContext';
import { MAX_MESSAGE_LENGTH } from '../model/application-input';

// 회사에 남길 말(선택). 지원서 임시저장·답변 미리 채우기는 MVP 이후다 (policy/README 결정 기록).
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
    </div>
  );
}
