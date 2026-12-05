import { Link } from '../i18n';
import { cn } from '../lib';

interface Props {
  currentPage: number;
  totalPages: number;
  /** 페이지 번호로 주소를 만든다. 필터 등 다른 쿼리는 호출하는 쪽에서 유지한다. */
  getHref: (page: number) => string;
  label: string;
  previousLabel: string;
  nextLabel: string;
}

const ITEM_CLASS =
  'inline-flex h-9 min-w-9 items-center justify-center rounded-control px-2 text-sm tabular-nums transition-colors';

// 페이지 번호 방식 목록 (API 1-4). 현재 페이지 앞뒤 2개까지 보여준다.
export function Pagination({
  currentPage,
  totalPages,
  getHref,
  label,
  previousLabel,
  nextLabel,
}: Props) {
  if (totalPages <= 1) return null;
  const start = Math.max(1, currentPage - 2);
  const end = Math.min(totalPages, currentPage + 2);
  const pages = Array.from({ length: end - start + 1 }, (_, i) => start + i);

  return (
    <nav aria-label={label} className="flex items-center justify-center gap-1">
      {currentPage > 1 && (
        <Link
          href={getHref(currentPage - 1)}
          className={cn(ITEM_CLASS, 'text-neutral-600 hover:bg-neutral-100')}
        >
          {previousLabel}
        </Link>
      )}
      {pages.map((page) => (
        <Link
          key={page}
          href={getHref(page)}
          aria-current={page === currentPage ? 'page' : undefined}
          className={cn(
            ITEM_CLASS,
            page === currentPage
              ? 'bg-neutral-900 font-medium text-neutral-0'
              : 'text-neutral-600 hover:bg-neutral-100',
          )}
        >
          {page}
        </Link>
      ))}
      {currentPage < totalPages && (
        <Link
          href={getHref(currentPage + 1)}
          className={cn(ITEM_CLASS, 'text-neutral-600 hover:bg-neutral-100')}
        >
          {nextLabel}
        </Link>
      )}
    </nav>
  );
}
