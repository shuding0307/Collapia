// 로그인이 필요한 화면에서 로그인으로 보낼 때 쓰는 주소. 로그인을 마치면 `next`(보던 화면)로 돌아온다.
// 같은 사이트 안의 경로만 받아들이는 검사는 로그인 쪽(safeNextPath)이 다시 한다.
export function loginHref(next: string) {
  return next === '/' ? '/login' : `/login?next=${encodeURIComponent(next)}`;
}
