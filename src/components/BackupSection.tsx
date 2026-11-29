// 設定頁的備份區：匯出、匯入（先看摘要再確認覆蓋）
import { useRef, useState } from 'react';
import { db } from '../db/schema';
import { updateSettings } from '../db/actions';
import { backupFileName, exportAll, importAll, parseBackup, type BackupFile, type BackupSummary } from '../lib/backup';
import { toTaipeiDate } from '../lib/dates';
import { isIOS, saveFile } from '../lib/platform';

function formatTime(iso?: string): string {
  if (!iso) return '還沒備份過';
  return new Date(iso).toLocaleString('zh-TW', {
    timeZone: 'Asia/Taipei',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function BackupSection({ lastBackupAt }: { lastBackupAt?: string }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, setPending] = useState<{ backup: BackupFile; summary: BackupSummary } | null>(null);

  const doExport = async () => {
    setMessage(null);
    const now = new Date().toISOString();
    const backup = await exportAll(db, now);
    const saved = await saveFile(JSON.stringify(backup, null, 2), backupFileName(toTaipeiDate(new Date(now))));
    if (saved) {
      await updateSettings({ lastBackupAt: now });
      setMessage({
        ok: true,
        text: isIOS()
          ? '備份檔已產生。建議選「儲存到檔案」，放在 iCloud 雲碟裡。'
          : '備份檔已下載，請放在不會弄丟的地方（例如雲端硬碟）。',
      });
    }
  };

  const onPick = async (file: File | undefined) => {
    setMessage(null);
    if (!file) return;
    const result = parseBackup(await file.text());
    if (fileRef.current) fileRef.current.value = '';
    if (!result.ok) {
      setMessage({ ok: false, text: result.error });
      return;
    }
    setPending({ backup: result.backup, summary: result.summary });
  };

  const confirmImport = async () => {
    if (!pending) return;
    await importAll(db, pending.backup);
    setPending(null);
    setMessage({ ok: true, text: '匯入完成，資料已換成備份裡的內容。' });
  };

  return (
    <section className="rounded-3xl bg-white p-4 shadow-sm dark:bg-stone-900">
      <p className="font-medium">備份</p>
      <p className="mt-0.5 text-sm text-stone-500 dark:text-stone-400">
        資料只存在這台裝置上。換手機或清除資料前，先匯出一份備份檔。
      </p>
      <p className="mt-2 text-xs text-stone-400">上次備份：{formatTime(lastBackupAt)}</p>

      <div className="mt-3 flex gap-3">
        <button onClick={doExport} className="flex-1 rounded-2xl bg-teal-700 py-3 font-semibold text-white">
          匯出備份
        </button>
        <button
          onClick={() => fileRef.current?.click()}
          className="flex-1 rounded-2xl border border-stone-300 py-3 dark:border-stone-700"
        >
          匯入備份
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => onPick(e.target.files?.[0])}
        />
      </div>

      {message && (
        <p className={`mt-3 text-sm ${message.ok ? 'text-teal-700 dark:text-teal-400' : 'text-red-700 dark:text-red-400'}`}>
          {message.text}
        </p>
      )}

      {pending && (
        <div className="mt-4 rounded-2xl bg-amber-50 p-4 text-amber-950 dark:bg-amber-950 dark:text-amber-100">
          <p className="font-semibold">要匯入這份備份嗎？</p>
          <ul className="mt-2 space-y-0.5 text-sm">
            <li>備份時間：{formatTime(pending.summary.exportedAt)}</li>
            <li>
              {pending.summary.habits} 個習慣、{pending.summary.logs} 筆打卡紀錄、{pending.summary.identities} 個身分
            </li>
            {pending.summary.reviews > 0 && <li>{pending.summary.reviews} 篇每週回顧</li>}
          </ul>
          <p className="mt-2 text-sm font-medium">匯入後，這台裝置上現有的資料會被備份內容取代。</p>
          <div className="mt-3 flex gap-3">
            <button onClick={() => setPending(null)} className="flex-1 rounded-2xl border border-amber-300 py-2.5 dark:border-amber-800">
              取消
            </button>
            <button onClick={confirmImport} className="flex-1 rounded-2xl bg-amber-600 py-2.5 font-semibold text-white">
              確認匯入
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
