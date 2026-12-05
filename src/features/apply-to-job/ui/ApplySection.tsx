import { Card } from '@/shared/ui';

interface Props {
  id: string;
  number: number;
  title: React.ReactNode;
  /** 제목 옆 보조 문구 (예: "최대 3개", "필수") */
  aside?: React.ReactNode;
  children: React.ReactNode;
}

export function ApplySection({ id, number, title, aside, children }: Props) {
  return (
    <Card as="section" aria-labelledby={id} className="flex flex-col gap-4 p-5 md:p-6">
      <h2
        id={id}
        className="flex flex-wrap items-center gap-x-2 gap-y-1 text-base font-semibold text-neutral-900"
      >
        <span>
          {number}. {title}
        </span>
        {aside}
      </h2>
      {children}
    </Card>
  );
}
