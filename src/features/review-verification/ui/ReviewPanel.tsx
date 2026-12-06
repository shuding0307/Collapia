'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import {
  checklistFor,
  VERIFICATION_MESSAGE_MAX,
  type ChecklistItem,
  type VerificationRequest,
} from '@/entities/admin';
import { Button, Checkbox, ConfirmDialog, Field, FieldGroup, Notice, Textarea } from '@/shared/ui';

import {
  reviewVerification,
  type ReviewInput,
  type ReviewResult,
} from '../api/reviewVerification.action';

interface Props {
  request: VerificationRequest;
  onReviewed: (result: ReviewResult) => void;
}

// 인증 신청 처리: 확인 체크리스트 → 승인 / 반려 / 추가 자료 요청, 자동 승인 건은 확인 완료 / 배지 취소.
// 사유·요청 내용은 신청자에게 그대로 보인다. 부모는 신청서마다 key 를 달아 상태를 새로 시작한다.
export function ReviewPanel({ request, onReviewed }: Props) {
  const t = useTranslations('adminVerify.review');
  const [checked, setChecked] = useState<ChecklistItem[]>([]);
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState('');
  const [isRevokeOpen, setIsRevokeOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const isOpen = request.status === 'pending' || request.status === 'info_requested';
  const isAuto = request.status === 'auto_approved';

  function run(input: ReviewInput) {
    startTransition(async () => {
      const result = await reviewVerification(request.id, request.status, input);
      if (result.ok) {
        setIsRevokeOpen(false);
        setErrors({});
        setNotice('');
        onReviewed(result.data);
      } else {
        setIsRevokeOpen(false);
        setErrors(result.fieldErrors ?? {});
        setNotice(result.fieldErrors ? '' : result.message);
      }
    });
  }

  if (
    request.status === 'approved' ||
    request.status === 'rejected' ||
    request.status === 'revoked'
  ) {
    return (
      <div className="flex flex-col gap-2 text-sm">
        <p className="font-medium text-neutral-900">
          {t(`result.${request.status}`, { date: (request.decidedOn ?? '').replaceAll('-', '.') })}
        </p>
        {request.message && (
          <p className="text-neutral-600">
            <span className="font-medium text-neutral-900">{t('messageShown')}</span>
            <br />
            {request.message}
          </p>
        )}
      </div>
    );
  }

  const messageField = (
    <Field
      label={t(isAuto ? 'revokeReasonLabel' : 'messageLabel')}
      htmlFor="verify-message"
      error={errors.message}
      hint={t('messageHint', { count: message.length, max: VERIFICATION_MESSAGE_MAX })}
    >
      <Textarea
        id="verify-message"
        rows={4}
        value={message}
        maxLength={VERIFICATION_MESSAGE_MAX}
        placeholder={t(isAuto ? 'revokePlaceholder' : 'messagePlaceholder')}
        onChange={(event) => {
          setMessage(event.target.value);
          setErrors({});
        }}
      />
    </Field>
  );

  return (
    <div className="flex flex-col gap-4">
      {notice && <Notice tone="warning">{notice}</Notice>}
      {request.status === 'info_requested' && request.message && (
        <Notice>
          <span className="font-medium text-neutral-900">{t('infoRequested')}</span>
          <br />
          {request.message}
        </Notice>
      )}

      {isOpen ? (
        <>
          <FieldGroup legend={t('checklist.title')}>
            <div className="flex flex-col gap-2">
              {checklistFor(request).map((item) => (
                <Checkbox
                  key={item}
                  label={t(`checklist.${item}`)}
                  checked={checked.includes(item)}
                  onChange={() => {
                    setChecked(
                      checked.includes(item)
                        ? checked.filter((i) => i !== item)
                        : [...checked, item],
                    );
                    setErrors({});
                  }}
                />
              ))}
            </div>
            {errors.checklist && (
              <p role="alert" className="text-xs text-danger">
                {errors.checklist}
              </p>
            )}
          </FieldGroup>
          {messageField}
          <div className="grid grid-cols-2 gap-2">
            <Button disabled={isPending} onClick={() => run({ kind: 'reject', message })}>
              {t('reject')}
            </Button>
            <Button disabled={isPending} onClick={() => run({ kind: 'requestInfo', message })}>
              {t('requestInfo')}
            </Button>
            <Button
              variant="primary"
              className="col-span-2"
              disabled={isPending}
              onClick={() => run({ kind: 'approve', checked })}
            >
              {t('approve')}
            </Button>
          </div>
        </>
      ) : (
        <>
          <Notice>{t('autoNotice')}</Notice>
          {messageField}
          <div className="grid grid-cols-2 gap-2">
            <Button
              disabled={isPending}
              onClick={() => {
                if (message.trim() === '') {
                  setErrors({ message: t('errors.messageRequired') });
                  return;
                }
                setIsRevokeOpen(true);
              }}
            >
              {t('revoke')}
            </Button>
            <Button
              variant="primary"
              disabled={isPending}
              onClick={() => run({ kind: 'confirmAuto' })}
            >
              {t('confirmAuto')}
            </Button>
          </div>
          <ConfirmDialog
            isOpen={isRevokeOpen}
            onClose={() => setIsRevokeOpen(false)}
            title={t('revokeConfirm.title')}
            description={t('revokeConfirm.description')}
            confirmLabel={t('revokeConfirm.confirm')}
            cancelLabel={t('revokeConfirm.cancel')}
            isPending={isPending}
            onConfirm={() => run({ kind: 'revokeAuto', message })}
          />
        </>
      )}
    </div>
  );
}
