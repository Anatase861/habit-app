// 精靈共用的表單小元件
import { useState } from 'react';

const inputCls =
  'w-full rounded-2xl border border-stone-300 bg-white px-4 py-3 text-base outline-none focus:border-teal-600 dark:border-stone-700 dark:bg-stone-900';

export function TextField({
  label,
  value,
  onChange,
  placeholder,
  chips,
  multiline,
  autoFocus,
}: {
  label?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  chips?: string[];
  multiline?: boolean;
  autoFocus?: boolean;
}) {
  return (
    <div>
      {label && <p className="mb-1.5 text-sm font-medium text-stone-600 dark:text-stone-300">{label}</p>}
      {multiline ? (
        <textarea
          rows={3}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={inputCls}
        />
      ) : (
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoFocus={autoFocus}
          className={inputCls}
        />
      )}
      {chips && chips.length > 0 && <Chips items={chips} onPick={onChange} selected={[value]} />}
    </div>
  );
}

export function Chips({
  items,
  onPick,
  selected = [],
}: {
  items: string[];
  onPick: (v: string) => void;
  selected?: string[];
}) {
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {items.map((c) => {
        const on = selected.includes(c);
        return (
          <button
            key={c}
            type="button"
            onClick={() => onPick(c)}
            className={`rounded-full border px-3 py-1.5 text-left text-sm ${
              on
                ? 'border-teal-600 bg-teal-50 text-teal-800 dark:bg-teal-950 dark:text-teal-200'
                : 'border-stone-300 text-stone-600 dark:border-stone-700 dark:text-stone-300'
            }`}
          >
            {on ? '✓ ' : '+ '}
            {c}
          </button>
        );
      })}
    </div>
  );
}

/** 一條一條的清單：可點建議加入、自己輸入、刪除 */
export function ListField({
  items,
  onChange,
  suggestions,
  placeholder,
}: {
  items: string[];
  onChange: (v: string[]) => void;
  suggestions: string[];
  placeholder?: string;
}) {
  const [text, setText] = useState('');
  const add = (v: string) => {
    const s = v.trim();
    if (!s || items.includes(s)) return;
    onChange([...items, s]);
  };
  const toggle = (v: string) =>
    items.includes(v) ? onChange(items.filter((x) => x !== v)) : onChange([...items, v]);

  return (
    <div>
      {items.length > 0 && (
        <ul className="mb-3 space-y-2">
          {items.map((it) => (
            <li
              key={it}
              className="flex items-start justify-between gap-2 rounded-2xl bg-white px-4 py-3 text-sm shadow-sm dark:bg-stone-900"
            >
              <span>{it}</span>
              <button
                type="button"
                onClick={() => onChange(items.filter((x) => x !== it))}
                className="shrink-0 text-stone-400"
                aria-label="移除"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
              add(text);
              setText('');
            }
          }}
          placeholder={placeholder ?? '自己寫一條'}
          className={inputCls}
        />
        <button
          type="button"
          onClick={() => {
            add(text);
            setText('');
          }}
          className="shrink-0 rounded-2xl bg-stone-200 px-4 font-medium dark:bg-stone-800"
        >
          加入
        </button>
      </div>
      <p className="mt-4 text-xs text-stone-500 dark:text-stone-400">點選加入：</p>
      <Chips items={suggestions} onPick={toggle} selected={items} />
    </div>
  );
}
