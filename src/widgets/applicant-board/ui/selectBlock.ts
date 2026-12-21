// 선정을 막는 이유: 공고가 마감됐거나(closed) 선정 인원이 찼다(full). 마감이 먼저다.
export type SelectBlock = 'closed' | 'full' | null;
