interface Props {
  name: string;
  value: string;
  onChange: (value: string) => void;
}

// 봇만 채우는 함정 입력칸. 눈에 보이지 않게 두고 스크린 리더 · 탭 이동 · 자동 완성에서도 뺀다.
export function HoneypotField({ name, value, onChange }: Props) {
  return (
    <div aria-hidden className="sr-only">
      <input
        type="text"
        name={name}
        tabIndex={-1}
        autoComplete="off"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}
