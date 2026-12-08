// 行事曆提醒：調整每個習慣的提醒時間、產生 .ics、匯入教學
import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/schema';
import { displayName, useSettings, useToday } from '../hooks';
import { buildIcs, remindable } from '../lib/ics';
import { isStandalone, openCalendarFile } from '../lib/platform';

const IPHONE_STEPS = [
  '用 Safari 打開習慣小舖的網址（從主畫面圖示打開的話，這一步可能沒反應）',
  '按下面的「產生提醒檔」',
  '畫面會跳出行事曆的視窗，按「全部加入」',
  '選要放進哪個行事曆（例如「個人」），按「完成」',
  '打開 iPhone 的「行事曆」App，確認每天的時間出現提醒',
];

const ANDROID_STEPS = [
  '在電腦打開習慣小舖的網址，按「產生提醒檔」，存下 habit-reminders.ics',
  '在電腦打開 calendar.google.com，登入和手機相同的 Google 帳號',
  '點右上角齒輪「設定」，左邊選「匯入與匯出」',
  '選剛剛的檔案，按「匯入」',
  '手機上的 Google 日曆會自動同步出現提醒',
];

export default function ReminderSection({ compact = false }: { compact?: boolean }) {
  const today = useToday();
  const settings = useSettings();
  const habits = useLiveQuery(() => db.habits.toArray()) ?? [];
  const [tab, setTab] = useState<'iphone' | 'android'>('iphone');
  const [done, setDone] = useState(false);

  const active = habits.filter((h) => !h.archived && h.kind !== 'break');
  const count = remindable(habits).length;

  const generate = () => {
    const ics = buildIcs(habits, { privacyMode: settings.privacyMode, startDate: today });
    openCalendarFile(ics, 'habit-reminders.ics');
    setDone(true);
  };

  return (
    <div className="space-y-4">
      {active.length > 0 ? (
        <ul className="divide-y divide-stone-100 rounded-2xl bg-stone-50 dark:divide-stone-800 dark:bg-stone-950">
          {active.map((h) => (
            <li key={h.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
              <span className="min-w-0 truncate text-sm">{displayName(h, settings)}</span>
              <span className="flex shrink-0 items-center gap-2">
                <input
                  type="time"
                  value={h.reminderTime ?? ''}
                  onChange={(e) => db.habits.update(h.id, { reminderTime: e.target.value || undefined })}
                  className="rounded-xl border border-stone-300 bg-white px-2 py-1.5 text-sm dark:border-stone-700 dark:bg-stone-900"
                  aria-label={`${displayName(h, settings)} 的提醒時間`}
                />
                {h.reminderTime && (
                  <button
                    onClick={() => db.habits.update(h.id, { reminderTime: undefined })}
                    className="text-xs text-stone-400"
                  >
                    不提醒
                  </button>
                )}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-stone-500 dark:text-stone-400">還沒有需要提醒的習慣。</p>
      )}

      <button
        onClick={generate}
        disabled={count === 0}
        className="w-full rounded-2xl bg-teal-700 py-3.5 font-semibold text-white disabled:opacity-40"
      >
        產生提醒檔（{count} 個每日提醒）
      </button>
      {done && (
        <p className="text-sm text-teal-700 dark:text-teal-400">
          {isStandalone()
            ? '如果沒有跳出行事曆視窗，請改用 Safari 打開網址，再按一次。'
            : '提醒檔已產生，照下面的步驟加入行事曆。'}
        </p>
      )}

      <div>
        <div className="flex rounded-full bg-stone-100 p-0.5 text-sm dark:bg-stone-800">
          {(['iphone', 'android'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 rounded-full py-1.5 ${tab === t ? 'bg-white font-medium shadow-sm dark:bg-stone-700' : 'text-stone-500'}`}
            >
              {t === 'iphone' ? 'iPhone' : 'Android'}
            </button>
          ))}
        </div>
        <ol className="mt-3 space-y-2">
          {(tab === 'iphone' ? IPHONE_STEPS : ANDROID_STEPS).map((s, i) => (
            <li key={s} className="flex gap-3 text-sm">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-100 text-xs font-bold text-teal-800 dark:bg-teal-900 dark:text-teal-200">
                {i + 1}
              </span>
              <span className="pt-0.5">{s}</span>
            </li>
          ))}
        </ol>
      </div>

      {!compact && (
        <p className="text-xs text-stone-400">
          之後改了提醒時間，要先到行事曆刪掉舊的提醒（點事件 → 刪除事件 → 刪除所有未來的事件），再重新產生一次。
        </p>
      )}
    </div>
  );
}
