// 新增／編輯習慣精靈：一步一題，像對話一樣
import { useEffect, useState, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/schema';
import { uid } from '../db/actions';
import { Chips, ListField, TextField } from '../components/form';
import {
  NEED_OPTIONS,
  draftToHabit,
  emptyDraft,
  habitToDraft,
  type Draft,
} from '../lib/habitDraft';
import { BREAK_SUGGESTIONS, GOOD_SUGGESTIONS } from '../lib/suggestions';
import type { Habit, HabitKind } from '../types';

interface Step {
  title: string;
  hint?: string;
  body: ReactNode;
  /** 有填才能往下（只有名稱是必填） */
  valid?: boolean;
}

const KIND_TITLE: Record<HabitKind, string> = {
  build: '想建立的好習慣',
  break: '想戒除的習慣',
  work: '工作習慣',
};

export default function HabitWizard() {
  const { id, kind: kindParam } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [draft, setDraft] = useState<Draft | null>(
    isEdit ? null : emptyDraft((kindParam as HabitKind) ?? 'build'),
  );
  const [existing, setExisting] = useState<Habit | null>(null);
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const identities = useLiveQuery(() => db.identities.toArray()) ?? [];
  const scorecard = useLiveQuery(() => db.scorecard.orderBy('order').toArray()) ?? [];

  useEffect(() => {
    if (!id) return;
    db.habits.get(id).then((h) => {
      if (!h) return navigate('/habits', { replace: true });
      setExisting(h);
      setDraft(habitToDraft(h));
    });
  }, [id, navigate]);

  if (!draft) return null;

  const set = (patch: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...patch } : d));
  const steps = draft.kind === 'break' ? breakSteps(draft, set) : goodSteps(draft, set, identities, scorecard);
  const current = steps[step];
  const last = step === steps.length - 1;
  const canNext = current.valid !== false;

  const save = async () => {
    if (!draft.name.trim()) {
      setStep(0);
      return;
    }
    setSaving(true);
    let identityId: string | undefined =
      draft.identityChoice && draft.identityChoice !== 'new' ? draft.identityChoice : undefined;
    const newStatement = draft.newIdentity.trim();
    await db.transaction('rw', db.identities, db.habits, async () => {
      if (draft.identityChoice === 'new' && newStatement) {
        identityId = uid();
        await db.identities.add({ id: identityId, statement: newStatement, createdAt: new Date().toISOString() });
      }
      const base = existing ?? { id: uid(), createdAt: new Date().toISOString(), archived: false };
      await db.habits.put(draftToHabit(draft, base, identityId));
    });
    navigate(existing ? `/habits/${existing.id}` : '/habits', { replace: true });
  };

  return (
    <div className="flex min-h-[calc(100dvh-2rem)] flex-col pt-2">
      <header className="flex items-center justify-between">
        <button onClick={() => navigate(-1)} className="py-2 pr-4 text-sm text-stone-500 dark:text-stone-400">
          ✕ 取消
        </button>
        <span className="text-sm text-stone-500 dark:text-stone-400">
          {isEdit ? '編輯' : '新增'}{KIND_TITLE[draft.kind]}
        </span>
        <span className="w-14 text-right text-sm text-stone-500 dark:text-stone-400">
          {step + 1} / {steps.length}
        </span>
      </header>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800">
        <div
          className="h-full rounded-full bg-teal-600 transition-all"
          style={{ width: `${((step + 1) / steps.length) * 100}%` }}
        />
      </div>

      <section key={step} className="mt-6 flex-1 space-y-4">
        <h1 className="text-xl leading-snug font-bold">{current.title}</h1>
        {current.hint && <p className="text-sm text-stone-500 dark:text-stone-400">{current.hint}</p>}
        {current.body}
      </section>

      <footer className="sticky bottom-0 -mx-4 mt-6 border-t border-stone-200 bg-stone-100/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur dark:border-stone-800 dark:bg-stone-950/95">
        <div className="flex gap-3">
          {step > 0 && (
            <button
              onClick={() => setStep(step - 1)}
              className="flex-1 rounded-2xl border border-stone-300 py-3.5 dark:border-stone-700"
            >
              上一步
            </button>
          )}
          {last ? (
            <button
              disabled={saving}
              onClick={save}
              className="flex-[2] rounded-2xl bg-teal-700 py-3.5 font-semibold text-white disabled:opacity-50"
            >
              完成
            </button>
          ) : (
            <button
              disabled={!canNext}
              onClick={() => setStep(step + 1)}
              className="flex-[2] rounded-2xl bg-teal-700 py-3.5 font-semibold text-white disabled:opacity-40"
            >
              {step > 0 && isEmptyStep(draft, step) ? '先略過' : '下一步'}
            </button>
          )}
        </div>
        {isEdit && !last && (
          <button onClick={save} disabled={saving} className="mt-2 w-full py-2 text-sm text-teal-700 dark:text-teal-400">
            直接儲存
          </button>
        )}
      </footer>
    </div>
  );
}

