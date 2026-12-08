// 習慣詳細頁：連續天數、月曆、近 30 天完成率、版本比例、每週時數
import { useState, type ReactNode } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/schema';
import CalendarHeatmap from '../components/CalendarHeatmap';
import DaySheet from '../components/DaySheet';
import LevelHintBanner from '../components/LevelHintBanner';
import { displayName, useSettings, useToday } from '../hooks';
import { formatShort, toTaipeiDate } from '../lib/dates';
import { currentStreak, longestStreak } from '../lib/streaks';
import { completionRate, versionSplit, weeklyMinutes } from '../lib/stats';
import type { HabitLog } from '../types';

const KIND_LABEL = { build: '想建立的好習慣', break: '想戒除的習慣', work: '工作習慣' } as const;

export default function HabitDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const today = useToday();
  const settings = useSettings();
  // 找不到時回傳 null，和「還在讀取」的 undefined 分開
  const habit = useLiveQuery(() => db.habits.get(id ?? '').then((h) => h ?? null), [id]);
  const logs = useLiveQuery(() => db.logs.where('habitId').equals(id ?? '').toArray(), [id]);
  const [pickDay, setPickDay] = useState<string | null>(null);

  if (habit === undefined || !logs) return null;
  if (!habit) return <Navigate to="/habits" replace />;

  const createdDate = toTaipeiDate(new Date(habit.createdAt));
  const isBreak = habit.kind === 'break';
  const rate = completionRate(habit.kind, logs, today, createdDate);
  const split = versionSplit(logs);
  const notes = [...logs]
    .filter((l) => l.note && (isBreak ? l.status === 'slipped' : true))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 8);

  return (
    <div className="space-y-4 pt-2">
      <header className="flex items-center justify-between">
        <button onClick={() => navigate('/habits')} className="py-2 pr-4 text-sm text-stone-500 dark:text-stone-400">
          ‹ 習慣
        </button>
        <Link to={`/habits/${habit.id}/edit`} className="py-2 pl-4 text-sm font-medium text-teal-700 dark:text-teal-400">
          編輯
        </Link>
      </header>

      <section>
        <p className="text-sm text-stone-500 dark:text-stone-400">{KIND_LABEL[habit.kind]}</p>
        <h1 className="text-2xl font-bold">{displayName(habit, settings)}</h1>
        {!isBreak && habit.currentLevel && (
          <p className="mt-1 text-sm text-stone-600 dark:text-stone-300">
            目前版本：{habit.currentLevel}
            {habit.targetVersion && `　目標：${habit.targetVersion}`}
          </p>
        )}
        <LevelHintBanner habit={habit} logs={logs} today={today} />
      </section>

      <section className="grid grid-cols-3 gap-3">
        <Stat label={isBreak ? '連續忍住' : '目前連續'} value={`${currentStreak(habit.kind, logs, today)}`} unit="天" />
        <Stat label="最長連續" value={`${longestStreak(habit.kind, logs)}`} unit="天" />
        <Stat
          label="近 30 天"
          value={rate.rate === null ? '—' : `${Math.round(rate.rate * 100)}`}
          unit={rate.rate === null ? '' : '%'}
          sub={rate.total ? `${rate.success} / ${rate.total} 天` : '還沒有資料'}
        />
      </section>

      <Card>
        <CalendarHeatmap kind={habit.kind} logs={logs} today={today} createdDate={createdDate} onPickDay={setPickDay} />
      </Card>

      {!isBreak && split.done + split.twoMin > 0 && (
        <Card title="完整版本和兩分鐘版本">
          <SplitBar done={split.done} twoMin={split.twoMin} />
        </Card>
      )}

      {habit.kind === 'build' && <MinutesCard logs={logs} today={today} />}

      {notes.length > 0 && (
        <Card title={isBreak ? '沒忍住時的情境' : '備註'}>
          <ul className="space-y-2 text-sm">
            {notes.map((l) => (
              <li key={l.id} className="flex gap-3">
                <span className="w-10 shrink-0 text-stone-400">{formatShort(l.date)}</span>
                <span>{l.note}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card title="我的計畫">
        <dl className="space-y-2 text-sm">
          {isBreak ? (
            <>
              <Row k="觸發情境" v={habit.breakPlan?.trigger} />
              <Row k="背後的需求" v={habit.breakPlan?.underlyingNeed} />
              <Row k="替代行為" v={habit.breakPlan?.replacement?.split('\n').join('、')} />
            </>
          ) : (
            <>
              <Row
                k="執行意圖"
                v={
                  habit.implementationIntention &&
                  `${habit.implementationIntention.time}，在${habit.implementationIntention.location}，${habit.implementationIntention.behavior}`
                }
              />
              <Row k="習慣堆疊" v={habit.habitStack && `${habit.habitStack.after}之後，${habit.habitStack.then}`} />
              <Row k="誘惑綁定" v={habit.temptationBundle?.want} />
              <Row k="兩分鐘版本" v={habit.twoMinuteVersion} />
              <Row k="獎賞" v={habit.reward} />
            </>
          )}
        </dl>
      </Card>

      {pickDay && (
        <DaySheet
          habit={habit}
          date={pickDay}
          log={logs.find((l) => l.date === pickDay)}
          onClose={() => setPickDay(null)}
        />
      )}
    </div>
  );
}

function Card({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="rounded-3xl bg-white p-4 shadow-sm dark:bg-stone-900">
      {title && <h2 className="mb-3 text-sm font-semibold text-stone-500 dark:text-stone-400">{title}</h2>}
      {children}
    </section>
  );
}

function Stat({ label, value, unit, sub }: { label: string; value: string; unit: string; sub?: string }) {
  return (
    <div className="rounded-3xl bg-white p-3 text-center shadow-sm dark:bg-stone-900">
      <p className="text-xs text-stone-500 dark:text-stone-400">{label}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums">
        {value}
        <span className="ml-0.5 text-sm font-normal">{unit}</span>
      </p>
      {sub && <p className="text-[11px] text-stone-400">{sub}</p>}
    </div>
  );
}

function Row({ k, v }: { k: string; v?: string }) {
  if (!v) return null;
  return (
    <div className="flex gap-3">
      <dt className="w-20 shrink-0 text-stone-400">{k}</dt>
      <dd>{v}</dd>
    </div>
  );
}

function SplitBar({ done, twoMin }: { done: number; twoMin: number }) {
  const total = done + twoMin;
  const pct = Math.round((done / total) * 100);
  return (
    <div>
      <div className="flex h-4 overflow-hidden rounded-full bg-teal-200 dark:bg-teal-800">
        <div className="bg-teal-600" style={{ width: `${pct}%` }} />
      </div>
      <div className="mt-2 flex justify-between text-sm">
        <span>完整 {done} 次（{pct}%）</span>
        <span className="text-stone-500 dark:text-stone-400">
          兩分鐘 {twoMin} 次（{100 - pct}%）
        </span>
      </div>
    </div>
  );
}

function MinutesCard({ logs, today }: { logs: HabitLog[]; today: string }) {
  const weeks = weeklyMinutes(logs, today, 8);
  const max = Math.max(60, ...weeks.map((w) => w.minutes));
  const thisWeek = weeks[weeks.length - 1].minutes;
  if (weeks.every((w) => w.minutes === 0)) {
    return (
      <Card title="每週時數">
        <p className="text-sm text-stone-500 dark:text-stone-400">打卡時填上分鐘數，這裡就會畫出每週累積的時間。</p>
      </Card>
    );
  }
  const W = 320;
  const H = 120;
  const barW = W / weeks.length;
  return (
    <Card title="每週時數">
      <p className="mb-2 text-sm">
        這週累積 <b className="text-lg tabular-nums">{(thisWeek / 60).toFixed(1)}</b> 小時
      </p>
      <svg viewBox={`0 -14 ${W} ${H + 32}`} className="w-full" role="img" aria-label="最近八週每週學習時數">
        {weeks.map((w, i) => {
          const h = (w.minutes / max) * H;
          const last = i === weeks.length - 1;
          return (
            <g key={w.weekStart}>
              <rect
                x={i * barW + 6}
                y={H - h}
                width={barW - 12}
                height={Math.max(h, w.minutes ? 2 : 0)}
                rx={4}
                className={last ? 'fill-teal-600' : 'fill-teal-300 dark:fill-teal-700'}
              />
              {w.minutes > 0 && (
                <text x={i * barW + barW / 2} y={H - h - 4} textAnchor="middle" className="fill-stone-500 text-[10px]">
                  {(w.minutes / 60).toFixed(1)}
                </text>
              )}
              <text x={i * barW + barW / 2} y={H + 14} textAnchor="middle" className="fill-stone-400 text-[10px]">
                {formatShort(w.weekStart)}
              </text>
            </g>
          );
        })}
      </svg>
      <p className="text-xs text-stone-400">每根柱子是一週（從週一算），單位是小時。</p>
    </Card>
  );
}
