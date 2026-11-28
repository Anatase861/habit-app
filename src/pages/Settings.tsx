// 設定（之後的階段會補上隱私模式、備份、提醒等）
export default function SettingsPage() {
  return (
    <div className="space-y-3 pt-2">
      <h1 className="text-2xl font-bold">設定</h1>
      <p className="rounded-3xl bg-white p-5 text-sm text-stone-500 shadow-sm dark:bg-stone-900 dark:text-stone-400">
        隱私模式目前預設開啟，想戒除的習慣會顯示代稱。開關、備份、提醒等功能會在之後的階段加入。
      </p>
      <p className="px-1 text-xs text-stone-400">習慣小舖依據《原子習慣》的方法設計，資料只存在這台裝置上。</p>
    </div>
  );
}
