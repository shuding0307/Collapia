import { WARMUP_PROOF_MAX_BYTES, WARMUP_PROOF_MIME_TYPES } from '@/shared/api/uploads/warmupProof';

export const PHOTO_MAX = 3;
export const NOTE_MAX = 500;
// 형식·크기는 warmup-proofs 버킷 설정과 같은 값
export const PHOTO_TYPES = WARMUP_PROOF_MIME_TYPES;
export const PHOTO_MAX_BYTES = WARMUP_PROOF_MAX_BYTES;

// 계정 링크는 허용 SNS(TikTok·Instagram·YouTube)의 https 주소만 (policy/collaboration 제출과 확인)
const SOCIAL_HOSTS = ['tiktok.com', 'instagram.com', 'youtube.com', 'youtu.be'];

export function isSocialLink(value: string) {
  try {
    const url = new URL(value.trim());
    const host = url.hostname.replace(/^www\./, '').replace(/^m\./, '');
    return (
      url.protocol === 'https:' &&
      SOCIAL_HOSTS.some((item) => host === item || host.endsWith(`.${item}`))
    );
  } catch {
    return false;
  }
}
