// 習慣列表：依類型分三區，可新增、編輯、封存（詳細頁圖表在階段 4）
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/schema';
import { displayName, useSettings, useToday } from '../hooks';
import { currentStreak, longestStreak } from '../lib/streaks';
import type { HabitKind } from '../types';

const SECTIONS: { kind: HabitKind; title: string; add: string }[] = [
  { kind: 'build', title: '想建立的', add: '新增好習慣' },
  { kind: 'break', title: '想戒除的', add: '新增想戒除的習慣' },
  { kind: 'work', title: '工作習慣', add: '新增工作習慣' },
];

export default function Habits() {
  const today = useToday();
  const settings = useSettings();
  const all = useLiveQuery(() => db.habits.toArray());
  const logs = useLiveQuery(() => db.logs.toArray());
  const [showArchived, setShowArchived] = useState(false);
  if (!all || !logs) return null;

  const habits = all.filter((h) => !h.archived).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const archived = all.filter((h) => h.archived);
  const setArchived = (id: string, archived: boolean) => db.habits.update(id, { archived });

  return (
    <div className="space-y-6 pt-2">
      <h1 className="text-2xl font-bold">習慣</h1>

      {SECTIONS.map(({ kind, title, add }) => {
        const list = habits.filter((h) => h.kind === kind);
        return (
          <section key={kind}>
            <h2 className="mb-2 px-1 text-sm font-semibold text-stone-500 dark:text-stone-400">{title}</h2>
            <ul className="divide-y divide-stone-100 overflow-hidden rounded-3xl bg-white shadow-sm dark:divide-stone-800 dark:bg-stone-900">
              {list.map((h) => {
                const hl = logs.filter((l) => l.habitId === h.id);
                return (
                  <li key={h.id} className="flex items-center">
                    <Link to={`/habits/${h.id}/edit`} className="min-w-0 flex-1 px-4 py-3.5">
                      <p className="truncate font-medium">{displayName(h, settings)}</p>
                      <p className="text-xs text-stone-500 dark:text-stone-400">
                        目前 {currentStreak(h.kind, hl, today)} 天・最長 {longestStreak(h.kind, hl)} 天
                      </p>
                    </Link>
                    <button
                      onClick={() => setArchived(h.id, true)}
                      className="shrink-0 px-4 py-3.5 text-xs text-stone-400"
                    >
                      封存
                    </button>
                  </li>
                );
              })}
              <li>
                <Link
                  to={`/habits/new/${kind}`}
                  className="block px-4 py-3.5 font-medium text-teal-700 dark:text-teal-400"
                >
                  ＋ {add}
                </Link>
              </li>
            </ul>
          </section>
        );
      })}

      <p className="px-1 text-xs text-stone-400">點習慣名稱可以編輯。封存後不會出現在今天頁，紀錄會保留。</p>

      {archived.length > 0 && (
        <section>
          <button
            onClick={() => setShowArchived(!showArchived)}
            className="px-1 text-sm font-semibold text-stone-500 dark:text-stone-400"
          >
            已封存（{archived.length}）{showArchived ? '▲' : '▼'}
          </button>
          {showArchived && (
            <ul className="mt-2 divide-y divide-stone-100 overflow-hidden rounded-3xl bg-white shadow-sm dark:divide-stone-800 dark:bg-stone-900">
              {archived.map((h) => (
                <li key={h.id} className="flex items-center justify-between px-4 py-3.5">
                  <span className="text-stone-500">{displayName(h, settings)}</span>
                  <button onClick={() => setArchived(h.id, false)} className="text-sm text-teal-700 dark:text-teal-400">
                    恢復
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
