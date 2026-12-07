import { cookies } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';

import { SIGNUP_CONSENT_COOKIE } from '@/features/sign-up';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';

// 메일 링크(가입 인증·비밀번호 재설정)와 카카오 로그인이 돌아오는 곳. 주소의 code 를 세션으로 바꾸고 next 로 보낸다.
// next 는 같은 사이트 안의 경로만 받는다 (열린 리다이렉트 방지).
function safeNext(next: string | null) {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return '/';
  return next;
}

// 카카오로 가입할 때 받아 둔 동의를 계정 메타데이터로 옮기고 쿠키를 지운다 (온보딩 완료 때 consent_records 로 저장된다).
async function moveSignupConsents(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
) {
  const jar = await cookies();
  const raw = jar.get(SIGNUP_CONSENT_COOKIE)?.value;
  if (!raw) return;
  try {
    const parsed = JSON.parse(raw) as { consents: Record<string, boolean>; version: string };
    await supabase.auth.updateUser({
      data: { consents: parsed.consents, consent_version: parsed.version },
    });
  } finally {
    jar.delete(SIGNUP_CONSENT_COOKIE);
  }
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get('code');
  const next = safeNext(searchParams.get('next'));

  if (code) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      await moveSignupConsents(supabase);
      return NextResponse.redirect(new URL(next, origin));
    }
  }
  // 링크가 만료됐거나 이미 쓴 링크
  return NextResponse.redirect(new URL('/login?error=link', origin));
}
