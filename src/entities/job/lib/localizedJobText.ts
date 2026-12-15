// 공고 글(제목·브리프)의 언어 버전 고르기 (2026-12-15, policy/language-and-translation 공고 언어 버전).
// 공고는 영어(title_en·brief_en) · 한국어(title_ko·brief_ko) 중 하나 이상으로 쓰고, 운영팀이 빈 언어를 번역해 채울 수 있다.
// 화면 언어의 버전을 보여주고, 없으면 다른 언어 버전. 둘 다 없으면 대표 글(title·brief, 트리거가 채움).

export interface JobTextVersions {
  title: string | null;
  brief?: string | null;
  title_en?: string | null;
  brief_en?: string | null;
  title_ko?: string | null;
  brief_ko?: string | null;
}

export interface LocalizedJobText {
  title: string;
  brief: string;
  /** 보여주는 글의 언어 */
  lang: 'ko' | 'en';
}

export function pickJobText(row: JobTextVersions, locale: string): LocalizedJobText {
  const en = row.title_en?.trim()
    ? { title: row.title_en, brief: row.brief_en ?? '', lang: 'en' as const }
    : null;
  const ko = row.title_ko?.trim()
    ? { title: row.title_ko, brief: row.brief_ko ?? '', lang: 'ko' as const }
    : null;
  const picked = locale === 'ko' ? (ko ?? en) : (en ?? ko);
  if (picked) return picked;
  return { title: row.title ?? '', brief: row.brief ?? '', lang: locale === 'ko' ? 'ko' : 'en' };
}
