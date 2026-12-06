'use client';

import { useLocale } from 'next-intl';
import { useState } from 'react';

import { useElementWidth } from '../../lib';

import { compactNumber, niceScale } from './scale';

export interface ChartSeries {
  key: string;
  label: string;
  /** CSS 색 (예: var(--color-chart-1)) */
  color: string;
  /** 칸마다의 값 (categories 와 같은 길이) */
  values: number[];
}

export interface ChartCategory {
  key: string;
  /** 눈금·툴팁에 쓰는 짧은 이름 */
  label: string;
}

interface Props {
  /** 차트가 무엇을 보여주는지 (스크린리더용 한 줄) */
  summary: string;
  kind: 'stackedColumn' | 'line';
  categories: ChartCategory[];
  series: ChartSeries[];
  height?: number;
  /** 표로 보기 */
  table: { toggleLabel: string; categoryHeader: string };
  /** 값이 하나뿐일 때 단위를 붙이고 싶으면 */
  valueSuffix?: string;
}

const MARGIN = { left: 36, right: 14, top: 12, bottom: 26 };
const GRID = 'var(--color-neutral-200)';
const AXIS_TEXT = 'var(--color-neutral-500)';
const SURFACE = 'var(--color-neutral-0)';

// 날짜별 추이 차트 (쌓은 막대 · 선). 막대 24px 이하·끝 4px 둥글게·조각 사이 2px 간격, 선 2px·끝점 8px+표면색 링 2px.
// 시리즈가 둘 이상이면 범례를 항상 보여주고, 호버하면 세로선과 툴팁이 뜨고, 표로 보기를 함께 둔다.
export function TimeChart({
  summary,
  kind,
  categories,
  series,
  height = 220,
  table,
  valueSuffix,
}: Props) {
  const locale = useLocale();
  const [ref, width] = useElementWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);

  const count = categories.length;
  const innerW = Math.max(width - MARGIN.left - MARGIN.right, 0);
  const innerH = height - MARGIN.top - MARGIN.bottom;
  const slot = count > 0 ? innerW / count : 0;
  const totals = categories.map((_, i) =>
    kind === 'stackedColumn'
      ? series.reduce((sum, item) => sum + (item.values[i] ?? 0), 0)
      : Math.max(...series.map((item) => item.values[i] ?? 0)),
  );
  const scale = niceScale(Math.max(...totals, 0));
  const y = (value: number) => MARGIN.top + innerH - (value / scale.max) * innerH;
  const xCenter = (i: number) => MARGIN.left + slot * i + slot / 2;
  const tickEvery = Math.max(1, Math.ceil(64 / Math.max(slot, 1)));
  const barWidth = Math.min(24, Math.max(slot * 0.68, 2));

  const tooltipLeft =
    active === null ? 0 : Math.min(Math.max(xCenter(active), 84), Math.max(width - 84, 84));

  return (
    <div className="flex flex-col gap-3">
      {series.length > 1 && (
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-neutral-600">
          {series.map((item) => (
            <li key={item.key} className="flex items-center gap-1.5">
              <span
                aria-hidden
                className="inline-block size-2.5 rounded-sm"
                style={{ backgroundColor: item.color }}
              />
              {item.label}
            </li>
          ))}
        </ul>
      )}

      <div ref={ref} className="relative" style={{ height }}>
        {width > 0 && (
          <svg
            width={width}
            height={height}
            role="img"
            aria-label={summary}
            onPointerLeave={() => setActive(null)}
          >
            {scale.ticks.map((tick) => (
              <g key={tick}>
                <line
                  x1={MARGIN.left}
                  x2={width - MARGIN.right}
                  y1={y(tick)}
                  y2={y(tick)}
                  stroke={GRID}
                  strokeWidth={1}
                />
                <text
                  x={MARGIN.left - 8}
                  y={y(tick)}
                  textAnchor="end"
                  dominantBaseline="middle"
                  fontSize={11}
                  fill={AXIS_TEXT}
                >
                  {compactNumber(tick, locale)}
                </text>
              </g>
            ))}
            {categories.map((category, i) =>
              i % tickEvery === 0 ? (
                <text
                  key={category.key}
                  x={xCenter(i)}
                  y={height - 8}
                  textAnchor="middle"
                  fontSize={11}
                  fill={AXIS_TEXT}
                >
                  {category.label}
                </text>
              ) : null,
            )}

            {kind === 'stackedColumn' &&
              categories.map((category, i) => {
                let base = 0;
                const visible = series.filter((item) => (item.values[i] ?? 0) > 0);
                return visible.map((item, order) => {
                  const value = item.values[i] ?? 0;
                  const top = y(base + value);
                  const bottom = y(base);
                  base += value;
                  const isTop = order === visible.length - 1;
                  const h = Math.max(bottom - top - (order > 0 ? 2 : 0), 1);
                  const radius = isTop ? Math.min(4, barWidth / 2, h) : 0;
                  const x = xCenter(i) - barWidth / 2;
                  const yTop = top;
                  return (
                    <path
                      key={`${category.key}-${item.key}`}
                      fill={item.color}
                      opacity={active === null || active === i ? 1 : 0.55}
                      d={`M${x},${yTop + h} V${yTop + radius} Q${x},${yTop} ${x + radius},${yTop} H${x + barWidth - radius} Q${x + barWidth},${yTop} ${x + barWidth},${yTop + radius} V${yTop + h} Z`}
                    />
                  );
                });
              })}

            {kind === 'line' &&
              series.map((item) => {
                const points = item.values.map((value, i) => `${xCenter(i)},${y(value)}`).join(' ');
                const lastIndex = item.values.length - 1;
                return (
                  <g key={item.key}>
                    {series.length === 1 && (
                      <polygon
                        fill={item.color}
                        opacity={0.1}
                        points={`${xCenter(0)},${y(0)} ${points} ${xCenter(lastIndex)},${y(0)}`}
                      />
                    )}
                    <polyline
                      fill="none"
                      stroke={item.color}
                      strokeWidth={2}
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      points={points}
                    />
                    <circle
                      cx={xCenter(lastIndex)}
                      cy={y(item.values[lastIndex] ?? 0)}
                      r={4}
                      fill={item.color}
                      stroke={SURFACE}
                      strokeWidth={2}
                    />
                  </g>
                );
              })}

            {active !== null && kind === 'line' && (
              <g>
                <line
                  x1={xCenter(active)}
                  x2={xCenter(active)}
                  y1={MARGIN.top}
                  y2={MARGIN.top + innerH}
                  stroke="var(--color-neutral-300)"
                  strokeWidth={1}
                />
                {series.map((item) => (
                  <circle
                    key={item.key}
                    cx={xCenter(active)}
                    cy={y(item.values[active] ?? 0)}
                    r={4}
                    fill={item.color}
                    stroke={SURFACE}
                    strokeWidth={2}
                  />
                ))}
              </g>
            )}

            <rect
              x={MARGIN.left}
              y={MARGIN.top}
              width={innerW}
              height={innerH}
              fill="transparent"
              onPointerMove={(event) => {
                const bounds = event.currentTarget.getBoundingClientRect();
                const index = Math.floor(((event.clientX - bounds.left) / bounds.width) * count);
                setActive(Math.min(Math.max(index, 0), count - 1));
              }}
            />
          </svg>
        )}

        {active !== null && width > 0 && (
          <div
            role="status"
            className="pointer-events-none absolute z-10 w-40 -translate-x-1/2 rounded-control border border-neutral-200 bg-neutral-0 px-3 py-2 text-xs shadow-sm"
            style={{ left: tooltipLeft, top: 0 }}
          >
            <p className="mb-1 font-medium text-neutral-900">{categories[active]?.label}</p>
            <ul className="flex flex-col gap-0.5">
              {series.map((item) => (
                <li
                  key={item.key}
                  className="flex items-center justify-between gap-2 text-neutral-600"
                >
                  <span className="flex items-center gap-1.5">
                    <span
                      aria-hidden
                      className="inline-block size-2 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    {item.label}
                  </span>
                  <span className="text-neutral-900 tabular-nums">
                    {item.values[active] ?? 0}
                    {valueSuffix}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <details className="text-sm text-neutral-600">
        <summary className="w-fit cursor-pointer text-neutral-900 underline underline-offset-4">
          {table.toggleLabel}
        </summary>
        <div className="mt-2 max-h-64 overflow-auto rounded-control border border-neutral-200">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-neutral-50 text-neutral-600">
              <tr>
                <th className="px-3 py-2 font-medium">{table.categoryHeader}</th>
                {series.map((item) => (
                  <th key={item.key} className="px-3 py-2 text-right font-medium">
                    {item.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {categories.map((category, i) => (
                <tr key={category.key} className="border-t border-neutral-200">
                  <td className="px-3 py-1.5 text-neutral-900">{category.label}</td>
                  {series.map((item) => (
                    <td
                      key={item.key}
                      className="px-3 py-1.5 text-right text-neutral-900 tabular-nums"
                    >
                      {item.values[i] ?? 0}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
