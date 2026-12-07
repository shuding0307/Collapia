import { Input } from '@/shared/ui';

import { BRAND_LIMITS } from '../model/schema';

interface Props {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  error?: string;
  onChange: (value: string) => void;
}

// "기타"를 골랐을 때 보이는 직접 입력칸 (200자 이내, 선택).
export function BrandOtherInput({ id, label, placeholder, value, error, onChange }: Props) {
  return (
    <div className="flex flex-col gap-1.5">
      <Input
        id={id}
        aria-label={label}
        aria-invalid={error ? true : undefined}
        maxLength={BRAND_LIMITS.otherText}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
