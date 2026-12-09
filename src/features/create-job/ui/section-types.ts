import type { JobDraft } from '../model/draft';

/** 게시 중 공고를 고칠 때 잠기는 칸 */
export interface FormLocks {
  /** 지원자가 생겨 바꿀 수 없는 질문 id. 새 질문은 선택 질문으로만 더한다 */
  lockedQuestionIds: string[];
}

export interface SectionProps {
  draft: JobDraft;
  /** 칸별 오류 문구 (저장·게시를 눌렀을 때 서버가 돌려준다) */
  errors: Record<string, string>;
  onChange: (patch: Partial<JobDraft>) => void;
  /** 게시 중 공고 수정이면 있다. 브랜드·공고 유형·통화는 바꿀 수 없다 */
  locks?: FormLocks;
}
