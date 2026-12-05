interface Props {
  children: React.ReactNode;
}

export function TextDivider({ children }: Props) {
  return (
    <div className="flex items-center gap-3 text-xs text-neutral-500">
      <span aria-hidden className="h-px flex-1 bg-neutral-200" />
      {children}
      <span aria-hidden className="h-px flex-1 bg-neutral-200" />
    </div>
  );
}
