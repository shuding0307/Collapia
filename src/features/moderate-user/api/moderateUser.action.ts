'use server';

import { getTranslations } from 'next-intl/server';

import {
  CONTACT_REASON_MAX,
  USER_ACTION_MESSAGE_MAX,
  type ModerationEntry,
  type SuspensionDuration,
  type UserStatus,
} from '@/entities/admin';
import { getAdminUser } from '@/entities/admin/server';
import { getViewer } from '@/entities/viewer';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { ERROR_CODES, fail, ok, type ActionResult, type ErrorCode } from '@/shared/lib';

export type UserModerationInput =
  | { kind: 'warn'; message: string }
  | { kind: 'suspend'; message: string; duration: SuspensionDuration }
  | { kind: 'unsuspend' }
  | { kind: 'revokeVerification'; message: string };

export interface UserModerationResult {
  status: UserStatus;
  warningCount: number;
  isVerified: boolean;
  suspendedUntil: string | null;
  entry: ModerationEntry;
}

function errorCodeOf(message: string): ErrorCode {
  return (ERROR_CODES as readonly string[]).includes(message) ? (message as ErrorCode) : 'INTERNAL';
}

// 화면의 처리 → moderate_user 의 action
const ACTIONS = {
  warn: 'warn',
  suspend: 'suspend',
  unsuspend: 'unsuspend',
  revokeVerification: 'revoke_verification',
} as const;

// 회원 경고·정지·정지 해제·인증 취소 (API 3-9 moderateUser). 관리자만. 정지하면 쓰기(공고·지원·메시지)가 막힌다.
// 실제 회원은 moderate_user RPC (상태 전이 검사, 알림, audit_logs)로 저장하고 DB 의 처리 결과를 다시 읽어 돌려준다.
export async function moderateUser(
  userId: string,
  input: UserModerationInput,
): Promise<ActionResult<UserModerationResult>> {
  const [tErrors, t, viewer] = await Promise.all([
    getTranslations('errors'),
    getTranslations('adminUsers.review.errors'),
    getViewer(),
  ]);
  if (!viewer) return fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED'));
  if (viewer.role !== 'admin') return fail('FORBIDDEN', tErrors('FORBIDDEN'));

  return moderateRealUser(userId, input, {
    validation: tErrors('VALIDATION_FAILED'),
    required: t('messageRequired'),
    tooLong: t('messageTooLong', { max: USER_ACTION_MESSAGE_MAX }),
    unavailable: t('unavailable'),
    errorText: (code) => tErrors(code),
  });
}

interface RealUserTexts {
  validation: string;
  required: string;
  tooLong: string;
  unavailable: string;
  errorText: (code: ErrorCode) => string;
}

async function moderateRealUser(
  userId: string,
  input: UserModerationInput,
  texts: RealUserTexts,
): Promise<ActionResult<UserModerationResult>> {
  const message = 'message' in input ? input.message.trim() : '';
  if (input.kind !== 'unsuspend') {
    if (message === '') {
      return fail('VALIDATION_FAILED', texts.validation, { message: texts.required });
    }
    if (message.length > USER_ACTION_MESSAGE_MAX) {
      return fail('VALIDATION_FAILED', texts.validation, { message: texts.tooLong });
    }
  }
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc('moderate_user', {
    p_user_id: userId,
    p_action: ACTIONS[input.kind],
    p_note: message || undefined,
    p_suspend_days:
      input.kind === 'suspend' && input.duration !== 'indefinite'
        ? Number(input.duration)
        : undefined,
  });
  if (error) {
    const code = errorCodeOf(error.message);
    return fail(code, code === 'INVALID_TRANSITION' ? texts.unavailable : texts.errorText(code));
  }
  const user = await getAdminUser(userId);
  const entry = user?.history[0];
  if (!user || !entry) return fail('INTERNAL', texts.errorText('INTERNAL'));
  return ok({
    status: user.status,
    warningCount: user.warningCount,
    isVerified: user.verification.state === 'verified',
    suspendedUntil: user.suspendedUntil,
    entry,
  });
}

// 연락처 열람 (API 3-9 revealUserContact). 사유 필수, MFA 를 마친 관리자만, 열람 기록이 남고 관리자 한 명당 시간당 20회까지.
// 실제 회원은 reveal_user_contact RPC (사유 기록 + 시간당 20회)로 읽고. MFA 확인은 MFA 등록 화면과 함께 건다.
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
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc('reveal_user_contact', {
    p_user_id: userId,
    p_reason: text,
  });
  if (error) {
    const code = errorCodeOf(error.message);
    return fail(code, tErrors(code));
  }
  const row = data?.[0];
  return row ? ok({ email: row.email, phone: row.phone }) : fail('NOT_FOUND', tErrors('NOT_FOUND'));
}
