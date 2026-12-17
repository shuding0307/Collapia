import type { LegalBlock, LegalListItem } from '../model/types';
import { LegalInlineText } from './LegalInlineText';

interface Props {
  block: LegalBlock;
}

// 문단 · 번호 목록 · 점 목록 · 표 하나.
export function LegalBlockView({ block }: Props) {
  if (block.type === 'p') {
    return (
      <p>
        <LegalInlineText text={block.text} />
      </p>
    );
  }
  if (block.type === 'table') {
    return (
      <div className="overflow-x-auto rounded-control border border-neutral-200">
        <table className="w-full min-w-[32rem] border-collapse text-left text-sm">
          <thead className="bg-neutral-50 text-neutral-900">
            <tr>
              {block.head.map((cell, index) => (
                <th
                  key={index}
                  scope="col"
                  className="border-b border-neutral-200 px-3 py-2 font-medium"
                >
                  <LegalInlineText text={cell} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {block.rows.map((row, rowIndex) => (
              <tr key={rowIndex} className="align-top">
                {row.map((cell, index) => (
                  <td key={index} className="border-b border-neutral-100 px-3 py-2 last:border-b-0">
                    <LegalInlineText text={cell} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  const items = block.items.map((item, index) => <LegalListItemView key={index} item={item} />);
  return block.type === 'ol' ? (
    <ol start={block.start} className="flex list-decimal flex-col gap-1.5 pl-5">
      {items}
    </ol>
  ) : (
    <ul className="flex list-disc flex-col gap-1.5 pl-5">{items}</ul>
  );
}

interface ItemProps {
  item: LegalListItem;
}

function LegalListItemView({ item }: ItemProps) {
  return (
    <li>
      <LegalInlineText text={item.text} />
      {item.children && (
        <ul className="mt-1.5 flex list-[circle] flex-col gap-1 pl-5">
          {item.children.map((child, index) => (
            <li key={index}>
              <LegalInlineText text={child} />
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}
