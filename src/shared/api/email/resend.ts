import 'server-only';

import { serverEnv } from '@/shared/config/server-env';

export interface OutgoingEmail {
  to: string;
  subject: string;
  html: string;
  text: string;
  /** 같은 메일을 두 번 보내지 않게 하는 키 (재시도 때 같은 값) */
  idempotencyKey?: string;
  headers?: Record<string, string>;
}

export type SendEmailResult =
  | { ok: true; id: string }
  | { ok: false; reason: 'NOT_CONFIGURED' }
  | { ok: false; reason: 'FAILED'; retryable: boolean; message: string };

// Resend 로 메일 한 통을 보낸다 (https://resend.com/docs/api-reference/emails/send-email).
// API 키나 보내는 사람이 없으면 보내지 않고 NOT_CONFIGURED 를 돌려준다. 429·5xx·네트워크 오류는 다시 시도해도 되는 오류(retryable).
export async function sendEmail(email: OutgoingEmail): Promise<SendEmailResult> {
  const { RESEND_API_KEY, RESEND_FROM, RESEND_API_URL } = serverEnv;
  if (!RESEND_API_KEY || !RESEND_FROM) return { ok: false, reason: 'NOT_CONFIGURED' };

  try {
    const response = await fetch(`${RESEND_API_URL ?? 'https://api.resend.com'}/emails`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
        ...(email.idempotencyKey ? { 'Idempotency-Key': email.idempotencyKey } : {}),
      },
      body: JSON.stringify({
        from: RESEND_FROM,
        to: [email.to],
        subject: email.subject,
        html: email.html,
        text: email.text,
        headers: email.headers,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    const body = (await response.json().catch(() => null)) as {
      id?: string;
      message?: string;
    } | null;
    if (response.ok && body?.id) return { ok: true, id: body.id };
    return {
      ok: false,
      reason: 'FAILED',
      retryable: response.status === 429 || response.status >= 500,
      message: `${response.status} ${body?.message ?? ''}`.trim(),
    };
  } catch (error) {
    return {
      ok: false,
      reason: 'FAILED',
      retryable: true,
      message: error instanceof Error ? error.message : 'network error',
    };
  }
}
