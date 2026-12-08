// 首次使用引導：歡迎 → 身分 → 計分卡 → 預設習慣 → 提醒，每一步都可以略過
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/schema';
import { uid, updateSettings } from '../db/actions';
import { buildDefaultData } from '../db/seed';
import IdentityEditor from '../components/IdentityEditor';
import ScorecardEditor from '../components/ScorecardEditor';
import ReminderSection from '../components/ReminderSection';
import { isIOS, isStandalone } from '../lib/platform';
import type { Habit } from '../types';

const KIND_LABEL = { build: '建立', break: '戒除', work: '工作' } as const;
const STEPS = ['歡迎', '我想成為的人', '習慣計分卡', '載入預設習慣', '設定提醒'];

export default function Onboarding() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const existingCount = useLiveQuery(() => db.habits.count()) ?? 0;
  const [defaults] = useState(() => buildDefaultData());
  const [picked, setPicked] = useState<Record<string, boolean> | null>(null);
  const [names, setNames] = useState<Record<string, string>>({});
  const [loaded, setLoaded] = useState(false);

  // 第一次使用時預設全選；已經有習慣（從設定重新進來）就預設不選，避免重複
  const selection = picked ?? Object.fromEntries(defaults.habits.map((h) => [h.id, existingCount === 0]));

  const finish = async () => {
    await updateSettings({ onboardingDone: true });
    navigate('/', { replace: true });
  };

  const loadPicked = async () => {
    if (loaded) return;
    const chosen = defaults.habits.filter((h) => selection[h.id]);
    if (chosen.length) {
      await db.transaction('rw', db.identities, db.habits, async () => {
        const current = await db.identities.toArray();
        const idMap = new Map<string, string>();
        for (const seedIdentity of defaults.identities) {
          if (!chosen.some((h) => h.identityId === seedIdentity.id)) continue;
          // 第二步已經寫過同樣的身分就沿用
          const same = current.find((i) => i.statement === seedIdentity.statement);
          if (same) idMap.set(seedIdentity.id, same.id);
          else {
            const id = uid();
            await db.identities.add({ ...seedIdentity, id });
            idMap.set(seedIdentity.id, id);
          }
        }
        const now = new Date().toISOString();
        const toAdd: Habit[] = chosen.map((h) => ({
          ...h,
          id: uid(),
          name: names[h.id]?.trim() || h.name,
          identityId: h.identityId ? idMap.get(h.identityId) : undefined,
          createdAt: now,
        }));
        await db.habits.bulkAdd(toAdd);
      });
    }
    setLoaded(true);
  };

  const next = async () => {
    if (step === 3) await loadPicked();
    if (step === STEPS.length - 1) return finish();
    setStep(step + 1);
  };

  return (
    <div className="flex min-h-[calc(100dvh-2rem)] flex-col pt-2">
      <header className="flex items-center justify-between">
        <span className="text-sm text-stone-500 dark:text-stone-400">
          {step + 1} / {STEPS.length}　{STEPS[step]}
        </span>
        <button onClick={finish} className="py-2 pl-4 text-sm text-stone-500 dark:text-stone-400">
          跳過引導
        </button>
      </header>
      <div className="mt-2 flex gap-1.5">
        {STEPS.map((s, i) => (
          <span key={s} className={`h-1.5 flex-1 rounded-full ${i <= step ? 'bg-teal-600' : 'bg-stone-200 dark:bg-stone-800'}`} />
        ))}
      </div>

      <section key={step} className="mt-6 flex-1 space-y-4">
        {step === 0 && (
          <>
            <p className="text-5xl">🌱</p>
            <h1 className="text-2xl font-bold">歡迎來到習慣小舖</h1>
            <p className="text-stone-600 dark:text-stone-300">
              每天花幾秒鐘打卡，記下好習慣有沒有做、想戒的習慣有沒有忍住。重點是每天出現，做不到完整版本，就做兩分鐘版本。
            </p>
            <p className="text-stone-600 dark:text-stone-300">接下來四個小步驟，幫你把 App 設定好。每一步都可以先略過。</p>
            {!isStandalone() && (
              <div className="rounded-2xl bg-sky-50 p-4 text-sm text-sky-950 dark:bg-sky-950 dark:text-sky-100">
                <p className="font-semibold">📲 建議先加入主畫面</p>
                <p className="mt-1">
                  iPhone 的 Safari 可能會清掉一陣子沒打開的網站資料。加入主畫面之後比較不會被清掉，沒有網路也能打卡。
                </p>
                {isIOS() && (
                  <ol className="mt-2 list-decimal space-y-0.5 pl-5">
                    <li>點 Safari 下方的「分享」按鈕</li>
                    <li>往下滑，點「加入主畫面」</li>
                    <li>按「加入」，之後從主畫面圖示打開</li>
                  </ol>
                )}
              </div>
            )}
          </>
        )}

        {step === 1 && (
          <>
            <h1 className="text-xl font-bold">你想成為什麼樣的人？</h1>
            <IdentityEditor />
          </>
        )}

        {step === 2 && (
          <>
            <h1 className="text-xl font-bold">先看看你平常的一天</h1>
            <ScorecardEditor />
            <p className="text-xs text-stone-400">不想現在寫也沒關係，之後可以在設定裡補。</p>
          </>
        )}

        {step === 3 && (
          <>
            <h1 className="text-xl font-bold">要先載入哪些習慣？</h1>
            <p className="text-sm text-stone-500 dark:text-stone-400">
              這些是依你的目標準備好的習慣，可以先改名字，其他細節之後到「習慣」頁慢慢調整。
            </p>
            {existingCount > 0 && !loaded && (
              <p className="rounded-2xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-100">
                你已經有 {existingCount} 個習慣了，勾選的會再新增一份。
              </p>
            )}
            {loaded ? (
              <p className="rounded-2xl bg-teal-50 p-4 text-teal-900 dark:bg-teal-950 dark:text-teal-100">✓ 已經載入，可以進下一步了。</p>
            ) : (
              <ul className="space-y-2">
                {defaults.habits.map((h) => (
                  <li key={h.id} className="rounded-2xl bg-white p-3 shadow-sm dark:bg-stone-900">
                    <label className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={selection[h.id]}
                        onChange={(e) => setPicked({ ...selection, [h.id]: e.target.checked })}
                        className="h-5 w-5 accent-teal-600"
                      />
                      <span className="text-xs text-stone-500">{KIND_LABEL[h.kind]}</span>
                      <input
                        value={names[h.id] ?? h.name}
                        onChange={(e) => setNames({ ...names, [h.id]: e.target.value })}
                        className="min-w-0 flex-1 rounded-xl border border-transparent bg-stone-50 px-2 py-1.5 focus:border-teal-600 dark:bg-stone-950"
                        aria-label="習慣名稱"
                      />
                    </label>
                    <p className="mt-1 pl-8 text-xs text-stone-500 dark:text-stone-400">
                      {h.kind === 'break'
                        ? `代稱：${h.alias}（隱私模式時顯示）`
                        : `兩分鐘版本：${h.twoMinuteVersion}`}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}

        {step === 4 && (
          <>
            <h1 className="text-xl font-bold">讓手機提醒你</h1>
            <p className="text-sm text-stone-500 dark:text-stone-400">
              用手機內建的行事曆，每天準時提醒。可以先調整時間，再產生提醒檔。
            </p>
            <ReminderSection compact />
          </>
        )}
      </section>

      <footer className="sticky bottom-0 -mx-4 mt-6 border-t border-stone-200 bg-stone-100/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur dark:border-stone-800 dark:bg-stone-950/95">
        <div className="flex gap-3">
          {step > 0 && (
            <button onClick={() => setStep(step - 1)} className="flex-1 rounded-2xl border border-stone-300 py-3.5 dark:border-stone-700">
              上一步
            </button>
          )}
          <button onClick={next} className="flex-[2] rounded-2xl bg-teal-700 py-3.5 font-semibold text-white">
            {step === 0 ? '開始' : step === 3 && !loaded ? '載入並繼續' : step === STEPS.length - 1 ? '完成，開始使用' : '下一步'}
          </button>
        </div>
        {step > 0 && step < STEPS.length - 1 && (
          <button
            onClick={() => setStep(step + 1)}
            className="mt-2 w-full py-1.5 text-sm text-stone-500 dark:text-stone-400"
          >
            略過這一步
          </button>
        )}
      </footer>
    </div>
  );
}
