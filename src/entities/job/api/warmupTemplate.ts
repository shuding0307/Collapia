import 'server-only';

import { createSupabaseServerClient } from '@/shared/api/supabase/server';

import type { JobPlatform } from '../model/types';
import type { WarmupStepDraft } from '../model/warmup';

// warmup_templates.steps 의 한 항목 (job_warmup_steps 와 같은 칸 이름)
export interface WarmupTemplateStepJson {
  title: string;
  description: string | null;
  platform: JobPlatform | null;
  require_account_link: boolean;
  require_photo: boolean;
  require_note: boolean;
}

export function toTemplateJson(steps: WarmupStepDraft[]): WarmupTemplateStepJson[] {
  return steps.map((step) => ({
    title: step.title.trim(),
    description: step.description.trim() || null,
    platform: step.platform || null,
    require_account_link: step.requireAccountLink,
    require_photo: step.requirePhoto,
    require_note: step.requireNote,
  }));
}

// 브랜드 기본 웜업 템플릿 (ADR-0018). 저장한 적이 없으면 null (화면이 기본 항목 4개를 쓴다). RLS 로 그 브랜드 멤버만 읽힌다.
export async function readWarmupTemplate(orgId: string): Promise<WarmupStepDraft[] | null> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from('warmup_templates')
    .select('steps')
    .eq('org_id', orgId)
    .maybeSingle();
  if (!data || !Array.isArray(data.steps)) return null;
  return (data.steps as unknown as WarmupTemplateStepJson[]).map((step) => ({
    id: `new-${crypto.randomUUID()}`,
    title: step.title ?? '',
    description: step.description ?? '',
    platform: step.platform ?? '',
    requireAccountLink: !!step.require_account_link,
    requirePhoto: !!step.require_photo,
    requireNote: !!step.require_note,
  }));
}
