import 'server-only';

import { z } from 'zod';

// 서버 전용 비밀값. 클라이언트 번들에 들어가면 빌드가 실패한다 (server-only).
export const serverEnv = z
  .object({
    SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  })
  .parse({
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  });
