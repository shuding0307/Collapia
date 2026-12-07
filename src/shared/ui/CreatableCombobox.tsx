'use client';

import { useId, useState } from 'react';

import { cn } from '../lib';

import { FIELD_CLASS } from './field-styles';

export interface ComboboxOption {
  value: string;
  label: string;
}

interface Props {
  /** 고를 수 있는 후보 (이미 고른 것은 빼고 넘긴다) */
  options: ComboboxOption[];
  /** 후보를 고르면 그 value 로 부른다 */
  onSelect: (value: string) => void;
  /** 후보에 없는 글자를 추가하면 입력한 그대로(앞뒤 공백 제거) 부른다 */
  onCreate: (text: string) => void;
  label: string;
  placeholder?: string;
  /** "xxx" 추가 항목의 글자 */
  createLabel: (text: string) => string;
  maxLength?: number;
  isDisabled?: boolean;
  hasError?: boolean;
  className?: string;
}

type Item = { kind: 'option'; option: ComboboxOption } | { kind: 'create'; text: string };

function matches(option: ComboboxOption, query: string) {
  const q = query.toLowerCase();
  return option.label.toLowerCase().includes(q) || option.value.toLowerCase().includes(q);
}

// 직접 입력할 수 있는 드롭다운. 치면 후보가 걸러지고, 맞는 후보가 없으면 입력한 글자를 그대로 추가한다.
// 키보드: ↑↓ 로 이동, Enter 로 고르기·추가, Esc 로 닫기(닫혀 있으면 입력 지우기).
export function CreatableCombobox({
  options,
  onSelect,
  onCreate,
  label,
  placeholder,
  createLabel,
  maxLength,
  isDisabled = false,
  hasError = false,
  className,
}: Props) {
  const listId = useId();
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const text = query.trim();
  const filtered = text ? options.filter((option) => matches(option, text)) : options;
  const hasExact = filtered.some(
    (option) =>
      option.label.toLowerCase() === text.toLowerCase() ||
      option.value.toLowerCase() === text.toLowerCase(),
  );
  const items: Item[] = [
    ...filtered.map((option): Item => ({ kind: 'option', option })),
    ...(text && !hasExact ? [{ kind: 'create', text } as const] : []),
  ];
  // 후보도 추가할 글자도 없으면 목록을 열지 않는다.
  const isExpanded = isOpen && !isDisabled && items.length > 0;

  function close() {
    setIsOpen(false);
    setActiveIndex(-1);
  }

  function choose(item: Item) {
    if (item.kind === 'option') onSelect(item.option.value);
    else onCreate(item.text);
    setQuery('');
    setActiveIndex(-1);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return; // 한글 조합 중 Enter 는 글자 확정용
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        event.preventDefault();
        if (items.length === 0) return;
        setIsOpen(true);
        const step = event.key === 'ArrowDown' ? 1 : -1;
        setActiveIndex((index) => (index + step + items.length) % items.length);
        return;
      }
      case 'Enter': {
        if (!text && activeIndex < 0) return;
        event.preventDefault();
        const active = isExpanded ? items[activeIndex] : undefined;
        const exact = filtered.find(
          (option) =>
            option.label.toLowerCase() === text.toLowerCase() ||
            option.value.toLowerCase() === text.toLowerCase(),
        );
        if (active) choose(active);
        else if (exact) choose({ kind: 'option', option: exact });
        else if (text) choose({ kind: 'create', text });
        return;
      }
      case 'Escape': {
        if (isExpanded) {
          event.preventDefault();
          close();
        } else if (query) {
          event.preventDefault();
          setQuery('');
        }
        return;
      }
    }
  }

  return (
    <div className={cn('relative', className)}>
      <input
        type="text"
        role="combobox"
        aria-label={label}
        aria-expanded={isExpanded}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={
          isExpanded && activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined
        }
        aria-invalid={hasError || undefined}
        value={query}
        placeholder={placeholder}
        maxLength={maxLength}
        disabled={isDisabled}
        autoComplete="off"
        className={cn(FIELD_CLASS, 'h-10')}
        onChange={(event) => {
          setQuery(event.target.value);
          setIsOpen(true);
          setActiveIndex(-1);
        }}
        onFocus={() => setIsOpen(true)}
        onClick={() => setIsOpen(true)}
        onBlur={close}
        onKeyDown={handleKeyDown}
      />
      <ul
        id={listId}
        role="listbox"
        aria-label={label}
        hidden={!isExpanded}
        className="absolute top-full right-0 left-0 z-20 mt-1 max-h-60 overflow-y-auto rounded-control border border-neutral-200 bg-neutral-0 py-1"
      >
        {items.map((item, index) => (
          <li
            key={item.kind === 'option' ? item.option.value : `create:${item.text}`}
            id={`${listId}-${index}`}
            role="option"
            aria-selected={index === activeIndex}
            className={cn(
              'flex h-9 cursor-pointer items-center px-3 text-sm text-neutral-900',
              index === activeIndex && 'bg-neutral-100',
              item.kind === 'create' && 'text-accent',
            )}
            // 고르기 전에 입력창 포커스가 빠져 목록이 닫히지 않게 한다.
            onMouseDown={(event) => event.preventDefault()}
            onMouseEnter={() => setActiveIndex(index)}
            onClick={() => choose(item)}
          >
            {item.kind === 'option' ? item.option.label : createLabel(item.text)}
          </li>
        ))}
      </ul>
    </div>
  );
}
