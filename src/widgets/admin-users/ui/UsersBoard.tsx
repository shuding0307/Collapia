'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';

import {
  ADMIN_USER_TABS,
  matchesAdminUserTab,
  parseAdminUserTab,
  SIGNUP_PATHS,
  USER_VERIFICATION_FILTERS,
  type AdminUser,
  type AdminUserTab,
  type SignupPath,
  type UserVerificationFilter,
} from '@/entities/admin';
import type { UserModerationResult } from '@/features/moderate-user';
import { usePathname, useRouter } from '@/shared/i18n';
import { cn, useMediaQuery } from '@/shared/lib';
import {
  Badge,
  ButtonTabs,
  EmptyState,
  Input,
  ListDetail,
  Select,
  Switch,
  type BadgeTone,
} from '@/shared/ui';

import { UserDetail } from './UserDetail';
import { useActivityText } from './useActivityText';

interface Props {
  initialUsers: AdminUser[];
}

const GRID = 'md:grid md:grid-cols-[1.5fr_0.7fr_1fr_0.6fr_1.4fr_0.8fr] md:items-center md:gap-4';

// A4 회원 관리: 유형 탭, 검색·인증 상태·가입 경로 필터, 회원 목록, 처리 패널.
// 검색은 이름·소속·가려진 이메일만 본다 (실제로는 서버 검색이라 가려지지 않은 연락처는 화면에 내려오지 않는다).
export function UsersBoard({ initialUsers }: Props) {
  const t = useTranslations('adminUsers');
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const activityText = useActivityText();
  const tab = parseAdminUserTab(searchParams?.get('tab'));
  const [users, setUsers] = useState(initialUsers);
  const [openId, setOpenId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [verification, setVerification] = useState<UserVerificationFilter | ''>('');
  const [path, setPath] = useState<SignupPath | ''>('');
  const [hideIncomplete, setHideIncomplete] = useState(false);

  // 온보딩 미완료 제외를 켜면 탭 숫자도 같이 줄어든다
  const base = useMemo(
    () => (hideIncomplete ? users.filter((user) => user.onboarded) : users),
    [users, hideIncomplete],
  );

  const counts = Object.fromEntries(
    ADMIN_USER_TABS.map((value) => [
      value,
      base.filter((user) => matchesAdminUserTab(user, value)).length,
    ]),
  ) as Record<AdminUserTab, number>;

  const visible = useMemo(() => {
    const text = query.trim().toLowerCase();
    return base
      .filter((user) => matchesAdminUserTab(user, tab))
      .filter((user) => (verification ? user.verification.state === verification : true))
      .filter((user) => (path ? user.signupPath === path : true))
      .filter((user) =>
        text
          ? [user.name, user.affiliation ?? '', user.emailMasked].some((field) =>
              field.toLowerCase().includes(text),
            )
          : true,
      );
  }, [base, tab, verification, path, query]);

  const selected =
    visible.find((user) => user.id === openId) ?? (isDesktop ? (visible[0] ?? null) : null);

  const dateFormat = new Intl.DateTimeFormat(locale, {
    month: '2-digit',
    day: '2-digit',
    timeZone: 'UTC',
  });

  function selectTab(next: AdminUserTab) {
    router.replace(next === 'all' ? pathname : `${pathname}?tab=${next}`, { scroll: false });
    setOpenId(null);
  }

  function applyResult(id: string, result: UserModerationResult) {
    setUsers((current) =>
      current.map((user) =>
        user.id === id
          ? {
              ...user,
              status: result.status,
              warningCount: result.warningCount,
              suspendedUntil: result.suspendedUntil,
              verification:
                user.verification.state === 'verified' && !result.isVerified
                  ? { state: 'none' }
                  : user.verification,
              history: [result.entry, ...user.history],
            }
          : user,
      ),
    );
  }

  function statusBadge(user: AdminUser): { label: string; tone: BadgeTone } {
    if (user.status === 'suspended') return { label: t('statuses.suspended'), tone: 'danger' };
    if (user.warningCount > 0) {
      return { label: t('statuses.warned', { count: user.warningCount }), tone: 'warning' };
    }
    return { label: t('statuses.active'), tone: 'neutral' };
  }

  function verificationText(user: AdminUser) {
    switch (user.verification.state) {
      case 'verified':
        return t('verification.verified', { brand: user.verification.brandName });
      case 'reviewing':
        return t('verification.reviewing');
      default:
        return '-';
    }
  }

  const detail = selected && (
    <UserDetail
      key={`${selected.id}-${selected.status}-${selected.warningCount}-${selected.verification.state}`}
      user={selected}
      onModerated={(result) => applyResult(selected.id, result)}
    />
  );

  return (
    <div className="flex flex-col gap-5">
      <ButtonTabs
        label={t('tabsLabel')}
        value={tab}
        onChange={selectTab}
        items={ADMIN_USER_TABS.map((value) => ({
          value,
          label: t(`tabs.${value}`),
          count: counts[value],
        }))}
      />
      <div className="grid gap-3 md:grid-cols-[1fr_11rem_11rem]">
        <Input
          type="search"
          value={query}
          placeholder={t('search.placeholder')}
          aria-label={t('search.label')}
          onChange={(event) => setQuery(event.target.value)}
        />
        <Select
          aria-label={t('filters.verification')}
          value={verification}
          onChange={(event) => setVerification(event.target.value as UserVerificationFilter | '')}
        >
          <option value="">{t('filters.allVerification')}</option>
          {USER_VERIFICATION_FILTERS.map((value) => (
            <option key={value} value={value}>
              {t(`filters.verificationOptions.${value}`)}
            </option>
          ))}
        </Select>
        <Select
          aria-label={t('filters.path')}
          value={path}
          onChange={(event) => setPath(event.target.value as SignupPath | '')}
        >
          <option value="">{t('filters.allPaths')}</option>
          {SIGNUP_PATHS.map((value) => (
            <option key={value} value={value}>
              {t(`paths.${value}`)}
            </option>
          ))}
        </Select>
      </div>
      <div className="flex items-center gap-3">
        <Switch
          checked={hideIncomplete}
          onChange={setHideIncomplete}
          labelledBy="admin-users-hide-incomplete"
        />
        <span id="admin-users-hide-incomplete" className="text-sm text-neutral-700">
          {t('filters.hideIncomplete')}
        </span>
      </div>
      <ListDetail
        isDesktop={isDesktop}
        detail={detail ?? null}
        onClose={() => setOpenId(null)}
        asideLabel={t('detail.label')}
        panelTitle={selected?.name ?? ''}
        closeLabel={t('detail.close')}
        list={
          <section
            aria-label={t('listLabel')}
            className="rounded-card border border-neutral-200 bg-neutral-0"
          >
            {visible.length === 0 ? (
              <EmptyState title={t('empty')} />
            ) : (
              <>
                <div
                  aria-hidden
                  className={cn(
                    'hidden border-b border-neutral-200 px-5 py-3 text-xs text-neutral-500',
                    GRID,
                  )}
                >
                  <span>{t('columns.user')}</span>
                  <span>{t('columns.kind')}</span>
                  <span>{t('columns.verification')}</span>
                  <span>{t('columns.joined')}</span>
                  <span>{t('columns.activity')}</span>
                  <span>{t('columns.status')}</span>
                </div>
                <ul>
                  {visible.map((user) => {
                    const badge = statusBadge(user);
                    return (
                      <li key={user.id} className="border-b border-neutral-200 last:border-b-0">
                        <button
                          type="button"
                          aria-current={selected?.id === user.id ? 'true' : undefined}
                          onClick={() => setOpenId(user.id)}
                          className={cn(
                            'flex w-full flex-col gap-1.5 px-5 py-4 text-left text-sm transition-colors hover:bg-neutral-50 aria-[current=true]:bg-neutral-100',
                            GRID,
                          )}
                        >
                          <span className="flex flex-col">
                            <span className="flex items-center gap-2 font-medium text-neutral-900">
                              {user.name || (
                                <span className="text-neutral-500">{t('unnamed')}</span>
                              )}
                              {!user.onboarded && <Badge tone="warning">{t('incomplete')}</Badge>}
                            </span>
                            <span className="text-neutral-500">
                              {user.affiliation
                                ? `${user.affiliation} · ${t(`paths.${user.signupPath}`)}`
                                : `${user.emailMasked} · ${t(`paths.${user.signupPath}`)}`}
                            </span>
                          </span>
                          <span className="text-neutral-900">{t(`kinds.${user.kind}`)}</span>
                          <span className="text-neutral-900">{verificationText(user)}</span>
                          <span className="text-neutral-600 tabular-nums">
                            {dateFormat.format(new Date(user.joinedOn))}
                          </span>
                          <span className="text-neutral-900">{activityText(user.activity)}</span>
                          <span>
                            <Badge tone={badge.tone}>{badge.label}</Badge>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </section>
        }
      />
    </div>
  );
}
