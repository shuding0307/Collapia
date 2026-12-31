import 'server-only';

import { z } from 'zod';

// 서버 전용 비밀값. 클라이언트 번들에 들어가면 빌드가 실패한다 (server-only).
export const serverEnv = z
  .object({
    SUPABASE_SECRET_KEY: z.string().min(1),
    // 메일 발송 (Resend). 없으면 메일을 보내지 않고 건너뛴다 (로컬·프리뷰)
    RESEND_API_KEY: z.string().min(1).optional(),
    // 보내는 사람. 예: "COLLAPIA <noreply@mail.example.com>" (Resend 에서 인증한 도메인이어야 한다)
    RESEND_FROM: z.string().min(1).optional(),
    // 예약 호출(/api/cron/...)을 확인하는 비밀값. 없으면 그 주소는 항상 거절한다
    CRON_SECRET: z.string().min(1).optional(),
    // 시험용: Resend 대신 이 주소로 보낸다 (가짜 서버로 발송을 확인할 때). 운영에서는 비운다
    RESEND_API_URL: z.url().optional(),
    // 웹 푸시 (VAPID 개인 키 · 연락처). 공개 키(NEXT_PUBLIC_VAPID_PUBLIC_KEY)와 한 쌍이다. 없으면 푸시를 보내지 않고 건너뛴다
    VAPID_PRIVATE_KEY: z.string().min(1).optional(),
    VAPID_SUBJECT: z.string().min(1).optional(),
  })
  .parse({
    SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY,
    RESEND_API_KEY: process.env.RESEND_API_KEY?.trim() || undefined,
    RESEND_FROM: process.env.RESEND_FROM?.trim() || undefined,
    CRON_SECRET: process.env.CRON_SECRET?.trim() || undefined,
    RESEND_API_URL: process.env.RESEND_API_URL?.trim() || undefined,
    VAPID_PRIVATE_KEY: process.env.VAPID_PRIVATE_KEY?.trim() || undefined,
    VAPID_SUBJECT: process.env.VAPID_SUBJECT?.trim() || undefined,
  });
