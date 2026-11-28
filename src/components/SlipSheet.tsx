// 按「沒忍住」時跳出的簡短表單，語氣溫和，可以直接略過
import { useState } from 'react';

const FEELINGS = ['無聊', '累了', '壓力大', '想放鬆', '睡不著', '心情低落'];

interface Props {
  title: string;
  onSave: (note: string | undefined) => void;
  onCancel: () => void;
}

export default function SlipSheet({ title, onSave, onCancel }: Props) {
  const [doing, setDoing] = useState('');
  const [feelings, setFeelings] = useState<string[]>([]);

  const toggle = (f: string) =>
    setFeelings((cur) => (cur.includes(f) ? cur.filter((x) => x !== f) : [...cur, f]));

  const save = (withNote: boolean) => {
    if (!withNote) return onSave(undefined);
    const parts: string[] = [];
    if (doing.trim()) parts.push(`當時在做：${doing.trim()}`);
    if (feelings.length) parts.push(`感覺：${feelings.join('、')}`);
    onSave(parts.length ? parts.join('；') : undefined);
  };

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/40" onClick={onCancel}>
      <div
        className="w-full max-w-md rounded-t-3xl bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] dark:bg-stone-900"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-lg font-semibold">{title}：沒關係，記下來就好</h2>
        <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
          花幾秒寫下當時的情況，下次比較容易察覺。不想寫也可以直接略過。
        </p>

        <label className="mt-4 block text-sm font-medium">當下在做什麼？</label>
        <input
          value={doing}
          onChange={(e) => setDoing(e.target.value)}
          placeholder="例：剛開完會、躺在床上"
          className="mt-1 w-full rounded-xl border border-stone-300 bg-transparent px-3 py-2.5 dark:border-stone-700"
        />

        <p className="mt-4 text-sm font-medium">什麼感覺？</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {FEELINGS.map((f) => (
            <button
              key={f}
              onClick={() => toggle(f)}
              className={`rounded-full border px-3 py-1.5 text-sm ${
                feelings.includes(f)
                  ? 'border-teal-600 bg-teal-50 text-teal-800 dark:bg-teal-950 dark:text-teal-200'
                  : 'border-stone-300 dark:border-stone-700'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="mt-6 flex gap-3">
          <button onClick={() => save(false)} className="flex-1 rounded-2xl border border-stone-300 py-3 dark:border-stone-700">
            略過
          </button>
          <button onClick={() => save(true)} className="flex-[2] rounded-2xl bg-teal-700 py-3 font-semibold text-white">
            記下來
          </button>
        </div>
      </div>
    </div>
  );
}
