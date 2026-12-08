// 漸進升級提示：加一點難度，或先降一級找回節奏
import { Link } from 'react-router-dom';
import { db } from '../db/schema';
import { levelHint } from '../lib/progression';
import type { Habit, HabitLog } from '../types';

export default function LevelHintBanner({ habit, logs, today }: { habit: Habit; logs: HabitLog[]; today: string }) {
  const hint = levelHint(habit, logs, today);
  if (!hint) return null;

  const apply = () =>
    db.habits.update(habit.id, {
      currentLevel: hint.suggested,
      levelChangedAt: today,
      levelHintDismissedAt: undefined,
    });
  const snooze = () => db.habits.update(habit.id, { levelHintDismissedAt: today });

  const up = hint.type === 'up';
  return (
    <div
      className={`mt-3 rounded-2xl p-3 text-sm ${
        up ? 'bg-sky-50 text-sky-950 dark:bg-sky-950 dark:text-sky-100' : 'bg-amber-50 text-amber-950 dark:bg-amber-950 dark:text-amber-100'
      }`}
    >
      <p>
        {up
          ? `連續 7 天都做到「${habit.currentLevel}」了，要不要稍微加一點難度？`
          : `最近三天比較難做到「${habit.currentLevel}」。先降回 ${hint.suggested}，把節奏找回來也很好。`}
      </p>
      <div className="mt-2 flex gap-2">
        {hint.suggested ? (
          <button onClick={apply} className="rounded-xl bg-teal-700 px-3 py-2 font-semibold text-white">
            改成 {hint.suggested}
          </button>
        ) : (
          <Link to={`/habits/${habit.id}/edit`} className="rounded-xl bg-teal-700 px-3 py-2 font-semibold text-white">
            去調整版本
          </Link>
        )}
        <button onClick={snooze} className="rounded-xl px-3 py-2 text-stone-600 dark:text-stone-300">
          {up ? '先不要' : '維持現在'}
        </button>
      </div>
    </div>
  );
}
