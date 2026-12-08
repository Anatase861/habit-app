// PIN 鎖畫面
import { useState } from 'react';
import { updateSettings } from '../db/actions';
import { verifyPin } from '../lib/pin';

const RESET_PHRASE = '重設 PIN';

export default function LockScreen({ stored, onUnlock }: { stored: string; onUnlock: () => void }) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [phrase, setPhrase] = useState('');

  const press = async (d: string) => {
    setError(false);
    const next = (pin + d).slice(0, 6);
    setPin(next);
    if (next.length >= 4 && (await verifyPin(next, stored))) {
      onUnlock();
    } else if (next.length === 6) {
      setError(true);
      setPin('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-stone-100 px-8 dark:bg-stone-950">
      <p className="text-4xl">🔒</p>
      <h1 className="mt-3 text-xl font-bold">習慣小舖</h1>
      <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">{error ? 'PIN 不對，再試一次' : '輸入 PIN 解鎖'}</p>

      <div className="mt-6 flex h-4 gap-3">
        {Array.from({ length: Math.max(4, pin.length) }, (_, i) => (
          <span
            key={i}
            className={`h-3.5 w-3.5 rounded-full ${i < pin.length ? 'bg-teal-600' : 'border-2 border-stone-300 dark:border-stone-600'}`}
          />
        ))}
      </div>

      <div className="mt-8 grid w-full max-w-[16rem] grid-cols-3 gap-4">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <Key key={d} onClick={() => press(d)}>
            {d}
          </Key>
        ))}
        <span />
        <Key onClick={() => press('0')}>0</Key>
        <button onClick={() => setPin(pin.slice(0, -1))} className="text-sm text-stone-500" aria-label="刪除">
          ⌫
        </button>
      </div>

      {forgot ? (
        <div className="mt-8 w-full max-w-xs text-center text-sm">
          <p className="text-stone-500 dark:text-stone-400">輸入「{RESET_PHRASE}」可以移除 PIN，資料不會被刪除。</p>
          <input
            value={phrase}
            onChange={(e) => setPhrase(e.target.value)}
            className="mt-2 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-center dark:border-stone-700 dark:bg-stone-900"
          />
          <button
            disabled={phrase.trim() !== RESET_PHRASE}
            onClick={async () => {
              await updateSettings({ pinLock: undefined });
              onUnlock();
            }}
            className="mt-2 w-full rounded-xl bg-teal-700 py-2 font-semibold text-white disabled:opacity-40"
          >
            移除 PIN
          </button>
        </div>
      ) : (
        <button onClick={() => setForgot(true)} className="mt-8 text-sm text-stone-400 underline">
          忘記 PIN 了
        </button>
      )}
    </div>
  );
}

function Key({ onClick, children }: { onClick: () => void; children: string }) {
  return (
    <button
      onClick={onClick}
      className="aspect-square rounded-full bg-white text-2xl font-medium shadow-sm active:bg-stone-200 dark:bg-stone-900 dark:active:bg-stone-800"
    >
      {children}
    </button>
  );
}
