// 身分管理：新增、修改、刪除「我想成為的人」
import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/schema';
import { uid } from '../db/actions';
import { Chips } from './form';

const EXAMPLES = ['我是每天都會碰日文的人', '我是準時交件、說到做到的製片', '我是照顧好自己身體的人', '我是能專心的人'];

export default function IdentityEditor() {
  const identities = useLiveQuery(() => db.identities.toArray()) ?? [];
  const habits = useLiveQuery(() => db.habits.toArray()) ?? [];
  const [text, setText] = useState('');
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(null);

  const add = async (statement: string) => {
    const s = statement.trim();
    if (!s || identities.some((i) => i.statement === s)) return;
    await db.identities.add({ id: uid(), statement: s, createdAt: new Date().toISOString() });
  };

  const remove = async (id: string) => {
    const linked = habits.filter((h) => h.identityId === id);
    if (linked.length && !confirm(`有 ${linked.length} 個習慣對應這個身分，刪除後它們就不會再替這個身分投票。確定要刪除嗎？`)) return;
    await db.transaction('rw', db.identities, db.habits, async () => {
      await db.identities.delete(id);
      for (const h of linked) await db.habits.update(h.id, { identityId: undefined });
    });
  };

  return (
    <div>
      <p className="text-sm text-stone-500 dark:text-stone-400">
        用「我是……的人」來寫。每做到一次習慣，就是替這個身分投一票。
      </p>
      {identities.length > 0 && (
        <ul className="mt-3 space-y-2">
          {identities.map((i) => {
            const count = habits.filter((h) => h.identityId === i.id && !h.archived).length;
            return (
              <li key={i.id} className="rounded-2xl bg-white px-4 py-3 shadow-sm dark:bg-stone-900">
                {editing?.id === i.id ? (
                  <div className="flex gap-2">
                    <input
                      autoFocus
                      value={editing.text}
                      onChange={(e) => setEditing({ id: i.id, text: e.target.value })}
                      className="min-w-0 flex-1 rounded-xl border border-stone-300 bg-transparent px-3 py-2 text-sm dark:border-stone-700"
                    />
                    <button
                      onClick={async () => {
                        if (editing.text.trim()) await db.identities.update(i.id, { statement: editing.text.trim() });
                        setEditing(null);
                      }}
                      className="rounded-xl bg-teal-700 px-3 text-sm font-semibold text-white"
                    >
                      儲存
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3">
                    <span>
                      <span className="block text-sm">{i.statement}</span>
                      <span className="text-xs text-stone-400">{count ? `${count} 個習慣` : '還沒有對應的習慣'}</span>
                    </span>
                    <span className="flex shrink-0 gap-3 text-sm">
                      <button onClick={() => setEditing({ id: i.id, text: i.statement })} className="text-teal-700 dark:text-teal-400">
                        修改
                      </button>
                      <button onClick={() => remove(i.id)} className="text-stone-400">
                        刪除
                      </button>
                    </span>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <div className="mt-3 flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
              add(text);
              setText('');
            }
          }}
          placeholder="我是……的人"
          className="w-full rounded-2xl border border-stone-300 bg-white px-4 py-3 dark:border-stone-700 dark:bg-stone-900"
        />
        <button
          onClick={() => {
            add(text);
            setText('');
          }}
          className="shrink-0 rounded-2xl bg-stone-200 px-4 font-medium dark:bg-stone-800"
        >
          加入
        </button>
      </div>
      <p className="mt-3 text-xs text-stone-500 dark:text-stone-400">點選加入：</p>
      <Chips items={EXAMPLES.filter((e) => !identities.some((i) => i.statement === e))} onPick={add} />
    </div>
  );
}
