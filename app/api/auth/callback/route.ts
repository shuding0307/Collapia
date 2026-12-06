import { NextResponse, type NextRequest } from 'next/server';

import { createSupabaseServerClient } from '@/shared/api/supabase/server';

// 메일 링크(가입 인증·비밀번호 재설정)와 카카오 로그인이 돌아오는 곳. 주소의 code 를 세션으로 바꾸고 next 로 보낸다.
// next 는 같은 사이트 안의 경로만 받는다 (열린 리다이렉트 방지).
function safeNext(next: string | null) {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return '/';
  return next;
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get('code');
  const next = safeNext(searchParams.get('next'));

  if (code) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, origin));
  }
  // 링크가 만료됐거나 이미 쓴 링크
  return NextResponse.redirect(new URL('/login?error=link', origin));
}
