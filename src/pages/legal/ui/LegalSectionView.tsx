import type { LegalSection } from '../model/types';
import { LegalBlockView } from './LegalBlockView';

interface Props {
  section: LegalSection;
}

// 장(절)과 그 아래 조(항). 앵커로 바로 들어와도 머리글에 가리지 않게 scroll-mt 를 둔다.
export function LegalSectionView({ section }: Props) {
  return (
    <section
      id={section.id}
      aria-labelledby={`${section.id}-title`}
      className="flex scroll-mt-24 flex-col gap-5"
    >
      <h2
        id={`${section.id}-title`}
        className="border-b border-neutral-200 pb-2 text-lg font-semibold text-neutral-900"
      >
        {section.title}
      </h2>
      {section.blocks.map((block, index) => (
        <LegalBlockView key={index} block={block} />
      ))}
      {section.children?.map((child) => (
        <section
          key={child.id}
          id={child.id}
          aria-labelledby={`${child.id}-title`}
          className="flex scroll-mt-24 flex-col gap-3"
        >
          <h3 id={`${child.id}-title`} className="text-base font-semibold text-neutral-900">
            {child.title}
          </h3>
          {child.blocks.map((block, index) => (
            <LegalBlockView key={index} block={block} />
          ))}
        </section>
      ))}
    </section>
  );
}
