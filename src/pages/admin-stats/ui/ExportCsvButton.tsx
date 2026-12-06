'use client';

import { Download } from 'lucide-react';

import { Button } from '@/shared/ui';

interface Props {
  label: string;
  filename: string;
  header: string[];
  rows: Array<Array<string | number>>;
}

function escapeCell(value: string | number) {
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

// 지금 보고 있는 기간의 날짜별 숫자를 CSV 로 내려받는다. 집계 숫자만 담고 개인 정보는 없다.
export function ExportCsvButton({ label, filename, header, rows }: Props) {
  function download() {
    const body = [header, ...rows].map((line) => line.map(escapeCell).join(',')).join('\n');
    const blob = new Blob([`﻿${body}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Button onClick={download}>
      <Download aria-hidden size={16} strokeWidth={1.5} />
      {label}
    </Button>
  );
}
