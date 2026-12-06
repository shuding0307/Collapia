'use server';

import { getTranslations } from 'next-intl/server';

import {
  ADMIN_MOCK_TODAY,
  CONTACT_REASON_MAX,
  getAdminUserContact,
  USER_ACTION_MESSAGE_MAX,
  type ModerationEntry,
  type SuspensionDuration,
  type UserStatus,
} from '@/entities/admin';
import { getViewer } from '@/entities/viewer';
import { fail, ok, type ActionResult } from '@/shared/lib';

export type UserModerationInput =
  | { kind: 'warn'; message: string }
  | { kind: 'suspend'; message: string; duration: SuspensionDuration }
  | { kind: 'unsuspend' }
  | { kind: 'revokeVerification'; message: string };

export interface UserModerationState {
  status: UserStatus;
  warningCount: number;
  isVerified: boolean;
}

export interface UserModerationResult {
  status: UserStatus;
  warningCount: number;
  isVerified: boolean;
  suspendedUntil: string | null;
  entry: ModerationEntry;
}

function addDays(date: string, days: number) {
  return new Date(Date.parse(date) + days * 86_400_000).toISOString().slice(0, 10);
}

// 회원 경고·정지·정지 해제·인증 취소 (API 3-9 moderateUser). 관리자만. 목업이라 저장·알림은 하지 않고, 화면이 들고 있는 현재 상태(from)로 전이를 검사한다.
// 정지하면 쓰기(공고·지원·메시지)가 막히고 공개 프로필·공고가 숨는다. 모든 처리는 감사 로그에 남고 사유는 회원에게 알림으로 간다.
// TODO(6단계): moderate_user RPC (상태 전이 + 알림 + audit_logs).
export async function moderateUser(
  userId: string,
  from: UserModerationState,
  input: UserModerationInput,
): Promise<ActionResult<UserModerationResult>> {
  const [tErrors, t, viewer] = await Promise.all([
    getTranslations('errors'),
    getTranslations('adminUsers.review.errors'),
    getViewer(),
  ]);
  if (!viewer) return fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED'));
  if (viewer.role !== 'admin') return fail('FORBIDDEN', tErrors('FORBIDDEN'));

  const allowed =
    input.kind === 'unsuspend'
      ? from.status === 'suspended'
      : input.kind === 'revokeVerification'
        ? from.isVerified
        : from.status === 'active';
  if (!allowed) return fail('INVALID_TRANSITION', t('unavailable'));

  const by = viewer.name;
  const id = `h-${userId}-${from.warningCount}-${input.kind}`;
  if (input.kind === 'unsuspend') {
    return ok({
      status: 'active',
      warningCount: from.warningCount,
      isVerified: from.isVerified,
      suspendedUntil: null,
      entry: { id, at: ADMIN_MOCK_TODAY, by, kind: 'unsuspend' },
    });
  }

  const message = input.message.trim();
  if (message === '') {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), {
      message: t('messageRequired'),
    });
  }
  if (message.length > USER_ACTION_MESSAGE_MAX) {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), {
      message: t('messageTooLong', { max: USER_ACTION_MESSAGE_MAX }),
    });
  }

  if (input.kind === 'warn') {
    return ok({
      status: from.status,
      warningCount: from.warningCount + 1,
      isVerified: from.isVerified,
      suspendedUntil: null,
      entry: { id, at: ADMIN_MOCK_TODAY, by, kind: 'warn', note: message },
    });
  }
  if (input.kind === 'revokeVerification') {
    return ok({
      status: from.status,
      warningCount: from.warningCount,
      isVerified: false,
      suspendedUntil: null,
      entry: { id, at: ADMIN_MOCK_TODAY, by, kind: 'revokeVerification', note: message },
    });
  }
  const until =
    input.duration === 'indefinite' ? null : addDays(ADMIN_MOCK_TODAY, Number(input.duration));
  return ok({
    status: 'suspended',
    warningCount: from.warningCount,
    isVerified: from.isVerified,
    suspendedUntil: until,
    entry: { id, at: ADMIN_MOCK_TODAY, by, kind: 'suspend', note: message, until },
  });
}

// 연락처 열람 (API 3-9 revealUserContact). 사유 필수, MFA 를 마친 관리자만, 열람 기록이 남고 관리자 한 명당 시간당 20회까지.
// TODO(6단계): reveal_user_contact RPC (사유 기록 + 시간당 20회 + MFA 확인).
export async function revealUserContact(
  userId: string,
  reason: string,
): Promise<ActionResult<{ email: string; phone: string | null }>> {
  const [tErrors, t, viewer] = await Promise.all([
    getTranslations('errors'),
    getTranslations('adminUsers.contact.errors'),
    getViewer(),
  ]);
  if (!viewer) return fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED'));
  if (viewer.role !== 'admin') return fail('FORBIDDEN', tErrors('FORBIDDEN'));

  const text = reason.trim();
  if (text === '') {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), { reason: t('reasonRequired') });
  }
  if (text.length > CONTACT_REASON_MAX) {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), {
      reason: t('reasonTooLong', { max: CONTACT_REASON_MAX }),
    });
  }
  const contact = await getAdminUserContact(userId);
  if (!contact) return fail('NOT_FOUND', tErrors('NOT_FOUND'));
  return ok(contact);
}
