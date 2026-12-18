export type PlatformKey = 'tiktok' | 'instagram' | 'youtube';

const HOSTS: Record<PlatformKey, RegExp> = {
  tiktok: /(^|\.)tiktok\.com$/,
  instagram: /(^|\.)instagram\.com$/,
  youtube: /(^|\.)(youtube\.com|youtu\.be)$/,
};

// 링크의 주소로 플랫폼을 알아낸다 (플랫폼을 따로 저장하지 않은 목업 · 예전 데이터용). 모르면 null
export function platformOfLink(link: string): PlatformKey | null {
  try {
    const host = new URL(link).hostname.toLowerCase();
    return (Object.keys(HOSTS) as PlatformKey[]).find((key) => HOSTS[key].test(host)) ?? null;
  } catch {
    return null;
  }
}
