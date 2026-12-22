'use client';

import { useTranslations } from 'next-intl';

import { Button } from './Button';
import { Card } from './Card';

interface Props {
  id: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  /** 제목 오른쪽 (예: "+ 영상 추가") */
  action?: React.ReactNode;
  save: {
    onSave: () => void;
    isPending: boolean;
    /** false 면 바뀐 게 없어서 저장 버튼을 끈다 (넘기지 않으면 항상 켠다) */
    isDirty?: boolean;
    status: 'idle' | 'saved' | 'error';
    message: string;
  };
  children: React.ReactNode;
}

// 프로필 편집의 섹션 카드: 제목, 내용, 저장 버튼과 결과 문구. 섹션마다 따로 저장한다.
export function ProfileSection({ id, title, description, action, save, children }: Props) {
  const t = useTranslations('editProfile.save');
  return (
    <Card as="section" aria-labelledby={id} className="flex flex-col gap-5 p-5 md:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 id={id} className="text-lg font-semibold text-neutral-900">
            {title}
          </h2>
          {description && <p className="text-sm text-neutral-500">{description}</p>}
        </div>
        {action}
      </div>
      {children}
      <div className="flex items-center justify-end gap-3 border-t border-neutral-200 pt-4">
        <p
          role="status"
          className={save.status === 'error' ? 'text-sm text-danger' : 'text-sm text-success'}
        >
          {save.status === 'saved' && t('saved')}
          {save.status === 'error' && save.message}
        </p>
        <Button
          variant="primary"
          size="sm"
          onClick={save.onSave}
          disabled={save.isPending || save.isDirty === false}
        >
          {save.isPending ? t('saving') : t('button')}
        </Button>
      </div>
    </Card>
  );
}
