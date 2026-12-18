interface Props {
  title: React.ReactNode;
  children: React.ReactNode;
}

// 상세 패널 안의 구역: 제목 + 내용, 앞 구역과는 윗선으로 나눈다.
export function PanelSection({ title, children }: Props) {
  return (
    <section className="flex flex-col gap-3 border-t border-neutral-200 pt-5 first:border-t-0 first:pt-0">
      <h3 className="text-sm font-semibold text-neutral-900">{title}</h3>
      {children}
    </section>
  );
}
