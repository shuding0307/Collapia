'use client';

import { Play } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import type { CreatorProfile } from '@/entities/creator';
import { Button, Field, InfoDisclosure, Input, ProfileSection } from '@/shared/ui';
import { useSectionSave } from '@/shared/lib';

import { savePortfolioLinks } from '../api/updateCreatorProfile.action';
import { classifyPortfolioUrl } from '../model/links';
import { LIMITS, type PortfolioLinkInput } from '../model/validate';

interface Props {
  profile: CreatorProfile;
}

// 포트폴리오 영상은 링크로만 추가한다 (MVP, ADR-0011). 조회수는 어디에도 보여주지 않는다 (policy/accounts).
export function PortfolioSection({ profile }: Props) {
  const t = useTranslations('editProfile.portfolio');
  const tPlatform = useTranslations('job.platform');
  const [items, setItems] = useState<PortfolioLinkInput[]>(
    profile.portfolio.map(({ id, title, url }) => ({ id, title, url })),
  );
  const [isAdding, setIsAdding] = useState(false);
  const [draftUrl, setDraftUrl] = useState('');
  const [draftTitle, setDraftTitle] = useState('');
  const [draftError, setDraftError] = useState('');
  const form = useSectionSave(
    () => savePortfolioLinks(items),
    ({ idMap }, { rebase }) => {
      setItems((prev) => prev.map((item) => ({ ...item, id: idMap[item.id] ?? item.id })));
      // 임시 id 가 실제 id 로 바뀐 값을 새 기준으로 잡는다 (사용자가 고친 게 아니다)
      rebase();
    },
    items,
  );

  function platformLabel(url: string) {
    const kind = classifyPortfolioUrl(url);
    return kind === null ? '' : kind === 'drive' ? t('drive') : tPlatform(kind);
  }

  function handleAdd() {
    const url = draftUrl.trim();
    if (!url) return setDraftError(t('errors.required'));
    if (!/^https:\/\//i.test(url)) return setDraftError(t('errors.https'));
    if (!classifyPortfolioUrl(url)) return setDraftError(t('errors.domain'));
    setItems((prev) => [
      ...prev,
      { id: `new-${crypto.randomUUID()}`, title: draftTitle.trim(), url },
    ]);
    setDraftUrl('');
    setDraftTitle('');
    setDraftError('');
    setIsAdding(false);
    form.reset();
  }

  return (
    <ProfileSection
      id="profile-portfolio"
      title={t('title')}
      description={t('description')}
      action={
        <Button size="sm" onClick={() => setIsAdding((prev) => !prev)} aria-expanded={isAdding}>
          {t('add')}
        </Button>
      }
      save={{
        onSave: form.save,
        isPending: form.isPending,
        isDirty: form.isDirty,
        status: form.status,
        message: form.message,
      }}
    >
      {isAdding && (
        <div className="flex flex-col gap-3 rounded-card border border-neutral-200 bg-neutral-50 p-4">
          <div className="grid gap-3 md:grid-cols-[2fr_1fr]">
            <Field label={t('url')} htmlFor="portfolio-draft-url" error={draftError}>
              <Input
                id="portfolio-draft-url"
                type="url"
                inputMode="url"
                value={draftUrl}
                placeholder="https://www.tiktok.com/@…/video/…"
                onChange={(event) => setDraftUrl(event.target.value)}
              />
            </Field>
            <Field label={t('titleLabel')} htmlFor="portfolio-draft-title">
              <Input
                id="portfolio-draft-title"
                value={draftTitle}
                maxLength={LIMITS.portfolioTitle}
                onChange={(event) => setDraftTitle(event.target.value)}
              />
            </Field>
          </div>
          <p className="text-xs text-neutral-500">{t('allowed')}</p>
          <InfoDisclosure label={t('driveGuideLabel')} title={t('driveGuideTitle')}>
            <ul className="flex list-disc flex-col gap-1 pl-5">
              <li>{t('driveGuide1')}</li>
              <li>{t('driveGuide2')}</li>
            </ul>
          </InfoDisclosure>
          <div className="flex justify-end gap-2">
            <Button size="sm" onClick={() => setIsAdding(false)}>
              {t('cancel')}
            </Button>
            <Button size="sm" variant="primary" onClick={handleAdd}>
              {t('addConfirm')}
            </Button>
          </div>
        </div>
      )}

      {items.length === 0 ? (
        <p className="text-sm text-neutral-500">{t('empty')}</p>
      ) : (
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {items.map((item, index) => (
            <li key={item.id} className="flex flex-col gap-2">
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t('open', { title: item.title || platformLabel(item.url) })}
                className="flex aspect-[9/16] flex-col items-center justify-center gap-2 rounded-control border border-neutral-200 bg-neutral-100 text-sm text-neutral-600 transition-colors hover:border-neutral-300 hover:bg-neutral-200"
              >
                <Play aria-hidden size={20} strokeWidth={1.5} />
                <span className="text-xs text-neutral-500">{platformLabel(item.url)}</span>
              </a>
              <Field
                label={t('titleLabel')}
                htmlFor={`portfolio-title-${item.id}`}
                error={
                  form.fieldErrors[`items.${index}.title`] ?? form.fieldErrors[`items.${index}.url`]
                }
              >
                <Input
                  id={`portfolio-title-${item.id}`}
                  value={item.title}
                  maxLength={LIMITS.portfolioTitle}
                  className="h-9"
                  onChange={(event) => {
                    setItems((prev) =>
                      prev.map((value) =>
                        value.id === item.id ? { ...value, title: event.target.value } : value,
                      ),
                    );
                    form.reset();
                  }}
                />
              </Field>
              <Button
                variant="ghost"
                size="sm"
                className="self-start"
                aria-label={t('removeItem', { title: item.title || platformLabel(item.url) })}
                onClick={() => {
                  setItems((prev) => prev.filter((value) => value.id !== item.id));
                  form.reset();
                }}
              >
                {t('remove')}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </ProfileSection>
  );
}
