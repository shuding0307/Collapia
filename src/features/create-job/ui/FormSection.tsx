import { Card } from '@/shared/ui';

interface Props {
  id: string;
  number: number;
  title: React.ReactNode;
  /** 제목 옆 보조 문구 (예: "선택 · 최대 10개") */
  aside?: React.ReactNode;
  /** 제목 바로 옆 안내 아이콘 (InfoDisclosure) */
  info?: React.ReactNode;
  /** 제목 줄 오른쪽 (예: "템플릿 불러오기") */
  action?: React.ReactNode;
  children: React.ReactNode;
}

export function FormSection({ id, number, title, aside, info, action, children }: Props) {
  return (
    <Card as="section" aria-labelledby={id} className="flex flex-col gap-5 p-5 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2
            id={id}
            className="flex flex-wrap items-baseline gap-x-2 text-lg font-semibold text-neutral-900"
          >
            <span>
              {number}. {title}
            </span>
            {aside && <span className="text-sm font-normal text-neutral-500">{aside}</span>}
          </h2>
          {info}
        </div>
        {action}
      </div>
      {children}
    </Card>
  );
}
