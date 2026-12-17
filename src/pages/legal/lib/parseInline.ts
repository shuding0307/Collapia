export type InlineSegment =
  | { kind: 'text'; value: string }
  | { kind: 'strong'; value: string }
  | { kind: 'pending'; value: string }
  | { kind: 'link'; value: string; href: string };

const TOKEN = /\*\*(.+?)\*\*|`(.+?)`|\[(.+?)\]\((.+?)\)/g;

// 본문 글자를 굵게 · 미정 값 · 링크 조각으로 나눈다. 그 밖의 글자는 그대로 둔다.
export function parseInline(text: string): InlineSegment[] {
  const segments: InlineSegment[] = [];
  let last = 0;
  for (const match of text.matchAll(TOKEN)) {
    const index = match.index ?? 0;
    if (index > last) segments.push({ kind: 'text', value: text.slice(last, index) });
    if (match[1]) segments.push({ kind: 'strong', value: match[1] });
    else if (match[2]) segments.push({ kind: 'pending', value: match[2] });
    else segments.push({ kind: 'link', value: match[3] ?? '', href: match[4] ?? '' });
    last = index + match[0].length;
  }
  if (last < text.length) segments.push({ kind: 'text', value: text.slice(last) });
  return segments;
}
