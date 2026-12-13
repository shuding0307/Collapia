import 'server-only';

import { createSupabaseAdminClient } from '@/shared/api/supabase/admin';

// Storage API 는 한 번에 많이 지우면 실패할 수 있어서 나눠서 지운다
const REMOVE_BATCH = 100;

export interface CleanupSummary {
  warmupPhotos: number;
  evidence: number;
  orphanFiles: number;
  failed: number;
}

async function removeFiles(bucket: string, paths: string[]) {
  const storage = createSupabaseAdminClient().storage.from(bucket);
  for (let i = 0; i < paths.length; i += REMOVE_BATCH) {
    const { error } = await storage.remove(paths.slice(i, i + REMOVE_BATCH));
    if (error) return false;
  }
  return true;
}

// 보관 기간이 지난 파일을 지운다 (policy/content-and-retention.md 보관 기간, API 4-1 cleanup-files).
//  · 웜업 인증 사진: 협업 종료 90일 뒤  · 인증 증빙: 결정 90일 뒤  · 24시간 넘게 어디에도 연결 안 된 업로드
// 대상은 DB 함수(due_file_cleanups, orphan_storage_objects)가 정하고, 파일을 지운 뒤에만 DB 의 경로 목록을 비운다
// (지우다 실패하면 목록이 남아서 다음에 다시 시도한다). service role 로만 돈다.
export async function cleanupFiles(): Promise<CleanupSummary> {
  const supabase = createSupabaseAdminClient();
  const summary: CleanupSummary = { warmupPhotos: 0, evidence: 0, orphanFiles: 0, failed: 0 };

  const { data: due } = await supabase.rpc('due_file_cleanups');
  for (const item of due ?? []) {
    const ok = item.paths.length === 0 || (await removeFiles(item.bucket, item.paths));
    if (!ok) {
      summary.failed += 1;
      continue;
    }
    const { error } = await supabase.rpc('finish_file_cleanup', {
      p_kind: item.kind,
      p_id: item.ref_id,
    });
    if (error) {
      summary.failed += 1;
      continue;
    }
    if (item.kind === 'warmup') summary.warmupPhotos += item.paths.length;
    else summary.evidence += item.paths.length;
  }

  const { data: orphans } = await supabase.rpc('orphan_storage_objects');
  const byBucket = new Map<string, string[]>();
  for (const orphan of orphans ?? []) {
    byBucket.set(orphan.bucket_id, [...(byBucket.get(orphan.bucket_id) ?? []), orphan.name]);
  }
  for (const [bucket, paths] of byBucket) {
    if (await removeFiles(bucket, paths)) summary.orphanFiles += paths.length;
    else summary.failed += 1;
  }
  return summary;
}
