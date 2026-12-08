// 設定
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { db } from '../db/schema';
import { updateSettings } from '../db/actions';
import { useSettings } from '../hooks';
import BackupSection from '../components/BackupSection';
import PromptTemplateSection from '../components/PromptTemplateSection';
import PinSection from '../components/PinSection';
import ReminderSection from '../components/ReminderSection';
import ScorecardEditor from '../components/ScorecardEditor';
import IdentityEditor from '../components/IdentityEditor';

export default function SettingsPage() {
  const settings = useSettings();

  return (
    <div className="space-y-4 pt-2">
      <h1 className="text-2xl font-bold">設定</h1>

      <section className="rounded-3xl bg-white p-4 shadow-sm dark:bg-stone-900">
        <label className="flex items-center justify-between gap-4">
          <span>
            <span className="block font-medium">隱私模式</span>
            <span className="mt-0.5 block text-sm text-stone-500 dark:text-stone-400">
              開啟後，有設定代稱的習慣只顯示代稱，行事曆提醒和給 Claude 的分析文字也會用代稱。
            </span>
          </span>
          <Toggle on={settings.privacyMode} onChange={(v) => updateSettings({ privacyMode: v })} label="隱私模式" />
        </label>
      </section>

      <PinSection hasPin={Boolean(settings.pinLock)} />

      <nav className="divide-y divide-stone-100 overflow-hidden rounded-3xl bg-white shadow-sm dark:divide-stone-800 dark:bg-stone-900">
        <NavRow to="/settings/reminders" title="行事曆提醒" sub="產生每天的提醒，加進手機行事曆" />
        <NavRow to="/settings/identities" title="我想成為的人" sub="管理身分" />
        <NavRow to="/settings/scorecard" title="習慣計分卡" sub="盤點平常一天的習慣" />
        <NavRow to="/welcome" title="重新看一次引導" sub="首次使用的五個步驟" />
      </nav>

      <BackupSection lastBackupAt={settings.lastBackupAt} />

      <PromptTemplateSection key={settings.claudePromptTemplate ?? 'default'} template={settings.claudePromptTemplate} />

      <DangerZone />

      <section className="rounded-3xl bg-white p-4 text-sm shadow-sm dark:bg-stone-900">
        <p className="font-medium">關於習慣小舖</p>
        <p className="mt-1 text-stone-500 dark:text-stone-400">
          依照 James Clear《原子習慣》的方法設計：讓提示顯而易見、讓習慣有吸引力、讓行動輕而易舉、讓獎賞令人滿足；想戒掉的習慣就反過來做。
        </p>
        <p className="mt-2 text-stone-500 dark:text-stone-400">
          所有資料只存在這台裝置上，不會上傳到任何地方。沒有帳號、沒有廣告、沒有追蹤。
        </p>
      </section>
    </div>
  );
}

/** 設定裡的子頁面，例如提醒、身分、計分卡 */
export function SettingsSubPage({ kind }: { kind: 'reminders' | 'identities' | 'scorecard' }) {
  const navigate = useNavigate();
  const title = { reminders: '行事曆提醒', identities: '我想成為的人', scorecard: '習慣計分卡' }[kind];
  return (
    <div className="space-y-4 pt-2">
      <button onClick={() => navigate('/settings')} className="py-2 pr-4 text-sm text-stone-500 dark:text-stone-400">
        ‹ 設定
      </button>
      <h1 className="text-2xl font-bold">{title}</h1>
      {kind === 'reminders' && (
        <>
          <p className="text-sm text-stone-500 dark:text-stone-400">
            App 沒辦法自己推播通知，所以改用手機內建的行事曆來提醒你，完全免費。
          </p>
          <ReminderSection />
        </>
      )}
      {kind === 'identities' && <IdentityEditor />}
      {kind === 'scorecard' && <ScorecardEditor />}
    </div>
  );
}

function NavRow({ to, title, sub }: { to: string; title: string; sub: string }) {
  return (
    <Link to={to} className="flex items-center justify-between px-4 py-3.5">
      <span>
        <span className="block font-medium">{title}</span>
        <span className="text-sm text-stone-500 dark:text-stone-400">{sub}</span>
      </span>
      <span className="text-stone-400">›</span>
    </Link>
  );
}

const CONFIRM_PHRASE = '確認刪除';

function DangerZone() {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const navigate = useNavigate();

  const wipe = async () => {
    await db.transaction('rw', [db.identities, db.habits, db.logs, db.scorecard, db.reviews, db.settings], async () => {
      await Promise.all([
        db.identities.clear(),
        db.habits.clear(),
        db.logs.clear(),
        db.scorecard.clear(),
        db.reviews.clear(),
        db.settings.clear(),
      ]);
    });
    try {
      localStorage.clear();
    } catch {
      // 忽略
    }
    navigate('/welcome', { replace: true });
  };

  return (
    <section className="rounded-3xl bg-white p-4 shadow-sm dark:bg-stone-900">
      {open ? (
        <>
          <p className="font-medium text-rose-700 dark:text-rose-400">清除所有資料</p>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
            習慣、打卡紀錄、回顧、設定都會被刪除，而且無法復原。建議先匯出備份。確定的話，請輸入「{CONFIRM_PHRASE}」。
          </p>
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={CONFIRM_PHRASE}
            className="mt-3 w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 dark:border-stone-700 dark:bg-stone-900"
          />
          <div className="mt-3 flex gap-3">
            <button onClick={() => setOpen(false)} className="flex-1 rounded-2xl border border-stone-300 py-2.5 text-sm dark:border-stone-700">
              取消
            </button>
            <button
              disabled={text.trim() !== CONFIRM_PHRASE}
              onClick={wipe}
              className="flex-1 rounded-2xl bg-rose-600 py-2.5 text-sm font-semibold text-white disabled:opacity-40"
            >
              永久刪除
            </button>
          </div>
        </>
      ) : (
        <button onClick={() => setOpen(true)} className="w-full text-left text-sm text-rose-700 dark:text-rose-400">
          清除所有資料…
        </button>
      )}
    </section>
  );
}

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${on ? 'bg-teal-600' : 'bg-stone-300 dark:bg-stone-700'}`}
    >
      <span
        className={`absolute top-1 left-1 h-6 w-6 rounded-full bg-white shadow transition-transform ${on ? 'translate-x-6' : ''}`}
      />
    </button>
  );
}

