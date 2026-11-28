// 「我現在很無聊／想逃避」緊急按鈕：衝動出現時，馬上給替代行為和兩分鐘版本
import { useState } from 'react';
import { setLog } from '../db/actions';
import { splitLines } from '../lib/habitDraft';
import { BREAK_SUGGESTIONS } from '../lib/suggestions';
import type { Habit, HabitLog } from '../types';

interface Props {
  habits: Habit[];
  todayLogs: HabitLog[];
  today: string;
  nameOf: (h: Habit) => string;
}

const unique = (xs: string[]) => [...new Set(xs.map((x) => x.trim()).filter(Boolean))];

export default function UrgeButton({ habits, todayLogs, today, nameOf }: Props) {
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);

  const breakHabits = habits.filter((h) => h.kind === 'break');
  let replacements = unique(breakHabits.flatMap((h) => splitLines(h.breakPlan?.replacement)));
  if (replacements.length === 0) replacements = BREAK_SUGGESTIONS.replacements.slice(0, 3);
  const costs = unique(breakHabits.flatMap((h) => h.breakPlan?.unattractive ?? []));
  const goods = habits.filter((h) => h.kind !== 'break' && h.twoMinuteVersion);
  const doneToday = (id: string) => todayLogs.some((l) => l.habitId === id);

  const close = () => {
    setOpen(false);
    setPicked(null);
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="fixed inset-x-0 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-10 mx-auto w-[calc(100%-2rem)] max-w-[calc(28rem-2rem)] rounded-2xl bg-violet-700 py-3.5 font-semibold text-white shadow-lg shadow-violet-900/20 active:bg-violet-800"
      >
        我現在很無聊／想逃避
      </button>

      {open && (
        <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/40" onClick={close}>
          <div
            className="max-h-[88dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] dark:bg-stone-900"
            onClick={(e) => e.stopPropagation()}
          >
            {picked ? (
              <div className="py-6 text-center">
                <p className="text-4xl">👍</p>
                <p className="mt-3 text-lg font-semibold">去做吧：{picked}</p>
                <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                  衝動通常幾分鐘就會退，先讓身體動起來。
                </p>
                <button onClick={close} className="mt-6 w-full rounded-2xl bg-teal-700 py-3.5 font-semibold text-white">
                  好
                </button>
              </div>
            ) : (
              <>
                <h2 className="text-lg font-semibold">先停一下，深呼吸三次</h2>
                <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                  有這種衝動很正常。挑一件現在就能做的事，換個方式讓自己放鬆。
                </p>

                <h3 className="mt-5 text-sm font-semibold text-stone-600 dark:text-stone-300">現在可以改做</h3>
                <ul className="mt-2 space-y-2">
                  {replacements.map((r) => (
                    <li key={r}>
                      <button
                        onClick={() => setPicked(r)}
                        className="w-full rounded-2xl bg-violet-50 px-4 py-3.5 text-left font-medium text-violet-900 active:bg-violet-100 dark:bg-violet-950 dark:text-violet-100"
                      >
                        {r}
                      </button>
                    </li>
                  ))}
                </ul>

                {goods.length > 0 && (
                  <>
                    <h3 className="mt-5 text-sm font-semibold text-stone-600 dark:text-stone-300">或者做兩分鐘的好習慣</h3>
                    <ul className="mt-2 space-y-2">
                      {goods.map((h) => (
                        <li key={h.id} className="rounded-2xl bg-teal-50 px-4 py-3 dark:bg-teal-950">
                          <p className="text-xs text-teal-700 dark:text-teal-400">{nameOf(h)}</p>
                          <p className="font-medium text-teal-900 dark:text-teal-100">{h.twoMinuteVersion}</p>
                          {doneToday(h.id) ? (
                            <p className="mt-2 text-sm text-teal-700 dark:text-teal-400">✓ 今天已經記錄過了</p>
                          ) : (
                            <button
                              onClick={async () => {
                                await setLog(h.id, today, 'two_min');
                                setPicked(h.twoMinuteVersion ?? nameOf(h));
                              }}
                              className="mt-2 rounded-xl bg-teal-700 px-3 py-2 text-sm font-semibold text-white"
                            >
                              我去做，記一筆兩分鐘
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  </>
                )}

                {costs.length > 0 && (
                  <>
                    <h3 className="mt-5 text-sm font-semibold text-stone-600 dark:text-stone-300">提醒自己一下</h3>
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-stone-600 dark:text-stone-300">
                      {costs.map((c) => (
                        <li key={c}>{c}</li>
                      ))}
                    </ul>
                  </>
                )}

                <button
                  onClick={close}
                  className="mt-6 w-full rounded-2xl border border-stone-300 py-3 text-stone-600 dark:border-stone-700 dark:text-stone-300"
                >
                  關閉
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
