import 'server-only';

import { createSupabaseAdminClient } from '@/shared/api/supabase/admin';
import { sendEmail } from '@/shared/api/email/resend';

import { renderEmail, type EmailKind, type EmailLocale } from './emailTemplate';

const BATCH_SIZE = 20;

type ClaimedRow = {
  id: string;
  user_id: string;
  type: string;
  payload: unknown;
  link: string | null;
  attempts: number;
  email: string;
  locale: string;
  display_name: string | null;
};

type Payload = { org_id?: string; job_id?: string; conversation_id?: string };

// 메일 발송 대기열(notification_outbox)을 처리한다 (NOTIFICATIONS 3장). 보낼 차례인 줄을 가져와(동의·설정이 없으면 DB 가 건너뜀 처리)
// Resend 로 보내고 결과를 기록한다. 실패하면 DB 가 1분 → 5분 → 30분 뒤 다시 하게 하고 3번째 실패면 failed 로 둔다.
// 서버 액션 뒤(after)와 예약 호출(/api/cron/dispatch-notifications)에서 부른다. API 키가 없으면 보내지 않고 건너뜀으로 남긴다.
export async function dispatchPendingEmails({ origin }: { origin: string }) {
  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase.rpc('claim_email_outbox', { p_limit: BATCH_SIZE });
  if (error) {
    console.error('[email] claim failed', error.message);
    return { sent: 0, failed: 0, skipped: 0 };
  }
  const rows = (data ?? []) as ClaimedRow[];
  const summary = { sent: 0, failed: 0, skipped: 0 };

  for (const row of rows) {
    const rendered = await buildEmail(row, origin);
    if (!rendered) {
      await supabase.rpc('finish_email_outbox', {
        p_id: row.id,
        p_result: 'skipped',
        p_error: 'no_template',
      });
      summary.skipped += 1;
      continue;
    }
    const result = await sendEmail({
      to: row.email,
      ...rendered,
      idempotencyKey: `outbox-${row.id}`,
      headers: { 'List-Unsubscribe': `<${origin}/me/settings/notifications>` },
    });
    if (result.ok) {
      await supabase.rpc('finish_email_outbox', {
        p_id: row.id,
        p_result: 'sent',
        p_provider_id: result.id,
      });
      summary.sent += 1;
    } else if (result.reason === 'NOT_CONFIGURED') {
      await supabase.rpc('finish_email_outbox', {
        p_id: row.id,
        p_result: 'skipped',
        p_error: 'not_configured',
      });
      summary.skipped += 1;
    } else {
      await supabase.rpc('finish_email_outbox', {
        p_id: row.id,
        p_result: result.retryable ? 'retry' : 'skipped',
        p_error: result.message.slice(0, 300),
      });
      summary.failed += 1;
    }
  }
  return summary;
}

// 줄의 종류에 맞는 메일을 만든다. 브랜드·공고 이름은 payload 의 id 로 찾는다.
async function buildEmail(row: ClaimedRow, origin: string) {
  const supabase = createSupabaseAdminClient();
  const payload = (row.payload ?? {}) as Payload;
  const locale: EmailLocale = row.locale === 'en' ? 'en' : 'ko';

  let email: EmailKind;
  let link: string;
  if (row.type === 'chat_request.received') {
    const { data: org } = payload.org_id
      ? await supabase.from('organizations').select('name').eq('id', payload.org_id).maybeSingle()
      : { data: null };
    email = { kind: 'chatRequest', brand: org?.name ?? '' };
    link = row.link ?? '/messages';
  } else if (row.type === 'application.feedback_received') {
    const { data: job } = payload.job_id
      ? await supabase
          .from('jobs')
          .select('title, organizations(name)')
          .eq('id', payload.job_id)
          .maybeSingle()
      : { data: null };
    email = {
      kind: 'feedback',
      brand: job?.organizations?.name ?? '',
      job: job?.title ?? '',
    };
    link = row.link ?? '/me/applications';
  } else {
    return null;
  }
  return renderEmail({ locale, origin, link, email });
}

// 비밀번호가 바뀌었다는 보안 알림 메일 (account.security). 대기열을 거치지 않고 바로 보낸다 — 받는 사람은 방금 비밀번호를 바꾼 계정이고
// 보안 알림이라 동의·설정과 상관없이 보낸다. 실패해도 비밀번호 변경은 그대로다.
export async function sendPasswordChangedEmail({
  to,
  locale,
  origin,
}: {
  to: string;
  locale: string;
  origin: string;
}) {
  const rendered = renderEmail({
    locale: locale === 'en' ? 'en' : 'ko',
    origin,
    link: '/forgot-password',
    email: { kind: 'passwordChanged' },
  });
  const result = await sendEmail({ to, ...rendered });
  if (!result.ok && result.reason === 'FAILED') {
    console.error('[email] password changed notice failed', result.message);
  }
}