/** 這一步還沒填任何東西時，按鈕顯示「先略過」 */
function isEmptyStep(d: Draft, step: number): boolean {
  const fields: Record<string, unknown[]> =
    d.kind === 'break'
      ? {
          1: [d.trigger],
          2: [d.needs.length ? 'x' : '', d.needOther],
          3: [d.invisible.length ? 'x' : ''],
          4: [d.unattractive.length ? 'x' : ''],
          5: [d.difficult.length ? 'x' : ''],
          6: [d.unsatisfying.length ? 'x' : ''],
          7: [d.replacements.length ? 'x' : ''],
          8: [d.alias],
        }
      : {
          1: [d.identityChoice === 'new' ? d.newIdentity : d.identityChoice],
          2: [d.iiTime, d.iiLocation, d.iiBehavior],
          3: [d.stackAfter, d.stackThen],
          4: [d.bundleWant],
          5: [d.twoMin],
          6: [d.target, d.current],
          7: [d.reward],
          8: [d.reminderTime],
        };
  return (fields[step] ?? []).every((v) => !String(v ?? '').trim());
}

// ───────── 好習慣、工作習慣的步驟 ─────────

function goodSteps(
  d: Draft,
  set: (p: Partial<Draft>) => void,
  identities: { id: string; statement: string }[],
  scorecard: { description: string }[],
): Step[] {
  const s = GOOD_SUGGESTIONS[d.kind === 'work' ? 'work' : 'build'];
  const isWork = d.kind === 'work';
  return [
    {
      title: isWork ? '想養成什麼工作習慣？' : '想養成什麼習慣？',
      hint: '取一個簡短的名字，會顯示在今天頁的卡片上。',
      valid: Boolean(d.name.trim()),
      body: (
        <TextField
          value={d.name}
          onChange={(v) => set({ name: v })}
          placeholder={`例：${s.name[0]}`}
          chips={s.name}
          autoFocus
        />
      ),
    },
    {
      title: '這個習慣會讓你成為什麼樣的人？',
      hint: '每做一次，就是替這個身分投一票。',
      body: (
        <div className="space-y-2">
          {identities.map((i) => (
            <Choice key={i.id} on={d.identityChoice === i.id} onClick={() => set({ identityChoice: i.id })}>
              {i.statement}
            </Choice>
          ))}
          <Choice on={d.identityChoice === 'new'} onClick={() => set({ identityChoice: 'new' })}>
            寫一個新的身分
          </Choice>
          {d.identityChoice === 'new' && (
            <TextField
              value={d.newIdentity}
              onChange={(v) => set({ newIdentity: v })}
              placeholder={`例：${s.identity[0]}`}
              chips={s.identity.filter((x) => !identities.some((i) => i.statement === x))}
              autoFocus
            />
          )}
          <Choice on={d.identityChoice === ''} onClick={() => set({ identityChoice: '' })}>
            先不設定
          </Choice>
        </div>
      ),
    },
    {
      title: '什麼時候、在哪裡做？',
      hint: '寫清楚時間和地點，比「有空再做」容易做到很多。',
      body: (
        <div className="space-y-5">
          <p className="rounded-2xl bg-teal-50 px-4 py-3 text-sm text-teal-900 dark:bg-teal-950 dark:text-teal-100">
            我會在【{d.iiTime || '時間'}】於【{d.iiLocation || '地點'}】做【{d.iiBehavior || d.name || '行為'}】
          </p>
          <TextField label="時間" value={d.iiTime} onChange={(v) => set({ iiTime: v })} placeholder={`例：${s.time[0]}`} chips={s.time} />
          <TextField label="地點" value={d.iiLocation} onChange={(v) => set({ iiLocation: v })} placeholder={`例：${s.location[0]}`} chips={s.location} />
          <TextField label="做什麼（留空就用習慣名稱）" value={d.iiBehavior} onChange={(v) => set({ iiBehavior: v })} placeholder={`例：${d.name || s.name[0]}`} />
        </div>
      ),
    },
    {
      title: '接在哪個每天都會做的事後面？',
      hint: '把新習慣掛在現有習慣後面，做完那件事就會想起來。',
      body: (
        <div className="space-y-5">
          <p className="rounded-2xl bg-teal-50 px-4 py-3 text-sm text-teal-900 dark:bg-teal-950 dark:text-teal-100">
            做完【{d.stackAfter || '現有習慣'}】之後，我會【{d.stackThen || d.name || '新習慣'}】
          </p>
          <TextField
            label="做完這件事之後"
            value={d.stackAfter}
            onChange={(v) => set({ stackAfter: v })}
            placeholder={`例：${s.stackAfter[0]}`}
            chips={[...scorecard.map((x) => x.description), ...s.stackAfter]}
          />
          <TextField
            label="我會（留空就用習慣名稱）"
            value={d.stackThen}
            onChange={(v) => set({ stackThen: v })}
            placeholder={isWork ? '例：先寫下今天最想逃避的一件事' : '例：打開日文課本'}
          />
        </div>
      ),
    },
    {
      title: '做這件事的時候，可以順便享受什麼？',
      hint: '把想做的事和該做的事綁在一起，比較有吸引力。',
      body: (
        <TextField
          value={d.bundleWant}
          onChange={(v) => set({ bundleWant: v })}
          placeholder={`例：${s.bundle[0]}`}
          chips={s.bundle}
        />
      ),
    },
    {
      title: '把它縮小到兩分鐘內能完成，會是什麼？',
      hint: '狀況很差的日子，做這個版本也算數。重點是先出現。',
      body: (
        <TextField
          value={d.twoMin}
          onChange={(v) => set({ twoMin: v })}
          placeholder={`例：${s.twoMin[0]}`}
          chips={s.twoMin}
        />
      ),
    },
    {
      title: '最後想做到什麼程度？現在先從哪裡開始？',
      hint: '先從輕鬆的版本開始，順了再慢慢加。',
      body: (
        <div className="space-y-5">
          <TextField label="最終目標" value={d.target} onChange={(v) => set({ target: v })} placeholder={`例：${s.target[0]}`} chips={s.target} />
          <TextField label="目前的版本" value={d.current} onChange={(v) => set({ current: v })} placeholder={`例：${s.current[1] ?? s.current[0]}`} chips={s.current} />
        </div>
      ),
    },
    {
      title: '完成之後，給自己什麼小獎賞？',
      hint: '馬上就能拿到的小獎勵，大腦會比較想再做一次。',
      body: (
        <TextField
          value={d.reward}
          onChange={(v) => set({ reward: v })}
          placeholder={`例：${s.reward[0]}`}
          chips={s.reward}
        />
      ),
    },
    {
      title: '每天幾點提醒你？',
      hint: '之後可以用這個時間產生手機行事曆提醒。不需要的話可以略過。',
      body: (
        <input
          type="time"
          value={d.reminderTime}
          onChange={(e) => set({ reminderTime: e.target.value })}
          className="w-full rounded-2xl border border-stone-300 bg-white px-4 py-3 text-lg dark:border-stone-700 dark:bg-stone-900"
        />
      ),
    },
  ];
}

