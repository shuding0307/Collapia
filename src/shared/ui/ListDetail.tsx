'use client';

import { cn } from '../lib';

import { SidePanel } from './SidePanel';

interface Props {
  list: React.ReactNode;
  /** 지금 보고 있는 항목의 상세. 없으면 null */
  detail: React.ReactNode | null;
  /** PC(lg 이상)면 목록 옆에 상세를 항상 보여주고, 아니면 전체 화면 패널로 연다 */
  isDesktop: boolean;
  onClose: () => void;
  asideLabel: string;
  panelTitle: string;
  closeLabel: string;
  /** 목록이 좁고 상세가 넓은 배치 (신고 처리처럼 상세에 읽을 내용이 많을 때) */
  isDetailWide?: boolean;
}

// 목록 + 상세 두 칸 배치 (관리자 목록 화면 공통).
export function ListDetail({
  list,
  detail,
  isDesktop,
  onClose,
  asideLabel,
  panelTitle,
  closeLabel,
  isDetailWide = false,
}: Props) {
  return (
    <>
      <div
        className={cn(
          'grid gap-6 lg:items-start',
          isDetailWide
            ? 'lg:grid-cols-[minmax(0,1fr)_minmax(0,2.2fr)]'
            : 'lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]',
        )}
      >
        {list}
        {isDesktop && detail && (
          <aside
            aria-label={asideLabel}
            className="rounded-card border border-neutral-200 bg-neutral-0 p-6"
          >
            {detail}
          </aside>
        )}
      </div>
      {!isDesktop && (
        <SidePanel
          isOpen={detail !== null}
          onClose={onClose}
          title={panelTitle}
          closeLabel={closeLabel}
        >
          {detail}
        </SidePanel>
      )}
    </>
  );
}
