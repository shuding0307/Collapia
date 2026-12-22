import 'server-only';

import { createSupabaseServerClient } from '@/shared/api/supabase/server';

// 이름을 비교할 때는 공백·대소문자를 무시한다 (organizations.name_normalized 와 같은 규칙).
function normalize(name: string) {
  return name.replace(/\s+/g, '').toLowerCase();
}

// 이미 인증된 브랜드와 같은 이름으로는 새 브랜드를 만들 수 없다 (policy/brand-verification).
export async function isVerifiedOrgName(name: string): Promise<boolean> {
  const target = normalize(name);
  if (target === '') return false;
  const supabase = await createSupabaseServerClient();
  const { count } = await supabase
    .from('organizations')
    .select('id', { count: 'exact', head: true })
    .eq('name_normalized', target)
    .eq('verification_status', 'verified');
  return (count ?? 0) > 0;
}
