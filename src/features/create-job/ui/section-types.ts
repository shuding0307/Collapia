import type { JobContentLang, JobDraft } from '../model/draft';

export interface SectionProps {
  draft: JobDraft;
  /** 칸별 오류 문구 (저장·게시를 눌렀을 때 서버가 돌려준다) */
  errors: Record<string, string>;
  onChange: (patch: Partial<JobDraft>) => void;
}

// 제목·브리프 칸이 있는 섹션: 공고 글 언어 탭(English | 한국어)을 함께 받는다
export interface ContentLangProps {
  contentLang: JobContentLang;
  onContentLangChange: (lang: JobContentLang) => void;
}
