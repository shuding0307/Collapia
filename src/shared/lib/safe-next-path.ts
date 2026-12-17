// 로그인·인증 뒤 돌아갈 곳: 같은 사이트 안의 경로만 받는다 (열린 리다이렉트 방지).
export function safeNextPath(next: string | undefined) {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return '/';
  return next;
}
