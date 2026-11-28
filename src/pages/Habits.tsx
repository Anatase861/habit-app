// 習慣列表（階段 1 先列出名稱與連續天數，詳細頁與編輯在之後的階段）
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/schema';
import { displayName, useSettings, useToday } from '../hooks';
import { currentStreak, longestStreak } from '../lib/streaks';
import type { HabitKind } from '../types';

const SECTIONS: { kind: HabitKind; title: string }[] = [
  { kind: 'build', title: '想建立的' },
  { kind: 'break', title: '想戒除的' },
  { kind: 'work', title: '工作習慣' },
];

export default function Habits() {
  const today = useToday();
  const settings = useSettings();
  const habits = useLiveQuery(() => db.habits.toArray().then((hs) => hs.filter((h) => !h.archived)));
  const logs = useLiveQuery(() => db.logs.toArray());
  if (!habits || !logs) return null;

  return (
    <div className="space-y-5 pt-2">
      <h1 className="text-2xl font-bold">習慣</h1>
      {habits.length === 0 && (
        <p className="text-sm text-stone-500 dark:text-stone-400">還沒有習慣，可以先到「今天」載入預設習慣。</p>
      )}
      {SECTIONS.map(({ kind, title }) => {
        const list = habits.filter((h) => h.kind === kind);
        if (list.length === 0) return null;
        return (
          <section key={kind}>
            <h2 className="mb-2 text-sm font-semibold text-stone-500 dark:text-stone-400">{title}</h2>
            <ul className="divide-y divide-stone-100 overflow-hidden rounded-3xl bg-white shadow-sm dark:divide-stone-800 dark:bg-stone-900">
              {list.map((h) => {
                const hl = logs.filter((l) => l.habitId === h.id);
                return (
                  <li key={h.id} className="flex items-center justify-between px-4 py-3.5">
                    <span className="font-medium">{displayName(h, settings)}</span>
                    <span className="text-sm text-stone-500 dark:text-stone-400">
                      目前 {currentStreak(h.kind, hl, today)} 天・最長 {longestStreak(h.kind, hl)} 天
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      <p className="text-xs text-stone-400">新增、編輯與詳細圖表會在下一個階段加入。</p>
    </div>
  );
}
