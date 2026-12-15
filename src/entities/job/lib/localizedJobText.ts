// 공고 글(제목·브리프)의 언어 버전 고르기 (2026-12-15, policy/language-and-translation 공고 언어 버전).
// 영어 버전(title·brief)이 기본이고 필수, 한국어 버전(title_ko·brief_ko)은 선택이다 (회사가 쓰거나 운영팀이 번역).
// 한국어 화면: 한국어 버전이 있으면 그것, 없으면 영어 버전. 영어 화면: 영어 버전 (예전 공고처럼 비어 있으면 한국어 버전).

export interface JobTextVersions {
  title: string | null;
  brief?: string | null;
  title_ko?: string | null;
  brief_ko?: string | null;
}

export interface LocalizedJobText {
  title: string;
  brief: string;
  /** 보여주는 글이 한국어 버전이면 true */
  isKoVersion: boolean;
}

export function pickJobText(row: JobTextVersions, locale: string): LocalizedJobText {
  const hasKo = Boolean(row.title_ko?.trim());
  const hasBase = Boolean(row.title?.trim());
  const useKo = hasKo && (locale === 'ko' || !hasBase);
  return useKo
    ? { title: row.title_ko ?? '', brief: row.brief_ko ?? row.brief ?? '', isKoVersion: true }
    : { title: row.title ?? '', brief: row.brief ?? '', isKoVersion: false };
}
