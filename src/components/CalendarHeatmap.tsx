// 月曆熱圖：一格一天，顏色代表那天的狀態，點一下可以補記
import { useState } from 'react';
import type { HabitKind, HabitLog, LogStatus } from '../types';
import { addDays, dayOfWeek } from '../lib/dates';

const COLOR: Record<LogStatus, string> = {
  done: 'bg-teal-600 text-white',
  two_min: 'bg-teal-200 text-teal-900 dark:bg-teal-800 dark:text-teal-100',
  resisted: 'bg-teal-600 text-white',
  slipped: 'bg-rose-200 text-rose-900 dark:bg-rose-900 dark:text-rose-100',
  skipped: 'bg-stone-200 text-stone-500 dark:bg-stone-700 dark:text-stone-300',
};

interface Props {
  kind: HabitKind;
  logs: HabitLog[];
  today: string;
  createdDate: string;
  onPickDay: (date: string) => void;
}

function monthLabel(ym: string) {
  const [y, m] = ym.split('-').map(Number);
  return `${y} 年 ${m} 月`;
}

function shiftMonth(ym: string, n: number) {
  const [y, m] = ym.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1 + n, 1));
  return t.toISOString().slice(0, 7);
}

export default function CalendarHeatmap({ kind, logs, today, createdDate, onPickDay }: Props) {
  const [month, setMonth] = useState(today.slice(0, 7));
  const map = new Map(logs.map((l) => [l.date, l.status]));

  const first = `${month}-01`;
  const lead = (dayOfWeek(first) + 6) % 7; // 週一開頭
  const days: string[] = [];
  for (let d = first; d.slice(0, 7) === month; d = addDays(d, 1)) days.push(d);
  const cells: (string | null)[] = [...Array(lead).fill(null), ...days];

  const legend =
    kind === 'break'
      ? [
          ['有忍住', COLOR.resisted],
          ['沒忍住', COLOR.slipped],
          ['跳過', COLOR.skipped],
        ]
      : [
          ['完成', COLOR.done],
          ['兩分鐘', COLOR.two_min],
          ['跳過', COLOR.skipped],
        ];

  return (
    <div>
      <div className="flex items-center justify-between">
        <button onClick={() => setMonth(shiftMonth(month, -1))} className="px-3 py-1 text-lg text-stone-500" aria-label="上個月">
          ‹
        </button>
        <p className="font-medium">{monthLabel(month)}</p>
        <button
          onClick={() => setMonth(shiftMonth(month, 1))}
          disabled={month >= today.slice(0, 7)}
          className="px-3 py-1 text-lg text-stone-500 disabled:opacity-30"
          aria-label="下個月"
        >
          ›
        </button>
      </div>
      <div className="mt-2 grid grid-cols-7 gap-1.5 text-center text-xs text-stone-400">
        {['一', '二', '三', '四', '五', '六', '日'].map((w) => (
          <span key={w}>{w}</span>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1.5">
        {cells.map((d, i) => {
          if (!d) return <span key={`e${i}`} />;
          const s = map.get(d);
          const future = d > today;
          const beforeStart = d < createdDate && !s;
          return (
            <button
              key={d}
              disabled={future}
              onClick={() => onPickDay(d)}
              className={`aspect-square rounded-lg text-xs ${
                s
                  ? COLOR[s]
                  : future || beforeStart
                    ? 'text-stone-300 dark:text-stone-700'
                    : 'bg-stone-100 text-stone-500 dark:bg-stone-800 dark:text-stone-400'
              } ${d === today ? 'ring-2 ring-teal-500 ring-offset-1 ring-offset-white dark:ring-offset-stone-900' : ''}`}
            >
              {Number(d.slice(8))}
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-3 text-xs text-stone-500 dark:text-stone-400">
        {legend.map(([label, cls]) => (
          <span key={label} className="flex items-center gap-1">
            <span className={`inline-block h-3 w-3 rounded ${cls}`} />
            {label}
          </span>
        ))}
        <span>點日期可以補記</span>
      </div>
    </div>
  );
}
