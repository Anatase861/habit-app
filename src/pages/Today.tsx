// 今天（首頁）
import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/schema';
import { clearLog, setLog } from '../db/actions';
import { loadDefaults } from '../db/seed';
import HabitCard from '../components/HabitCard';
import SlipSheet from '../components/SlipSheet';
import UrgeButton from '../components/UrgeButton';
import InstallHint from '../components/InstallHint';
import { Link } from 'react-router-dom';
import { needsBackupReminder } from '../lib/backup';
import LevelHintBanner from '../components/LevelHintBanner';
import { dayOfWeek, weekStartOf } from '../lib/dates';
import { displayName, useSettings, useToday } from '../hooks';
import { formatDateLabel, toTaipeiDate } from '../lib/dates';
import { currentStreak, missLevel, type MissLevel } from '../lib/streaks';
import { identityShort, votesByIdentity } from '../lib/votes';
import { tipForDate } from '../lib/tips';
import type { Habit, HabitLog } from '../types';

export default function Today() {
  const today = useToday();
  const settings = useSettings();
  const habits = useLiveQuery(() => db.habits.toArray().then((hs) => hs.filter((h) => !h.archived)));
  const logs = useLiveQuery(() => db.logs.toArray());
  const identities = useLiveQuery(() => db.identities.toArray());
  const thisWeekReview = useLiveQuery(
    () => db.reviews.where('weekStart').equals(weekStartOf(today)).first().then((r) => r ?? null),
    [today],
  );
  const [slipHabit, setSlipHabit] = useState<Habit | null>(null);
  const [loading, setLoading] = useState(false);

  if (!habits || !logs || !identities) return null;

  const logsOf = (id: string) => logs.filter((l) => l.habitId === id);
  const todayLogOf = (id: string): HabitLog | undefined =>
    logs.find((l) => l.habitId === id && l.date === today);

  const levels = new Map<string, MissLevel>();
  for (const h of habits) {
    if (h.kind === 'break') continue;
    levels.set(h.id, missLevel(logsOf(h.id), today, toTaipeiDate(new Date(h.createdAt))));
  }
  const warnings = habits.filter((h) => (levels.get(h.id) ?? 'ok') !== 'ok');
  // 紅色提醒的習慣排最上面，其餘依 建立 → 工作 → 戒除、建立時間排序
  const KIND_ORDER = { build: 0, work: 1, break: 2 } as const;
  const rank = (h: Habit) => (levels.get(h.id) === 'red' ? 0 : 1);
  const sorted = [...habits].sort(
    (a, b) =>
      rank(a) - rank(b) ||
      KIND_ORDER[a.kind] - KIND_ORDER[b.kind] ||
      a.createdAt.localeCompare(b.createdAt),
  );

  const firstUseAt = habits.reduce<string | undefined>(
    (min, h) => (!min || h.createdAt < min ? h.createdAt : min),
    undefined,
  );
  const backupDue = needsBackupReminder(settings.lastBackupAt, firstUseAt, new Date());

  const votes = votesByIdentity(habits, logs, today);
  const voteLines = identities
    .map((i) => ({ statement: i.statement, count: votes.get(i.id) ?? 0 }))
    .filter((v) => v.count > 0);

  return (
    <div className={`space-y-4 ${habits.length > 0 ? 'pb-16' : ''}`}>
      <header className="pt-2">
        <p className="text-sm text-stone-500 dark:text-stone-400">{formatDateLabel(today)}</p>
        <h1 className="text-2xl font-bold">今天</h1>
        <p className="mt-2 rounded-2xl bg-teal-50 px-4 py-3 text-sm text-teal-900 dark:bg-teal-950 dark:text-teal-200">
          💡 {tipForDate(today)}
        </p>
      </header>

      <InstallHint />

      {backupDue && (
        <Link
          to="/settings"
          className="block rounded-2xl bg-stone-200/70 px-4 py-3 text-sm text-stone-700 dark:bg-stone-800 dark:text-stone-300"
        >
          💾 已經超過兩週沒備份了，有空到設定頁匯出一份吧 →
        </Link>
      )}

      {habits.length > 0 && dayOfWeek(today) === 0 && thisWeekReview === null && (
        <Link
          to="/review"
          className="block rounded-3xl bg-violet-50 p-4 text-violet-950 ring-1 ring-violet-200 dark:bg-violet-950 dark:text-violet-100 dark:ring-violet-900"
        >
          <p className="font-semibold">📝 今天是週日，做個每週回顧吧</p>
          <p className="mt-1 text-sm">回答四個問題，大概五分鐘，看看哪裡順、哪裡卡。 →</p>
        </Link>
      )}

      {warnings.map((h) => {
        const red = levels.get(h.id) === 'red';
        return (
          <section
            key={h.id}
            className={`rounded-3xl p-4 ${
              red
                ? 'bg-red-50 text-red-900 ring-1 ring-red-200 dark:bg-red-950 dark:text-red-100 dark:ring-red-900'
                : 'bg-amber-50 text-amber-900 ring-1 ring-amber-200 dark:bg-amber-950 dark:text-amber-100 dark:ring-amber-900'
            }`}
          >
            <p className="font-semibold">
              {red ? `「${displayName(h, settings)}」已經兩天沒做了` : `「${displayName(h, settings)}」昨天漏了`}
            </p>
            <p className="mt-1 text-sm">
              {red ? '今天先做兩分鐘就好，重新出現最重要。' : '今天做兩分鐘版本也好，別讓它漏第二次。'}
            </p>
            {h.twoMinuteVersion && <p className="mt-1 text-sm font-medium">兩分鐘版本：{h.twoMinuteVersion}</p>}
            {red && (
              <button
                onClick={() => setLog(h.id, today, 'two_min')}
                className="mt-3 w-full rounded-2xl bg-red-700 py-3 font-semibold text-white"
              >
                我做了兩分鐘
              </button>
            )}
          </section>
        );
      })}

      {habits.length === 0 ? (
        <section className="rounded-3xl bg-white p-6 text-center shadow-sm dark:bg-stone-900">
          <p className="text-lg font-semibold">還沒有任何習慣</p>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
            先載入預設的四個習慣：學日文、兩個想戒掉的習慣、面對拖延。之後都可以修改。
          </p>
          <button
            disabled={loading}
            onClick={async () => {
              setLoading(true);
              await loadDefaults();
              setLoading(false);
            }}
            className="mt-4 w-full rounded-2xl bg-teal-700 py-3.5 font-semibold text-white disabled:opacity-50"
          >
            載入預設習慣
          </button>
        </section>
      ) : (
        <div className="space-y-3">
          {sorted.map((h) => (
            <HabitCard
              key={h.id}
              habit={h}
              name={displayName(h, settings)}
              todayLog={todayLogOf(h.id)}
              streak={currentStreak(h.kind, logsOf(h.id), today)}
              onLog={(status, extra) => setLog(h.id, today, status, extra)}
              onSlip={() => setSlipHabit(h)}
              onClear={() => clearLog(h.id, today)}
            >
              <LevelHintBanner habit={h} logs={logsOf(h.id)} today={today} />
            </HabitCard>
          ))}
        </div>
      )}

      {voteLines.length > 0 && (
        <section className="rounded-3xl bg-white p-4 text-sm shadow-sm dark:bg-stone-900">
          {voteLines.map((v) => (
            <p key={v.statement} className="py-0.5">
              🗳️ 今天你替「{identityShort(v.statement)}」投了 <b>{v.count}</b> 票
            </p>
          ))}
        </section>
      )}

      {habits.length > 0 && (
        <UrgeButton
          habits={habits}
          todayLogs={logs.filter((l) => l.date === today)}
          today={today}
          nameOf={(h) => displayName(h, settings)}
        />
      )}

      {slipHabit && (
        <SlipSheet
          title={displayName(slipHabit, settings)}
          onCancel={() => setSlipHabit(null)}
          onSave={async (note) => {
            await setLog(slipHabit.id, today, 'slipped', { note });
            setSlipHabit(null);
          }}
        />
      )}
    </div>
  );
}
