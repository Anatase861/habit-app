// 設定（之後的階段會補上提醒、PIN 鎖等）
import { updateSettings } from '../db/actions';
import { useSettings } from '../hooks';
import BackupSection from '../components/BackupSection';
import PromptTemplateSection from '../components/PromptTemplateSection';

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
              開啟後，有設定代稱的習慣在畫面上只顯示代稱。之後的行事曆提醒和給 Claude 的分析文字也會用代稱。
            </span>
          </span>
          <Toggle
            on={settings.privacyMode}
            onChange={(v) => updateSettings({ privacyMode: v })}
            label="隱私模式"
          />
        </label>
        <p className="mt-3 text-xs text-stone-400">代稱可以在「習慣」頁點進該習慣，最後一步修改。</p>
      </section>

      <BackupSection lastBackupAt={settings.lastBackupAt} />

      <PromptTemplateSection key={settings.claudePromptTemplate ?? 'default'} template={settings.claudePromptTemplate} />

      <p className="rounded-3xl bg-white p-4 text-sm text-stone-500 shadow-sm dark:bg-stone-900 dark:text-stone-400">
        行事曆提醒、PIN 鎖等功能會在之後的階段加入。
      </p>
      <p className="px-1 text-xs text-stone-400">習慣小舖依據《原子習慣》的方法設計，資料只存在這台裝置上。</p>
    </div>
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
