'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import { Button, Dialog, Field, FieldGroup, Textarea } from '@/shared/ui';

import { submitReview } from '../api/submitReview.action';
import { PAYMENT_ANSWERS, REVIEW_BODY_MAX } from '../model/limits';

interface Props {
  collaborationId: string;
  /** 누가 쓰는지: 크리에이터는 보수 질문이 더 있다 */
  side: 'brand' | 'creator';
  /** 상대 이름 (브랜드 쪽이면 크리에이터, 크리에이터 쪽이면 브랜드) */
  targetName: string;
  size?: 'sm' | 'md';
  className?: string;
  onSubmitted?: () => void;
}

// "후기 쓰기": 별점 1~5와 후기(최대 500자). 크리에이터는 "약속한 보수를 받았나요?"에도 답한다 (운영팀만 봄).
// 서로 모르게 쓰고 동시에 공개되며, 공개 전에는 고칠 수 있다.
export function WriteReviewButton({
  collaborationId,
  side,
  targetName,
  size,
  className,
  onSubmitted,
}: Props) {
  const t = useTranslations('collabs.reviewForm');
  const [isOpen, setIsOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [body, setBody] = useState('');
  const [payment, setPayment] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);
  const [isPending, startTransition] = useTransition();

  if (done) return <p className="text-sm text-neutral-600">{t('done')}</p>;

  function submit(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const result = await submitReview(collaborationId, rating, body, payment);
      if (result.ok) {
        setDone(true);
        setIsOpen(false);
        onSubmitted?.();
      } else setErrors(result.fieldErrors ?? { body: result.message });
    });
  }

  return (
    <>
      <Button size={size} className={className} onClick={() => setIsOpen(true)}>
        {t('button')}
      </Button>
      <Dialog
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title={t('title', { name: targetName })}
        closeLabel={t('close')}
      >
        <form noValidate onSubmit={submit} className="flex flex-col gap-4">
          <p className="text-sm text-neutral-600">{t('intro')}</p>
          <FieldGroup legend={t('rating')}>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((value) => (
                <label
                  key={value}
                  className="flex size-10 cursor-pointer items-center justify-center rounded-control border border-neutral-200 text-sm text-neutral-900 has-[:checked]:border-neutral-900 has-[:checked]:bg-neutral-900 has-[:checked]:text-neutral-0 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent"
                >
                  <input
                    type="radio"
                    name={`rating-${collaborationId}`}
                    value={value}
                    checked={rating === value}
                    onChange={() => {
                      setRating(value);
                      setErrors({});
                    }}
                    className="sr-only"
                  />
                  <span aria-label={t('ratingOption', { value })}>{value}</span>
                </label>
              ))}
            </div>
            {errors.rating && (
              <p role="alert" className="text-xs text-danger">
                {errors.rating}
              </p>
            )}
          </FieldGroup>
          <Field
            label={t('body')}
            htmlFor={`review-body-${collaborationId}`}
            error={errors.body}
            hint={t('count', { count: body.length, max: REVIEW_BODY_MAX })}
          >
            <Textarea
              id={`review-body-${collaborationId}`}
              rows={4}
              value={body}
              maxLength={REVIEW_BODY_MAX}
              placeholder={t('placeholder')}
              onChange={(event) => {
                setBody(event.target.value);
                setErrors({});
              }}
            />
          </Field>
          {side === 'creator' && (
            <FieldGroup legend={t('payment.label')} hint={t('payment.hint')}>
              <div className="flex flex-wrap gap-2">
                {PAYMENT_ANSWERS.map((value) => (
                  <label
                    key={value}
                    className="flex cursor-pointer items-center gap-2 rounded-control border border-neutral-200 px-3 py-2 text-sm has-[:checked]:border-neutral-900"
                  >
                    <input
                      type="radio"
                      name={`payment-${collaborationId}`}
                      checked={payment === value}
                      onChange={() => {
                        setPayment(value);
                        setErrors({});
                      }}
                      className="size-4 accent-accent"
                    />
                    {t(`payment.${value}`)}
                  </label>
                ))}
              </div>
              {errors.payment && (
                <p role="alert" className="text-xs text-danger">
                  {errors.payment}
                </p>
              )}
            </FieldGroup>
          )}
          <Button type="submit" variant="primary" disabled={isPending}>
            {isPending ? t('submitting') : t('submit')}
          </Button>
        </form>
      </Dialog>
    </>
  );
}
