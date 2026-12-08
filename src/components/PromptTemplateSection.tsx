// 設定頁：修改「交給 Claude 分析」的提示詞範本
import { useState } from 'react';
import { updateSettings } from '../db/actions';
import { DEFAULT_PROMPT_TEMPLATE, PROMPT_PLACEHOLDERS } from '../lib/claudePrompt';

export default function PromptTemplateSection({ template }: { template?: string }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(template || DEFAULT_PROMPT_TEMPLATE);
  const [saved, setSaved] = useState(false);
  const custom = Boolean(template && template !== DEFAULT_PROMPT_TEMPLATE);

  return (
    <section className="rounded-3xl bg-white p-4 shadow-sm dark:bg-stone-900">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center justify-between text-left">
        <span>
          <span className="block font-medium">Claude 分析的提示詞</span>
          <span className="mt-0.5 block text-sm text-stone-500 dark:text-stone-400">
            {custom ? '使用你修改過的版本' : '使用預設版本'}
          </span>
        </span>
        <span className="text-stone-400">{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <div className="mt-3">
          <p className="text-xs text-stone-500 dark:text-stone-400">
            大括號的部分會自動換成你的資料：{PROMPT_PLACEHOLDERS.join('、')}
          </p>
          <textarea
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setSaved(false);
            }}
            rows={12}
            className="mt-2 w-full rounded-2xl border border-stone-300 bg-white p-3 text-xs leading-relaxed dark:border-stone-700 dark:bg-stone-950"
          />
          <div className="mt-2 flex gap-3">
            <button
              onClick={async () => {
                setText(DEFAULT_PROMPT_TEMPLATE);
                await updateSettings({ claudePromptTemplate: undefined });
                setSaved(true);
              }}
              className="flex-1 rounded-2xl border border-stone-300 py-2.5 text-sm dark:border-stone-700"
            >
              恢復預設
            </button>
            <button
              onClick={async () => {
                const t = text.trim();
                await updateSettings({ claudePromptTemplate: t && t !== DEFAULT_PROMPT_TEMPLATE ? t : undefined });
                setSaved(true);
              }}
              className="flex-1 rounded-2xl bg-teal-700 py-2.5 text-sm font-semibold text-white"
            >
              {saved ? '✓ 已儲存' : '儲存'}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
