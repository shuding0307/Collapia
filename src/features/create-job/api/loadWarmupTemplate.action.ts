'use server';

import type { WarmupStepDraft } from '@/entities/job';
import { getWarmupTemplate } from '@/entities/job/server';
import { getViewer } from '@/entities/viewer';

// 공고 등록(07) "브랜드 기본 템플릿 불러오기": 그 브랜드가 저장한 기본 웜업 템플릿 (API 3-10 getWarmupTemplate).
// 저장한 적이 없거나 목업 브랜드면 null 을 돌려주고 화면이 기본 항목 4개를 쓴다. RLS 로 그 브랜드 멤버만 읽힌다.
export async function loadWarmupTemplate(orgId: string): Promise<WarmupStepDraft[] | null> {
  const viewer = await getViewer();
  if (!viewer || (viewer.role !== 'company' && viewer.role !== 'manager')) return null;
  if (typeof orgId !== 'string' || orgId === '') return null;
  return getWarmupTemplate(orgId);
}
