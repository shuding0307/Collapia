import type { LegalSection } from '../model/types';

interface Props {
  label: string;
  sections: LegalSection[];
}

// 목차: 장(절) 이름만. 누르면 그 위치로 이동한다.
export function LegalToc({ label, sections }: Props) {
  return (
    <nav aria-label={label} className="rounded-card border border-neutral-200 bg-neutral-0 p-4">
      <p className="mb-2 text-sm font-medium text-neutral-900">{label}</p>
      <ol className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
        {sections.map((section) => (
          <li key={section.id}>
            <a
              href={`#${section.id}`}
              className="cursor-pointer text-neutral-600 transition-colors hover:text-neutral-900"
            >
              {section.title}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
