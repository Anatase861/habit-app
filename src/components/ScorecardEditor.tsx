// 習慣計分卡：列出平常一天的行為，逐項標 + − =
import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/schema';
import { uid } from '../db/actions';
import type { ScorecardItem } from '../types';
import { Chips } from './form';

const EXAMPLES = ['起床後滑手機', '刷牙洗臉', '倒第一杯咖啡', '通勤時滑 Threads', '打開電腦先回 LINE', '吃完午餐', '洗完澡', '躺在床上滑手機'];
const RATINGS: { value: ScorecardItem['rating']; label: string; on: string }[] = [
  { value: '+', label: '+', on: 'bg-teal-600 text-white' },
  { value: '-', label: '−', on: 'bg-rose-500 text-white' },
  { value: '=', label: '=', on: 'bg-stone-500 text-white' },
];

export default function ScorecardEditor() {
  const items = useLiveQuery(() => db.scorecard.orderBy('order').toArray()) ?? [];
  const [text, setText] = useState('');

  const add = async (description: string) => {
    const d = description.trim();
    if (!d || items.some((i) => i.description === d)) return;
    const order = items.length ? items[items.length - 1].order + 1 : 0;
    await db.scorecard.add({ id: uid(), order, description: d, rating: '=' });
  };

  const move = async (index: number, dir: -1 | 1) => {
    const other = items[index + dir];
    if (!other) return;
    const me = items[index];
    await db.transaction('rw', db.scorecard, async () => {
      await db.scorecard.update(me.id, { order: other.order });
      await db.scorecard.update(other.id, { order: me.order });
    });
  };

  return (
    <div>
      <p className="text-sm text-stone-500 dark:text-stone-400">
        照一天的順序寫下平常會做的事。對你想成為的人有幫助標「+」，有害標「−」，無所謂標「=」。先察覺，再改變。
      </p>

      {items.length > 0 && (
        <ul className="mt-3 space-y-2">
          {items.map((it, i) => (
            <li key={it.id} className="flex items-center gap-2 rounded-2xl bg-white px-3 py-2 shadow-sm dark:bg-stone-900">
              <span className="flex flex-col text-xs leading-none text-stone-400">
                <button onClick={() => move(i, -1)} disabled={i === 0} className="px-1 disabled:opacity-20" aria-label="往上">
                  ▲
                </button>
                <button onClick={() => move(i, 1)} disabled={i === items.length - 1} className="px-1 disabled:opacity-20" aria-label="往下">
                  ▼
                </button>
              </span>
              <span className="min-w-0 flex-1 text-sm">{it.description}</span>
              <span className="flex shrink-0 gap-1">
                {RATINGS.map((r) => (
                  <button
                    key={r.value}
                    onClick={() => db.scorecard.update(it.id, { rating: r.value })}
                    className={`h-8 w-8 rounded-full text-base font-bold ${
                      it.rating === r.value ? r.on : 'bg-stone-100 text-stone-400 dark:bg-stone-800'
                    }`}
                    aria-label={`標成 ${r.label}`}
                  >
                    {r.label}
                  </button>
                ))}
              </span>
              <button onClick={() => db.scorecard.delete(it.id)} className="shrink-0 px-1 text-stone-400" aria-label="刪除">
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-3 flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
              add(text);
              setText('');
            }
          }}
          placeholder="例：起床後滑手機"
          className="w-full rounded-2xl border border-stone-300 bg-white px-4 py-3 dark:border-stone-700 dark:bg-stone-900"
        />
        <button
          onClick={() => {
            add(text);
            setText('');
          }}
          className="shrink-0 rounded-2xl bg-stone-200 px-4 font-medium dark:bg-stone-800"
        >
          加入
        </button>
      </div>
      <p className="mt-3 text-xs text-stone-500 dark:text-stone-400">點選加入：</p>
      <Chips
        items={EXAMPLES.filter((e) => !items.some((i) => i.description === e))}
        onPick={add}
      />
    </div>
  );
}
