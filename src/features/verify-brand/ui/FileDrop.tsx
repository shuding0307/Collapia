'use client';

import { useTranslations } from 'next-intl';

import { cn } from '@/shared/lib';

import { ALLOWED_FILE_TYPES, type FileMeta } from '../model/types';

interface Props {
  id: string;
  label: string;
  multiple?: boolean;
  files: FileMeta[];
  error?: string;
  onChange: (files: FileMeta[]) => void;
}

function formatSize(bytes: number) {
  return bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)}MB`
    : `${Math.max(1, Math.round(bytes / 1024))}KB`;
}

// 파일 끌어다 놓기 · 클릭 선택. 실제 업로드는 4단계 업로드 파이프라인에서 붙이고, 지금은 이름·크기·형식만 들고 있는다.
export function FileDrop({ id, label, multiple, files, error, onChange }: Props) {
  const t = useTranslations('verify.files');

  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor={id}
        className={cn(
          'relative flex h-24 cursor-pointer items-center justify-center rounded-control border border-dashed bg-neutral-50 px-4 text-center text-sm text-neutral-600',
          'transition-colors hover:border-neutral-400 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent',
          error ? 'border-danger' : 'border-neutral-300',
        )}
      >
        {label}
        <input
          id={id}
          type="file"
          multiple={multiple}
          accept={ALLOWED_FILE_TYPES.join(',')}
          aria-invalid={error ? true : undefined}
          className="absolute inset-0 size-full cursor-pointer opacity-0"
          onChange={(event) => {
            const picked = Array.from(event.target.files ?? []).map((file) => ({
              name: file.name,
              size: file.size,
              type: file.type,
              file,
            }));
            onChange(multiple ? [...files, ...picked] : picked.slice(0, 1));
            event.target.value = '';
          }}
        />
      </label>
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
      {files.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {files.map((file, index) => (
            <li
              key={`${file.name}-${index}`}
              className="inline-flex items-center gap-1.5 rounded-control border border-neutral-200 bg-neutral-0 px-2.5 py-1 text-xs text-neutral-900"
            >
              {file.name} · {formatSize(file.size)}
              <button
                type="button"
                aria-label={t('remove', { name: file.name })}
                className="text-neutral-500 hover:text-neutral-900"
                onClick={() => onChange(files.filter((_, i) => i !== index))}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
