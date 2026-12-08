// 「交給 Claude 分析」：產生提示詞、預覽、一鍵複製
import { useRef, useState } from 'react';
import { db } from '../db/schema';
import { buildClaudePrompt } from '../lib/claudePrompt';
import type { Settings } from '../types';

async function copyText(text: string, fallback: HTMLTextAreaElement | null): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // 舊瀏覽器：選取文字框後用 execCommand 複製
    if (!fallback) return false;
    fallback.select();
    return document.execCommand('copy');
  }
}

export default function ClaudeShare({ today, settings }: { today: string; settings: Settings }) {
  const [days, setDays] = useState<7 | 30>(7);
  const [text, setText] = useState<string | null>(null);
  const [copied, setCopied] = useState<'ok' | 'fail' | null>(null);
  const areaRef = useRef<HTMLTextAreaElement>(null);

  const generate = async (d: 7 | 30) => {
    setDays(d);
    setCopied(null);
    const [identities, habits, logs, reviews] = await Promise.all([
      db.identities.toArray(),
      db.habits.toArray(),
      db.logs.toArray(),
      db.reviews.toArray(),
    ]);
    setText(
      buildClaudePrompt({
        days: d,
        today,
        privacyMode: settings.privacyMode,
        template: settings.claudePromptTemplate,
        identities,
        habits,
        logs,
        reviews,
      }),
    );
  };

  return (
    <section className="rounded-3xl bg-white p-4 shadow-sm dark:bg-stone-900">
      <h2 className="font-semibold">交給 Claude 分析</h2>
      <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
        把最近的紀錄整理成一段文字，複製後貼到 Claude 的對話裡，請它幫你找出卡住的地方。不會自動傳送任何資料。
      </p>
      <div className="mt-3 flex gap-2">
        {([7, 30] as const).map((d) => (
          <button
            key={d}
            onClick={() => generate(d)}
            className={`flex-1 rounded-2xl py-3 font-semibold ${
              text && days === d ? 'bg-teal-700 text-white' : 'border border-teal-700 text-teal-800 dark:text-teal-300'
            }`}
          >
            整理最近 {d} 天
          </button>
        ))}
      </div>

      {text && (
        <>
          {settings.privacyMode && (
            <p className="mt-3 text-xs text-stone-500 dark:text-stone-400">隱私模式開啟中，想戒除的習慣只會用代稱。</p>
          )}
          <textarea
            ref={areaRef}
            readOnly
            value={text}
            rows={10}
            className="mt-2 w-full rounded-2xl border border-stone-200 bg-stone-50 p-3 text-xs leading-relaxed dark:border-stone-700 dark:bg-stone-950"
          />
          <button
            onClick={async () => setCopied((await copyText(text, areaRef.current)) ? 'ok' : 'fail')}
            className="mt-2 w-full rounded-2xl bg-teal-700 py-3.5 font-semibold text-white"
          >
            複製
          </button>
          {copied === 'ok' && (
            <p className="mt-2 text-center text-sm text-teal-700 dark:text-teal-400">
              已複製！請打開 Claude，貼到對話中送出。
            </p>
          )}
          {copied === 'fail' && (
            <p className="mt-2 text-center text-sm text-rose-700 dark:text-rose-400">
              沒辦法自動複製，請長按上面的文字框，全選後複製。
            </p>
          )}
        </>
      )}
    </section>
  );
}
