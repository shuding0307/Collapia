import { getTranslations } from 'next-intl/server';

import { CloseJobButton } from '@/features/close-job';
import { canEditOpenJob } from '@/features/create-job';
import { SaveJobButton } from '@/features/save-job';
import { getMyApplicationForJob } from '@/entities/application/server';
import { isJobSaved } from '@/entities/job/server';
import { getViewer } from '@/entities/viewer';
import { SAVED_JOBS_ENABLED } from '@/shared/config/features';
import { Link } from '@/shared/i18n';
import { loginHref } from '@/shared/lib';
import { buttonStyles } from '@/shared/ui';

import type { JobStatus } from '@/entities/job';

interface Props {
  jobId: string;
  jobTitle: string;
  /** 이 공고를 올린 브랜드 (회사·매니저가 그 브랜드 멤버인지 확인한다) */
  orgSlug: string;
  jobStatus: JobStatus;
  /** card: PC 오른쪽 카드 (세로로 쌓음) / bar: 모바일 하단 고정 바 (저장 + 주 버튼) */
  variant: 'card' | 'bar';
}

// 보는 사람(비로그인·크리에이터·회사/매니저·관리자)과 지원 상태에 따라 버튼이 달라진다 (spec/jobs.md 09, M3).
// 쿠키를 읽으므로 호출하는 쪽에서 <Suspense> 로 감싼다.
export async function JobActions({ jobId, jobTitle, orgSlug, jobStatus, variant }: Props) {
  const [t, viewer] = await Promise.all([getTranslations('jobDetail.actions'), getViewer()]);
  const isBar = variant === 'bar';
  const mainClass = isBar ? 'flex-1' : 'w-full';
  const wrapClass = isBar ? 'flex flex-wrap gap-2' : 'flex flex-col gap-2';

  // 지원자 관리는 이 공고 브랜드의 회사·매니저와 관리자에게만 보인다. 크리에이터·비로그인에게는 없다.
  if (viewer && (viewer.role === 'company' || viewer.role === 'manager')) {
    // 다른 브랜드의 회사·매니저는 이 공고에 할 수 있는 일이 없다.
    if (!viewer.orgs.some((org) => org.slug === orgSlug)) return null;
    const canEdit = jobStatus === 'open' && (await canEditOpenJob(jobId));
    return (
      <div className={wrapClass}>
        <Link
          href={`/studio/jobs/${jobId}/applicants`}
          className={buttonStyles({ variant: 'primary', className: mainClass })}
        >
          {t('viewApplicants')}
        </Link>
        {/* 게시한 공고는 지원자가 생기기 전까지만 고칠 수 있다 (policy/jobs-and-applications). 삭제는 못 하고 마감만 한다 */}
        {canEdit && (
          <Link
            href={`/studio/jobs/${jobId}/edit`}
            className={buttonStyles({ className: mainClass })}
          >
            {t('edit')}
          </Link>
        )}
        {/* 이 공고의 내용을 새 글 작성으로 가져와 새로 올린다 (임시저장은 "이어서 작성"이 따로 있다) */}
        {jobStatus !== 'draft' && (
          <Link
            href={`/studio/jobs/new?from=${jobId}`}
            className={buttonStyles({ className: mainClass })}
          >
            {t('copyAsNew')}
          </Link>
        )}
        {jobStatus === 'open' && (
          <CloseJobButton jobId={jobId} title={jobTitle} className={mainClass} />
        )}
      </div>
    );
  }

  if (viewer?.role === 'admin') {
    return (
      <div className={wrapClass}>
        <Link
          href={`/studio/jobs/${jobId}/applicants`}
          className={buttonStyles({ variant: 'primary', className: mainClass })}
        >
          {t('viewApplicants')}
        </Link>
        <Link href="/admin/jobs" className={buttonStyles({ className: mainClass })}>
          {t('adminOpen')}
        </Link>
      </div>
    );
  }

  const [application, isSaved] = viewer
    ? await Promise.all([
        getMyApplicationForJob(viewer.id, jobId),
        SAVED_JOBS_ENABLED && viewer.role === 'creator' ? isJobSaved(viewer.id, jobId) : false,
      ])
    : [null, false];
  const status = application?.status;
  const isClosed = jobStatus !== 'open';

  let main: React.ReactNode;
  if (status === 'applied' || status === 'reviewing' || status === 'selected') {
    main = (
      <Link
        href="/me/applications"
        className={buttonStyles({ variant: 'primary', className: mainClass })}
      >
        {t('viewApplication')}
      </Link>
    );
  } else if (status === 'rejected') {
    main = (
      <button type="button" disabled className={buttonStyles({ className: mainClass })}>
        {t('cannotReapply')}
      </button>
    );
  } else if (isClosed) {
    main = (
      <button type="button" disabled className={buttonStyles({ className: mainClass })}>
        {t('closed')}
      </button>
    );
  } else {
    main = (
      <Link
        href={viewer ? `/jobs/${jobId}/apply` : loginHref(`/jobs/${jobId}/apply`)}
        className={buttonStyles({ variant: 'primary', className: mainClass })}
      >
        {status ? t('reapply') : viewer ? t('apply') : t('loginToApply')}
      </Link>
    );
  }

  // 관심 공고 저장은 MVP 이후 (SAVED_JOBS_ENABLED)
  const save = !SAVED_JOBS_ENABLED ? null : viewer ? (
    <SaveJobButton
      jobId={jobId}
      initialSaved={isSaved}
      isCompact={isBar}
      className={isBar ? undefined : 'w-full'}
    />
  ) : (
    <Link
      href={loginHref(`/jobs/${jobId}`)}
      className={buttonStyles({ className: isBar ? undefined : 'w-full' })}
    >
      {isBar ? t('saveShort') : t('save')}
    </Link>
  );

  return isBar ? (
    <div className="flex gap-2">
      {save}
      {main}
    </div>
  ) : (
    <div className="flex flex-col gap-2">
      {main}
      {save}
    </div>
  );
}