// ───────── 戒除習慣的步驟 ─────────

function breakSteps(d: Draft, set: (p: Partial<Draft>) => void): Step[] {
  const s = BREAK_SUGGESTIONS;
  return [
    {
      title: '想戒掉什麼習慣？',
      hint: '寫真實的名稱就好。開啟隱私模式時，畫面上會改顯示代稱（最後一步可以設定）。',
      valid: Boolean(d.name.trim()),
      body: (
        <TextField value={d.name} onChange={(v) => set({ name: v })} placeholder={`例：${s.name[0]}`} chips={s.name} autoFocus />
      ),
    },
    {
      title: '它通常在什麼情境下發生？',
      hint: '找出觸發點，才知道要在哪裡下功夫。',
      body: <TextField value={d.trigger} onChange={(v) => set({ trigger: v })} placeholder={`例：${s.trigger[0]}`} chips={s.trigger} />,
    },
    {
      title: '它其實在滿足你的什麼需求？',
      hint: '可以選很多個。知道真正的需求，就能找別的方式滿足它。',
      body: (
        <div className="space-y-4">
          <Chips
            items={NEED_OPTIONS}
            selected={d.needs}
            onPick={(v) => set({ needs: d.needs.includes(v) ? d.needs.filter((x) => x !== v) : [...d.needs, v] })}
          />
          <TextField label="其他" value={d.needOther} onChange={(v) => set({ needOther: v })} placeholder="例：想被關心" />
        </div>
      ),
    },
    {
      title: '怎麼讓自己看不到它？',
      hint: '看不到，就比較不會想起來。',
      body: <ListField items={d.invisible} onChange={(v) => set({ invisible: v })} suggestions={s.invisible} />,
    },
    {
      title: '它讓你付出了什麼代價？',
      hint: '把代價寫清楚，它看起來就沒那麼吸引人。',
      body: <ListField items={d.unattractive} onChange={(v) => set({ unattractive: v })} suggestions={s.unattractive} />,
    },
    {
      title: '怎麼替它多加幾道關卡？',
      hint: '每多一個步驟，衝動就多一次機會冷卻下來。',
      body: <ListField items={d.difficult} onChange={(v) => set({ difficult: v })} suggestions={s.difficult} />,
    },
    {
      title: '做了之後，要付出什麼？',
      hint: '讓結果有點麻煩，下次會多想一下。',
      body: <ListField items={d.unsatisfying} onChange={(v) => set({ unsatisfying: v })} suggestions={s.unsatisfying} />,
    },
    {
      title: '衝動出現時，可以改做什麼？',
      hint: '這些會出現在「我現在很無聊」按鈕裡，選幾個馬上就能做的。',
      body: <ListField items={d.replacements} onChange={(v) => set({ replacements: v })} suggestions={s.replacements} />,
    },
    {
      title: '要不要幫它取個代稱？',
      hint: '隱私模式開啟時，畫面、提醒和分析文字都只會顯示代稱，旁人看到也不會知道是什麼。',
      body: <TextField value={d.alias} onChange={(v) => set({ alias: v })} placeholder={`例：${s.alias[0]}`} chips={s.alias} />,
    },
  ];
}

function Choice({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-2xl border px-4 py-3.5 text-left ${
        on
          ? 'border-teal-600 bg-teal-50 text-teal-900 dark:bg-teal-950 dark:text-teal-100'
          : 'border-stone-300 bg-white dark:border-stone-700 dark:bg-stone-900'
      }`}
    >
      <span
        className={`h-5 w-5 shrink-0 rounded-full border-2 ${on ? 'border-teal-600 bg-teal-600 shadow-[inset_0_0_0_3px_white] dark:shadow-[inset_0_0_0_3px_#042f2e]' : 'border-stone-400'}`}
      />
      {children}
    </button>
  );
}
