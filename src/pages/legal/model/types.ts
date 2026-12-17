// 약관 · 개인정보 처리방침 본문 구조. 글자 안의 **굵게**, `미정 값`, [링크](주소) 는 lib/parseInline 이 나눈다.
export interface LegalListItem {
  text: string;
  children?: string[];
}

export type LegalBlock =
  | { type: 'p'; text: string }
  | { type: 'ol'; start: number; items: LegalListItem[] }
  | { type: 'ul'; items: LegalListItem[] }
  | { type: 'table'; head: string[]; rows: string[][] };

export interface LegalSection {
  /** 주소 뒤 #앵커 (예: article-14, overseas). 다른 화면이 링크하므로 바꾸지 않는다 */
  id: string;
  title: string;
  blocks: LegalBlock[];
  children?: LegalSection[];
}

export interface LegalDocument {
  version: string;
  /** draft 이면 "시행 전 초안" 안내를 보이고 검색엔진에 노출하지 않는다 */
  status: 'draft' | 'effective';
  intro: LegalBlock[];
  sections: LegalSection[];
}
