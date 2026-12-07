'use client';

import { useTranslations } from 'next-intl';

// 개인정보 수집 · 이용 동의의 펼쳐 보는 안내 (수집 항목 · 목적 · 보유 기간 · 거부할 권리).
export function CreatorPrivacyNotice() {
  const t = useTranslations('preRegister.consent');
  const tCreator = useTranslations('preRegister.creator');
  const rows: [string, string][] = [
    [t('itemsLabel'), tCreator('privacyItems')],
    [t('purposeLabel'), t('purpose')],
    [t('retentionLabel'), t('retention')],
  ];

  return (
    <>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="font-medium text-neutral-900">{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2">{t('refuse')}</p>
    </>
  );
}
