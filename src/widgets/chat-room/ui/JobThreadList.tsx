'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { ApplicationStatusBadge } from '@/entities/application';
import type { ApplicationStatus, ChatSide, JobThread } from '@/entities/chat';
import { canChangeStatus, StatusChangeForm } from '@/features/change-application-status';
import { Link } from '@/shared/i18n';
import { Badge, Button, EmptyState } from '@/shared/ui';

interface Props {
  jobs: JobThread[];
  viewerSide: ChatSide;
  creatorName: string;
  onStatusChanged: (thread: JobThread, status: ApplicationStatus) => void;
  /** 선정에 필요한 브랜드 신원정보 등록 여부 · 선정 전 관문 */
  identityRegistered: boolean;
  requestSelect: (proceed: () => void) => void;
}

// 이 상대와 진행 중인 공고 (지원·제안과 상태, 공고 보기). 브랜드 쪽에서는 지원 상태를 여기서 바꿀 수 있다 (spec/chat.md 오른쪽 패널·모바일 시트).
export function JobThreadList({
  jobs,
  viewerSide,
  creatorName,
  onStatusChanged,
  identityRegistered,
  requestSelect,
}: Props) {
  const t = useTranslations('chat.panel');
  const [openId, setOpenId] = useState<string | null>(null);

  if (jobs.length === 0) return <EmptyState title={t('noJobs')} />;

  return (
    <ul className="flex flex-col divide-y divide-neutral-200">
      {jobs.map((thread) => {
        const isApplication = thread.kind === 'application';
        const status = thread.status;
        const current = status === 'offered' ? null : status;
        const canChange =
          viewerSide === 'brand' && isApplication && current !== null && canChangeStatus(current);
        return (
          <li key={thread.id} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0">
            <p className="text-sm font-medium text-neutral-900">{thread.jobTitle}</p>
            <div className="flex flex-wrap items-center gap-2">
              {status === 'offered' ? (
                <Badge>{viewerSide === 'brand' ? t('offeredByBrand') : t('offeredToMe')}</Badge>
              ) : (
                <ApplicationStatusBadge status={status} />
              )}
              <Link
                href={`/jobs/${thread.jobId}`}
                className="text-sm text-neutral-600 underline underline-offset-2 hover:text-neutral-900"
              >
                {t('viewJob')}
              </Link>
              {canChange && openId !== thread.id && (
                <Button size="sm" className="ml-auto" onClick={() => setOpenId(thread.id)}>
                  {t('changeStatus')}
                </Button>
              )}
            </div>
            {canChange && current && openId === thread.id && (
              <StatusChangeForm
                applicationId={thread.id}
                creatorName={creatorName}
                current={current}
                identityRegistered={identityRegistered}
                requestSelect={requestSelect}
                onCancel={() => setOpenId(null)}
                onChanged={(next) => {
                  setOpenId(null);
                  onStatusChanged(thread, next);
                }}
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}
