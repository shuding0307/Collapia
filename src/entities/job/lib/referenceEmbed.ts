import type { JobPlatform } from '../model/types';

export interface ReferenceEmbed {
  src: string;
  /** portrait: 세로 영상(쇼츠 · 릴스 · TikTok) / landscape: 가로 영상 */
  orientation: 'portrait' | 'landscape';
}

const YOUTUBE_ID = /^[\w-]{11}$/;
const INSTAGRAM_CODE = /^[\w-]+$/;

function parseHttps(url: string) {
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' ? parsed : null;
  } catch {
    return null;
  }
}

function isHost(hostname: string, domain: string) {
  const host = hostname.toLowerCase();
  return host === domain || host.endsWith(`.${domain}`);
}

function youtubeEmbed(url: URL): ReferenceEmbed | null {
  const parts = url.pathname.split('/').filter(Boolean);
  let id: string | undefined;
  let orientation: ReferenceEmbed['orientation'] = 'landscape';
  if (url.hostname.toLowerCase() === 'youtu.be') {
    id = parts[0];
  } else if (isHost(url.hostname, 'youtube.com')) {
    if (parts[0] === 'watch') id = url.searchParams.get('v') ?? undefined;
    else if (parts[0] === 'shorts' || parts[0] === 'embed' || parts[0] === 'live') id = parts[1];
    if (parts[0] === 'shorts') orientation = 'portrait';
  }
  if (!id || !YOUTUBE_ID.test(id)) return null;
  return { src: `https://www.youtube-nocookie.com/embed/${id}`, orientation };
}

// 영상 번호가 있는 풀 링크(/@user/video/123…)만 된다. vm.tiktok.com · vt.tiktok.com · /t/… 같은 단축 링크는 번호를 알 수 없어 null (새 탭 링크로 둔다).
function tiktokEmbed(url: URL): ReferenceEmbed | null {
  if (!isHost(url.hostname, 'tiktok.com')) return null;
  if (['vm', 'vt'].includes(url.hostname.toLowerCase().split('.')[0] ?? '')) return null;
  const id = /\/video\/(\d{8,25})(?:\/|$)/.exec(url.pathname)?.[1];
  return id ? { src: `https://www.tiktok.com/embed/v2/${id}`, orientation: 'portrait' } : null;
}

function instagramEmbed(url: URL): ReferenceEmbed | null {
  if (!isHost(url.hostname, 'instagram.com')) return null;
  const parts = url.pathname.split('/').filter(Boolean);
  // /p/{코드} · /reel/{코드} · /tv/{코드}, 앞에 /{계정}/ 이 붙은 모양도 있다
  const at = parts.findIndex((part) => ['p', 'reel', 'reels', 'tv'].includes(part));
  const kind = parts[at];
  const code = parts[at + 1];
  if (at < 0 || !code || !INSTAGRAM_CODE.test(code)) return null;
  const isReel = kind === 'reel' || kind === 'reels';
  return {
    src: `https://www.instagram.com/${isReel ? 'reel' : 'p'}/${code}/embed`,
    orientation: 'portrait',
  };
}

// 레퍼런스 링크를 그 플랫폼의 플레이어(iframe) 주소로 바꾼다. 못 바꾸면 null (새 탭 링크로만 보여준다).
// 주소는 next.config.ts 의 CSP frame-src 에 있는 곳(youtube-nocookie · tiktok · instagram)만 만든다.
export function getReferenceEmbed(platform: JobPlatform, url: string): ReferenceEmbed | null {
  const parsed = parseHttps(url);
  if (!parsed) return null;
  if (platform === 'youtube') return youtubeEmbed(parsed);
  if (platform === 'tiktok') return tiktokEmbed(parsed);
  return instagramEmbed(parsed);
}
