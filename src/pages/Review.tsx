// 回顧：每週回顧、身分票數、交給 Claude 分析、歷史回顧
import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/schema';
import { uid } from '../db/actions';
import ClaudeShare from '../components/ClaudeShare';
import { displayName, useSettings, useToday } from '../hooks';
import { addDays, formatShort, weekStartOf } from '../lib/dates';
import { REVIEW_QUESTIONS } from '../lib/review';
import { isSuccess } from '../lib/streaks';
import { identityShort, votesByIdentity } from '../lib/votes';

export default function Review() {
  const today = useToday();
  const settings = useSettings();
  const thisWeek = weekStartOf(today);
  const [week, setWeek] = useState(thisWeek);
  const habits = useLiveQuery(() => db.habits.toArray().then((hs) => hs.filter((h) => !h.archived)));
  const logs = useLiveQuery(() => db.logs.toArray());
  const identities = useLiveQuery(() => db.identities.toArray());
  const reviews = useLiveQuery(() => db.reviews.orderBy('weekStart').reverse().toArray());

  const current = reviews?.find((r) => r.weekStart === week);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);

  // 切換週次或讀到已存的回顧時，把答案放進表單
  const currentId = current?.id;
  useEffect(() => {
    setAnswers(current?.answers ?? {});
  }, [week, currentId]);
  useEffect(() => setSaved(false), [week]);

  if (!habits || !logs || !identities || !reviews) return null;

  const weekEnd = addDays(week, 6);
  const weekLogs = logs.filter((l) => l.date >= week && l.date <= weekEnd);
  const totalVotes = votesByIdentity(habits, logs);

  const save = async () => {
    await db.reviews.put({
      id: current?.id ?? uid(),
      weekStart: week,
      answers,
      createdAt: current?.createdAt ?? new Date().toISOString(),
    });
    setSaved(true);
  };

  const history = reviews.filter((r) => r.weekStart !== week);

  return (
    <div className="space-y-4 pt-2">
      <h1 className="text-2xl font-bold">回顧</h1>

      <section className="rounded-3xl bg-white p-4 shadow-sm dark:bg-stone-900">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">每週回顧</h2>
          <div className="flex rounded-full bg-stone-100 p-0.5 text-sm dark:bg-stone-800">
            {[addDays(thisWeek, -7), thisWeek].map((w) => (
              <button
                key={w}
                onClick={() => setWeek(w)}
                className={`rounded-full px-3 py-1 ${week === w ? 'bg-white shadow-sm dark:bg-stone-700' : 'text-stone-500'}`}
              >
                {w === thisWeek ? '這週' : '上週'}
              </button>
            ))}
          </div>
        </div>
        <p className="mt-1 text-xs text-stone-400">
          {formatShort(week)} ～ {formatShort(weekEnd)}
        </p>

        {habits.length > 0 && (
          <ul className="mt-3 space-y-1 rounded-2xl bg-stone-50 p-3 text-sm dark:bg-stone-950">
            {habits.map((h) => {
              const hl = weekLogs.filter((l) => l.habitId === h.id);
              const ok = hl.filter((l) => isSuccess(h.kind, l.status)).length;
              const slipped = hl.filter((l) => l.status === 'slipped').length;
              return (
                <li key={h.id} className="flex justify-between gap-2">
                  <span>{displayName(h, settings)}</span>
                  <span className="shrink-0 text-stone-500 dark:text-stone-400">
                    {h.kind === 'break' ? `忍住 ${ok} 天・沒忍住 ${slipped} 天` : `做到 ${ok} 天`}
                  </span>
                </li>
              );
            })}
          </ul>
        )}

        <div className="mt-4 space-y-4">
          {REVIEW_QUESTIONS.map((q) => (
            <label key={q.key} className="block">
              <span className="text-sm font-medium">{q.question}</span>
              <textarea
                rows={2}
                value={answers[q.key] ?? ''}
                onChange={(e) => {
                  setAnswers({ ...answers, [q.key]: e.target.value });
                  setSaved(false);
                }}
                placeholder={q.hint}
                className="mt-1.5 w-full rounded-2xl border border-stone-300 bg-white px-3 py-2.5 text-sm dark:border-stone-700 dark:bg-stone-900"
              />
            </label>
          ))}
        </div>
        <button onClick={save} className="mt-3 w-full rounded-2xl bg-teal-700 py-3.5 font-semibold text-white">
          {saved ? '✓ 已儲存' : current ? '更新回顧' : '儲存回顧'}
        </button>
      </section>

      {identities.length > 0 && (
        <section className="rounded-3xl bg-white p-4 shadow-sm dark:bg-stone-900">
          <h2 className="font-semibold">身分投票</h2>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">每做到一次，就是替想成為的人投一票。</p>
          <ul className="mt-3 space-y-2">
            {identities.map((i) => (
              <li key={i.id} className="flex items-center justify-between gap-3">
                <span className="text-sm">{identityShort(i.statement)}</span>
                <span className="shrink-0 text-lg font-bold tabular-nums text-teal-700 dark:text-teal-400">
                  {totalVotes.get(i.id) ?? 0}
                  <span className="ml-0.5 text-xs font-normal text-stone-500">票</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <ClaudeShare today={today} settings={settings} />

      {history.length > 0 && (
        <section>
          <h2 className="mb-2 px-1 text-sm font-semibold text-stone-500 dark:text-stone-400">過去的回顧</h2>
          <div className="space-y-2">
            {history.map((r) => (
              <details key={r.id} className="rounded-2xl bg-white px-4 py-3 shadow-sm dark:bg-stone-900">
                <summary className="cursor-pointer text-sm font-medium">
                  {formatShort(r.weekStart)} ～ {formatShort(addDays(r.weekStart, 6))}
                </summary>
                <dl className="mt-2 space-y-2 text-sm">
                  {REVIEW_QUESTIONS.filter((q) => r.answers[q.key]?.trim()).map((q) => (
                    <div key={q.key}>
                      <dt className="text-stone-500 dark:text-stone-400">{q.question}</dt>
                      <dd className="whitespace-pre-wrap">{r.answers[q.key]}</dd>
                    </div>
                  ))}
                </dl>
              </details>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
