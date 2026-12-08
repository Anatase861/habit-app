// 今天頁的習慣卡片
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { Habit, HabitLog, LogStatus } from '../types';

interface Props {
  habit: Habit;
  name: string;
  todayLog?: HabitLog;
  streak: number;
  onLog: (status: LogStatus, extra?: Pick<HabitLog, 'minutes' | 'note'>) => void;
  onSlip: () => void;
  onClear: () => void;
  /** 卡片標題下方的額外內容，例如升級提示 */
  children?: ReactNode;
}

const KIND_LABEL = { build: '建立', break: '戒除', work: '工作' } as const;
const KIND_COLOR = {
  build: 'bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300',
  break: 'bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300',
  work: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
} as const;

const DONE_TEXT: Record<LogStatus, string> = {
  done: '今天完成了',
  two_min: '今天做了兩分鐘版本',
  resisted: '今天有忍住',
  slipped: '今天沒忍住，有記下來就很好',
  skipped: '今天刻意跳過',
};

export default function HabitCard({ habit, name, todayLog, streak, onLog, onSlip, onClear, children }: Props) {
  const [minutes, setMinutes] = useState('');
  const [avoid, setAvoid] = useState('');
  const isBreak = habit.kind === 'break';

  const streakText = streak > 0 ? (isBreak ? `連續忍住 ${streak} 天` : `連續 ${streak} 天`) : '';

  return (
    <article className="rounded-3xl bg-white p-4 shadow-sm dark:bg-stone-900">
      <header className="flex items-start justify-between gap-3">
        <div>
          <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${KIND_COLOR[habit.kind]}`}>
            {KIND_LABEL[habit.kind]}
          </span>
          <h3 className="mt-1.5 text-lg font-semibold">
            <Link to={`/habits/${habit.id}`}>{name} <span className="text-sm font-normal text-stone-400">›</span></Link>
          </h3>
          {!isBreak && habit.currentLevel && (
            <p className="text-sm text-stone-500 dark:text-stone-400">目前版本：{habit.currentLevel}</p>
          )}
        </div>
        {streakText && (
          <span className="shrink-0 rounded-full bg-orange-50 px-2.5 py-1 text-sm font-medium text-orange-700 dark:bg-orange-950 dark:text-orange-300">
            🔥 {streakText}
          </span>
        )}
      </header>

      {children}

      {todayLog ? (
        <div className="mt-4 flex items-center justify-between rounded-2xl bg-stone-50 px-4 py-3 dark:bg-stone-800">
          <div>
            <p className={`font-medium ${todayLog.status === 'slipped' ? 'text-stone-600 dark:text-stone-300' : 'text-teal-700 dark:text-teal-400'}`}>
              {todayLog.status !== 'slipped' && todayLog.status !== 'skipped' && '✓ '}
              {DONE_TEXT[todayLog.status]}
              {todayLog.minutes ? `（${todayLog.minutes} 分鐘）` : ''}
            </p>
            {todayLog.note && <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">{todayLog.note}</p>}
          </div>
          <button onClick={onClear} className="shrink-0 px-2 py-1 text-sm text-stone-500 underline dark:text-stone-400">
            復原
          </button>
        </div>
      ) : isBreak ? (
        <div className="mt-4 flex gap-3">
          <button
            onClick={() => onLog('resisted')}
            className="flex-[2] rounded-2xl bg-teal-700 py-3.5 font-semibold text-white active:bg-teal-800"
          >
            今天有忍住
          </button>
          <button
            onClick={onSlip}
            className="flex-1 rounded-2xl border border-stone-300 py-3.5 text-stone-700 dark:border-stone-700 dark:text-stone-300"
          >
            沒忍住
          </button>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {habit.kind === 'build' && (
            <label className="flex items-center gap-2 text-sm text-stone-600 dark:text-stone-300">
              今天做了
              <input
                type="number"
                inputMode="numeric"
                min={0}
                value={minutes}
                onChange={(e) => setMinutes(e.target.value)}
                placeholder="0"
                className="w-20 rounded-xl border border-stone-300 bg-transparent px-3 py-2 text-center dark:border-stone-700"
              />
              分鐘（選填）
            </label>
          )}
          {habit.kind === 'work' && (
            <input
              value={avoid}
              onChange={(e) => setAvoid(e.target.value)}
              placeholder="今天最想逃避的事是什麼？（選填）"
              className="w-full rounded-xl border border-stone-300 bg-transparent px-3 py-2.5 text-sm dark:border-stone-700"
            />
          )}
          <button
            onClick={() =>
              onLog('done', {
                minutes: minutes ? Number(minutes) : undefined,
                note: avoid.trim() ? `最想逃避：${avoid.trim()}` : undefined,
              })
            }
            className="w-full rounded-2xl bg-teal-700 py-3.5 text-lg font-semibold text-white active:bg-teal-800"
          >
            {habit.kind === 'work' ? '有動手了' : '完成'}
          </button>
          <div className="flex items-center justify-between">
            <button
              onClick={() =>
                onLog('two_min', { note: avoid.trim() ? `最想逃避：${avoid.trim()}` : undefined })
              }
              className="rounded-xl border border-teal-700 px-3 py-2 text-sm text-teal-800 dark:border-teal-500 dark:text-teal-300"
            >
              只做兩分鐘
            </button>
            <button onClick={() => onLog('skipped')} className="px-2 py-2 text-sm text-stone-500 dark:text-stone-400">
              今天跳過（生病、出國等）
            </button>
          </div>
          {habit.twoMinuteVersion && (
            <p className="text-xs text-stone-500 dark:text-stone-400">兩分鐘版本：{habit.twoMinuteVersion}</p>
          )}
        </div>
      )}
    </article>
  );
}
