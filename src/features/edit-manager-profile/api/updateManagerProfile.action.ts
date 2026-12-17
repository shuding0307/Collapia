'use server';

import { getTranslations } from 'next-intl/server';

import { getViewer } from '@/entities/viewer';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { getAvatarUrl, isOwnAvatarPath } from '@/shared/api/uploads/avatar';
import { removeAvatarFile } from '@/shared/api/uploads/avatar.server';
import { normalizeLanguages } from '@/shared/config/languages';
import { ERROR_CODES, fail, isUuid, ok, type ActionResult, type ErrorCode } from '@/shared/lib';

import { validateManagerProfile, type ManagerProfileInput } from '../model/validate';

// 매니저 프로필 편집 저장 (spec/profiles.md 04). 실제 매니저는 save_manager_profile RPC 로 한 번에 저장한다 (RLS: 본인 행만).
// 미리보기 역할(가짜 id)은 검증까지만 하는 목업이다.
async function guard() {
  const [tErrors, viewer] = await Promise.all([getTranslations('errors'), getViewer()]);
  if (!viewer) return { failure: fail('UNAUTHENTICATED' as const, tErrors('UNAUTHENTICATED')) };
  if (viewer.role !== 'manager')
    return { failure: fail('FORBIDDEN' as const, tErrors('FORBIDDEN')) };
  return { tErrors, viewer, isReal: isUuid(viewer.id) };
}

export async function saveManagerProfile(raw: ManagerProfileInput): Promise<ActionResult<null>> {
  const checked = await guard();
  if (checked.failure) return checked.failure;

  const input: ManagerProfileInput = {
    displayName: String(raw.displayName ?? ''),
    agencyName: String(raw.agencyName ?? ''),
    type: raw.type,
    countries: Array.isArray(raw.countries) ? raw.countries.map(String) : [],
    languages: normalizeLanguages(raw.languages),
    specialties: Array.isArray(raw.specialties) ? raw.specialties.map(String) : [],
  };
  const issues = validateManagerProfile(input);
  if (Object.keys(issues).length > 0) {
    const t = await getTranslations('editProfile.errors');
    const fieldErrors = Object.fromEntries(
      Object.entries(issues).map(([field, issue]) => [
        field,
        t(issue.code as 'required', issue.params),
      ]),
    );
    return fail('VALIDATION_FAILED', checked.tErrors('VALIDATION_FAILED'), fieldErrors);
  }
  if (!checked.isReal) return ok(null);

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc('save_manager_profile', {
    p_manager: {
      agency_name: input.agencyName.trim(),
      manager_type: input.type,
      countries: [...new Set(input.countries)],
      specialties: [...new Set(input.specialties)],
    },
    p_profile: { display_name: input.displayName.trim(), languages: input.languages },
  });
  if (error) {
    const code: ErrorCode = (ERROR_CODES as readonly string[]).includes(error.message)
      ? (error.message as ErrorCode)
      : 'INTERNAL';
    return fail(code, checked.tErrors(code));
  }
  return ok(null);
}

// 프로필 사진 바꾸기·지우기. 파일은 업로드 파이프라인(/api/uploads/*)이 이미 검증해 두었고, 여기서는 내 경로인지 확인하고 연결만 한다.
export async function saveManagerAvatar(
  path: string | null,
): Promise<ActionResult<{ avatarUrl: string | null }>> {
  const checked = await guard();
  if (checked.failure) return checked.failure;
  if (!checked.isReal) return ok({ avatarUrl: null });

  const userId = checked.viewer.id;
  if (path !== null && !isOwnAvatarPath(path, userId)) {
    return fail('VALIDATION_FAILED', checked.tErrors('VALIDATION_FAILED'));
  }
  const supabase = await createSupabaseServerClient();
  const { data: current } = await supabase
    .from('profiles')
    .select('avatar_path')
    .eq('id', userId)
    .maybeSingle();
  const { error } = await supabase.from('profiles').update({ avatar_path: path }).eq('id', userId);
  if (error) return fail('INTERNAL', checked.tErrors('INTERNAL'));
  if (current?.avatar_path && current.avatar_path !== path) {
    await removeAvatarFile(userId, current.avatar_path);
  }
  return ok({ avatarUrl: getAvatarUrl(path) });
}
