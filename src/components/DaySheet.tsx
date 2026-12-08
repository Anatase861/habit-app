// 補記或修改某一天的紀錄
import { useState } from 'react';
import { clearLog, setLog } from '../db/actions';
import { formatDateLabel } from '../lib/dates';
import type { Habit, HabitLog, LogStatus } from '../types';

interface Props {
  habit: Habit;
  date: string;
  log?: HabitLog;
  onClose: () => void;
}

export default function DaySheet({ habit, date, log, onClose }: Props) {
  const [minutes, setMinutes] = useState(log?.minutes ? String(log.minutes) : '');
  const [note, setNote] = useState(log?.note ?? '');

  const options: [LogStatus, string][] =
    habit.kind === 'break'
      ? [
          ['resisted', '有忍住'],
          ['slipped', '沒忍住'],
          ['skipped', '跳過'],
        ]
      : [
          ['done', '完成'],
          ['two_min', '只做兩分鐘'],
          ['skipped', '刻意跳過'],
        ];

  const save = async (status: LogStatus) => {
    await setLog(habit.id, date, status, {
      minutes: habit.kind === 'build' && minutes ? Number(minutes) : undefined,
      note: note.trim() || undefined,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/40" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-t-3xl bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] dark:bg-stone-900"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-lg font-semibold">{formatDateLabel(date)}</h2>
        <p className="text-sm text-stone-500 dark:text-stone-400">忘了記也沒關係，在這裡補上。</p>

        {habit.kind === 'build' && (
          <label className="mt-4 flex items-center gap-2 text-sm">
            做了
            <input
              type="number"
              inputMode="numeric"
              min={0}
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
              className="w-20 rounded-xl border border-stone-300 bg-transparent px-3 py-2 text-center dark:border-stone-700"
            />
            分鐘（選填）
          </label>
        )}
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="備註（選填）"
          className="mt-3 w-full rounded-xl border border-stone-300 bg-transparent px-3 py-2.5 text-sm dark:border-stone-700"
        />

        <div className="mt-4 grid grid-cols-3 gap-2">
          {options.map(([status, label]) => (
            <button
              key={status}
              onClick={() => save(status)}
              className={`rounded-2xl py-3 text-sm font-medium ${
                log?.status === status
                  ? 'bg-teal-700 text-white'
                  : 'border border-stone-300 dark:border-stone-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="mt-3 flex gap-3">
          {log && (
            <button
              onClick={async () => {
                await clearLog(habit.id, date);
                onClose();
              }}
              className="flex-1 rounded-2xl py-3 text-sm text-rose-700 dark:text-rose-400"
            >
              清除這天的紀錄
            </button>
          )}
          <button onClick={onClose} className="flex-1 rounded-2xl py-3 text-sm text-stone-500">
            取消
          </button>
        </div>
      </div>
    </div>
  );
}
