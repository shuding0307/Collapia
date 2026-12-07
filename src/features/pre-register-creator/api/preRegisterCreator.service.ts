import type { SupabaseClient } from '@supabase/supabase-js';

import type { Database } from '@/shared/types/database';

import type { CreatorPreRegisterValues } from '../model/schema';

export type PreRegisterOutcome = 'registered' | 'duplicate' | 'failed';

interface Meta {
  locale: string;
  consentVersion: string;
}

// 크리에이터 사전 신청 한 건을 넣는다. 넣기 권한만 있어서 돌려받지 않는다(.select() 없음).
// 같은 이메일(unique 위반 23505)은 'duplicate'. 동의 시각은 DB 트리거가 채운다.
export async function insertCreatorPreRegistration(
  client: SupabaseClient<Database>,
  values: CreatorPreRegisterValues,
  { locale, consentVersion }: Meta,
): Promise<PreRegisterOutcome> {
  const { error } = await client.from('creator_pre_registrations').insert({
    name: values.name,
    email: values.email,
    platforms: values.platforms,
    ugc_experience: values.ugcExperience,
    face_on_camera: values.faceOnCamera,
    marketing_opt_in: values.marketingOptIn,
    consent_version: consentVersion,
    locale,
  });
  if (!error) return 'registered';
  if (error.code === '23505') return 'duplicate';
  console.error('creator pre-registration insert failed', error.code);
  return 'failed';
}
