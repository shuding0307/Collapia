import { useLocale, useTranslations } from 'next-intl';

import type { AdminUser, ModerationEntry } from '@/entities/admin';
import {
  ContactReveal,
  UserModerationPanel,
  type UserModerationResult,
} from '@/features/moderate-user';
import { Link } from '@/shared/i18n';
import { Avatar } from '@/shared/ui';

import { useActivityText } from './useActivityText';

interface Props {
  user: AdminUser;
  onModerated: (result: UserModerationResult) => void;
}

function HistoryLine({ entry }: { entry: ModerationEntry }) {
  const t = useTranslations('adminUsers.history');
  const tMethod = useTranslations('adminUsers.methods');
  const date = entry.at.slice(5).replace('-', '/');
  const line = (() => {
    switch (entry.kind) {
      case 'warn':
        return t('warn', { note: entry.note });
      case 'suspend':
        return t('suspend', { note: entry.note });
      case 'unsuspend':
        return t('unsuspend');
      case 'revokeVerification':
        return t('revokeVerification', { note: entry.note });
      case 'verificationApproved':
        return t('verificationApproved', { brand: entry.brandName, method: tMethod(entry.method) });
    }
  })();
  return (
    <li className="flex flex-col gap-0.5 border-b border-neutral-200 py-3 text-sm last:border-b-0">
      <span className="text-neutral-900">
        <span className="mr-2 text-neutral-500 tabular-nums">{date}</span>
        {line}
      </span>
      <span className="text-neutral-500">{t('by', { name: entry.by })}</span>
    </li>
  );
}

// 상세: 연락처(가림 → 보기) · 가입 · 인증 · 활동 · 처리 이력 · 처리 패널.
export function UserDetail({ user, onModerated }: Props) {
  const t = useTranslations('adminUsers.detail');
  const tKind = useTranslations('adminUsers.kinds');
  const tPath = useTranslations('adminUsers.paths');
  const tMethod = useTranslations('adminUsers.methods');
  const tVerify = useTranslations('adminUsers.verification');
  const tStatus = useTranslations('adminUsers.statuses');
  const locale = useLocale();
  const activityText = useActivityText();
  const joined = new Intl.DateTimeFormat(locale, {
    month: '2-digit',
    day: '2-digit',
    timeZone: 'UTC',
  }).format(new Date(user.joinedOn));

  const verificationText =
    user.verification.state === 'verified'
      ? `${user.verification.brandName} · ${tMethod(user.verification.method)}`
      : user.verification.state === 'reviewing'
        ? tVerify('reviewing')
        : '-';

  const rows: Array<[string, React.ReactNode]> = [
    [t('email'), <ContactReveal key={user.id} userId={user.id} emailMasked={user.emailMasked} />],
    [t('signup'), `${tPath(user.signupPath)} · ${joined}`],
    [t('verification'), verificationText],
    [t('activity'), activityText(user.activity)],
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-4">
        <Avatar name={user.name} size="lg" />
        <div className="flex min-w-0 flex-1 flex-col">
          <h2 className="truncate text-lg font-semibold text-neutral-900">{user.name}</h2>
          <p className="text-sm text-neutral-600">
            {user.affiliation
              ? t('kindWithAffiliation', { kind: tKind(user.kind), affiliation: user.affiliation })
              : tKind(user.kind)}
          </p>
        </div>
        {user.status === 'suspended' && (
          <span className="text-sm font-medium text-danger">{tStatus('suspended')}</span>
        )}
      </div>

      <dl className="flex flex-col">
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="flex items-baseline justify-between gap-4 border-b border-neutral-200 py-3 text-sm"
          >
            <dt className="shrink-0 text-neutral-600">{label}</dt>
            <dd className="text-right font-medium text-neutral-900">{value}</dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="user-history" className="flex flex-col">
        <h3 id="user-history" className="text-sm font-medium text-neutral-900">
          {t('history')}
        </h3>
        {user.history.length === 0 ? (
          <p className="pt-2 text-sm text-neutral-500">{t('noHistory')}</p>
        ) : (
          <ul>
            {user.history.map((entry) => (
              <HistoryLine key={entry.id} entry={entry} />
            ))}
          </ul>
        )}
      </section>

      <UserModerationPanel user={user} onModerated={onModerated} />

      {user.profileHref && (
        <Link
          href={user.profileHref}
          className="w-fit text-sm text-neutral-900 underline underline-offset-4"
        >
          {t('openProfile')}
        </Link>
      )}
    </div>
  );
}
