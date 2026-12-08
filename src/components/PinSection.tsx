// 設定頁：設定或移除 PIN
import { useState } from 'react';
import { updateSettings } from '../db/actions';
import { hashPin, isValidPin } from '../lib/pin';

export default function PinSection({ hasPin }: { hasPin: boolean }) {
  const [editing, setEditing] = useState(false);
  const [first, setFirst] = useState('');
  const [second, setSecond] = useState('');
  const [msg, setMsg] = useState('');

  const save = async () => {
    if (!isValidPin(first)) return setMsg('PIN 要是 4 到 6 位數字。');
    if (first !== second) return setMsg('兩次輸入的不一樣，再確認一下。');
    await updateSettings({ pinLock: await hashPin(first) });
    setEditing(false);
    setFirst('');
    setSecond('');
    setMsg('PIN 已設定，下次打開 App 就需要輸入。');
  };

  const pinInput = (value: string, set: (v: string) => void, placeholder: string) => (
    <input
      type="password"
      inputMode="numeric"
      autoComplete="off"
      maxLength={6}
      value={value}
      onChange={(e) => set(e.target.value.replace(/\D/g, ''))}
      placeholder={placeholder}
      className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-center tracking-[0.5em] dark:border-stone-700 dark:bg-stone-900"
    />
  );

  return (
    <section className="rounded-3xl bg-white p-4 shadow-sm dark:bg-stone-900">
      <p className="font-medium">PIN 鎖</p>
      <p className="mt-0.5 text-sm text-stone-500 dark:text-stone-400">
        打開 App 或離開超過一分鐘後要輸入 PIN，防止旁人隨手打開。這不是加密，資料本身沒有被鎖起來。
      </p>

      {editing ? (
        <div className="mt-3 space-y-2">
          {pinInput(first, setFirst, '輸入 4–6 位數字')}
          {pinInput(second, setSecond, '再輸入一次')}
          <div className="flex gap-3">
            <button onClick={() => setEditing(false)} className="flex-1 rounded-2xl border border-stone-300 py-2.5 text-sm dark:border-stone-700">
              取消
            </button>
            <button onClick={save} className="flex-1 rounded-2xl bg-teal-700 py-2.5 text-sm font-semibold text-white">
              儲存 PIN
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-3 flex gap-3">
          <button
            onClick={() => {
              setEditing(true);
              setMsg('');
            }}
            className="flex-1 rounded-2xl bg-teal-700 py-2.5 text-sm font-semibold text-white"
          >
            {hasPin ? '更換 PIN' : '設定 PIN'}
          </button>
          {hasPin && (
            <button
              onClick={async () => {
                await updateSettings({ pinLock: undefined });
                setMsg('已移除 PIN。');
              }}
              className="flex-1 rounded-2xl border border-stone-300 py-2.5 text-sm dark:border-stone-700"
            >
              移除 PIN
            </button>
          )}
        </div>
      )}
      {msg && <p className="mt-2 text-sm text-teal-700 dark:text-teal-400">{msg}</p>}
    </section>
  );
}
