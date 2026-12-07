'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import { Link } from '@/shared/i18n';
import { Button, buttonStyles, Card, Field, Notice, Select, Textarea } from '@/shared/ui';

import { sendOffer } from '../api/contactCreator.action';
import { CONTACT_MESSAGE_MAX } from '../model/limits';

import type { BrandOption, JobOption } from './ChatRequestForm';

interface Props {
  handle: string;
  brands: BrandOption[];
  jobs: JobOption[];
}

// 06-1 공고 제안하기: 내 공고에 지원해 달라고 제안한다. 크리에이터의 "받은 제안"에 보이고, 채팅과는 별개다.
export function OfferForm({ handle, brands, jobs }: Props) {
  const t = useTranslations('creatorPublic.offer');
  const [isOpen, setIsOpen] = useState(false);
  const [jobId, setJobId] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState('');
  const [sentTitle, setSentTitle] = useState('');
  const [isPending, startTransition] = useTransition();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const result = await sendOffer(handle, jobId, message);
      if (result.ok) {
        setSentTitle(jobs.find((job) => job.id === jobId)?.title ?? '');
        setIsOpen(false);
        setJobId('');
        setMessage('');
        setErrors({});
        setNotice('');
      } else {
        setErrors(result.fieldErrors ?? {});
        setNotice(result.fieldErrors ? '' : result.message);
      }
    });
  }

  return (
    <Card as="section" aria-labelledby="offer-title" className="flex flex-col gap-3 p-5">
      <h2 id="offer-title" className="text-lg font-semibold text-neutral-900">
        {t('title')}
      </h2>
      <p className="text-sm text-neutral-600">{t('body')}</p>
      {sentTitle && (
        <p role="status" className="text-sm text-success">
          {t('sent', { title: sentTitle })}
        </p>
      )}
      {jobs.length === 0 ? (
        <Link href="/studio/jobs/new" className={buttonStyles({ isFullWidth: true })}>
          {t('noJobs')}
        </Link>
      ) : !isOpen ? (
        <Button isFullWidth onClick={() => setIsOpen(true)}>
          {t('open')}
        </Button>
      ) : (
        <form noValidate onSubmit={submit} className="flex flex-col gap-4">
          {notice && <Notice tone="warning">{notice}</Notice>}
          <Field label={t('job')} htmlFor="offer-job" error={errors.job} isRequired>
            <Select
              id="offer-job"
              value={jobId}
              onChange={(event) => {
                setJobId(event.target.value);
                setErrors({});
              }}
            >
              <option value="">{t('jobPlaceholder')}</option>
              {jobs.map((job) => (
                <option key={job.id} value={job.id}>
                  {brands.length > 1
                    ? `${brands.find((brand) => brand.id === job.orgId)?.name ?? ''} · ${job.title}`
                    : job.title}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            label={t('message')}
            htmlFor="offer-message"
            error={errors.message}
            hint={t('messageCount', { count: message.length, max: CONTACT_MESSAGE_MAX })}
          >
            <Textarea
              id="offer-message"
              rows={3}
              value={message}
              maxLength={CONTACT_MESSAGE_MAX}
              placeholder={t('messagePlaceholder')}
              onChange={(event) => setMessage(event.target.value)}
            />
          </Field>
          <div className="flex gap-2">
            <Button className="flex-1" onClick={() => setIsOpen(false)}>
              {t('cancel')}
            </Button>
            <Button type="submit" variant="primary" className="flex-[2]" disabled={isPending}>
              {isPending ? t('sending') : t('submit')}
            </Button>
          </div>
        </form>
      )}
    </Card>
  );
}
