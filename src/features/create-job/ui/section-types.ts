import type { JobDraft } from '../model/draft';

export interface SectionProps {
  draft: JobDraft;
  /** 칸별 오류 문구 (저장·게시를 눌렀을 때 서버가 돌려준다) */
  errors: Record<string, string>;
  onChange: (patch: Partial<JobDraft>) => void;
}
