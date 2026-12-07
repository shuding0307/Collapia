import { PageContainer } from '@/shared/ui';
import { cn } from '@/shared/lib';

interface Props {
  id: string;
  /** surface: 흰 띠로 앞뒤 섹션과 구분 · accent: 페이지에서 한 곳만 강조하는 연한 포인트 색 띠 */
  tone?: 'page' | 'surface' | 'accent';
  className?: string;
  children: React.ReactNode;
}

// 랜딩의 섹션 틀. 섹션마다 제목 하나(`${id}-title`)와 한 가지 이야기만 담는다.
export function LandingSection({ id, tone = 'page', className, children }: Props) {
  return (
    <section
      aria-labelledby={`${id}-title`}
      className={cn(
        'py-16 break-keep md:py-24',
        tone === 'surface' && 'border-y border-neutral-200 bg-neutral-0',
        tone === 'accent' && 'border-b border-neutral-200 bg-accent-subtle',
        className,
      )}
    >
      <PageContainer>{children}</PageContainer>
    </section>
  );
}
