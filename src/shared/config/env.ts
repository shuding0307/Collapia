import { z } from 'zod';

// 브라우저에 노출돼도 되는 값만 (NEXT_PUBLIC_). Next 가 빌드 때 문자열로 바꿔 넣으므로 하나씩 직접 참조한다.
export const publicEnv = z
  .object({
    NEXT_PUBLIC_SUPABASE_URL: z.url(),
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
    // 웹 푸시 공개 키 (VAPID). 없으면 푸시를 켜는 화면이 "준비 중"으로 나온다
    NEXT_PUBLIC_VAPID_PUBLIC_KEY: z.string().min(1).optional(),
  })
  .parse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    NEXT_PUBLIC_VAPID_PUBLIC_KEY: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim() || undefined,
  });
