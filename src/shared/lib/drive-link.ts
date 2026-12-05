const FILE_PATH = /^\/file\/d\/([\w-]+)/;

function parse(url: string) {
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' && parsed.hostname === 'drive.google.com' ? parsed : null;
  } catch {
    return null;
  }
}

// MVP 는 영상을 구글 드라이브 링크로만 받는다 (ADR-0011). https 와 drive.google.com 만 허용.
export function isDriveLink(url: string) {
  return parse(url) !== null;
}

// 미리보기 플레이어에 쓸 파일 ID. 파일 링크가 아니면 null.
export function getDriveFileId(url: string) {
  const parsed = parse(url);
  if (!parsed) return null;
  const fromPath = FILE_PATH.exec(parsed.pathname)?.[1];
  return fromPath ?? parsed.searchParams.get('id');
}
