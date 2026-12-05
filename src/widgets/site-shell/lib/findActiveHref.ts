// 가장 길게 겹치는 메뉴 하나만 활성으로 본다 (/studio/jobs/new 에서 /studio/jobs 가 같이 켜지지 않게).
export function findActiveHref(pathname: string, hrefs: string[]) {
  return hrefs
    .filter((href) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.length - a.length)[0];
}
