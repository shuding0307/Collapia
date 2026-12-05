import 'server-only';

import { z } from 'zod';

// 서버 전용 비밀값. 클라이언트 번들에 들어가면 빌드가 실패한다 (server-only).
export const serverEnv = z
  .object({
    SUPABASE_SECRET_KEY: z.string().min(1),
  })
  .parse({
    SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY,
  });
