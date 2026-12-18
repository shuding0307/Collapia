'use client';

import { FilePen } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import { Link } from '@/shared/i18n';

import { listMyJobDrafts, type JobDraftOption } from '../api/listMyJobDrafts.action';

interface Props {
  /** 메뉴 항목 모양 (프로필 메뉴와 맞춘다) */
  itemClassName: string;
  /** 임시글을 골라 이동하면 부르는 쪽이 메뉴를 닫는다 */
  onPicked: () => void;
}

// "임시글 불러오기": 누르면 내 임시저장 공고를 그 자리에서 펼쳐 보여 주고, 고르면 이어서 쓰는 화면으로 간다.
export function JobDraftPicker({ itemClassName, onPicked }: Props) {
  const t = useTranslations('profileMenu');
  const [drafts, setDrafts] = useState<JobDraftOption[] | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, startLoading] = useTransition();

  function toggle() {
    const next = !isOpen;
    setIsOpen(next);
    if (!next) return;
    startLoading(async () => {
      setDrafts(await listMyJobDrafts());
    });
  }

  return (
    <>
      <button type="button" aria-expanded={isOpen} onClick={toggle} className={itemClassName}>
        <FilePen aria-hidden size={16} strokeWidth={1.5} className="text-neutral-500" />
        {t('loadDraft')}
      </button>
      {isOpen && (
        <div className="mx-3 mb-1 max-h-56 overflow-y-auto border-l border-neutral-200 pl-2">
          {drafts === null || (isLoading && drafts.length === 0) ? (
            <p role="status" className="px-2 py-2 text-xs text-neutral-500">
              {t('draftsLoading')}
            </p>
          ) : drafts.length === 0 ? (
            <p className="px-2 py-2 text-xs text-neutral-500">{t('draftsEmpty')}</p>
          ) : (
            <ul>
              {drafts.map((draft) => (
                <li key={draft.id}>
                  <Link
                    href={`/studio/jobs/new?draft=${draft.id}`}
                    onClick={onPicked}
                    className="flex flex-col rounded-md px-2 py-1.5 transition-colors hover:bg-neutral-100"
                  >
                    <span className="truncate text-sm text-neutral-900">
                      {draft.title || t('untitledDraft')}
                    </span>
                    <span className="truncate text-xs text-neutral-500">{draft.orgName}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </>
  );
}
