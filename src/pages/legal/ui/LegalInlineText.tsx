import { Link } from '@/shared/i18n';

import { parseInline } from '../lib/parseInline';

interface Props {
  text: string;
}

const LINK_CLASS = 'cursor-pointer text-neutral-900 underline underline-offset-2';

// 본문 한 줄. 사이트 안 주소(/로 시작)는 언어를 유지하는 Link 로, 바깥 주소는 새 탭으로 연다.
export function LegalInlineText({ text }: Props) {
  return (
    <>
      {parseInline(text).map((segment, index) => {
        if (segment.kind === 'strong') {
          return (
            <strong key={index} className="font-semibold text-neutral-900">
              {segment.value}
            </strong>
          );
        }
        if (segment.kind === 'pending') {
          return (
            <span key={index} className="rounded bg-neutral-100 px-1 text-neutral-500">
              {segment.value}
            </span>
          );
        }
        if (segment.kind === 'link') {
          return segment.href.startsWith('/') ? (
            <Link key={index} href={segment.href} className={LINK_CLASS}>
              {segment.value}
            </Link>
          ) : (
            <a
              key={index}
              href={segment.href}
              target="_blank"
              rel="noreferrer"
              className={LINK_CLASS}
            >
              {segment.value}
            </a>
          );
        }
        return segment.value;
      })}
    </>
  );
}
