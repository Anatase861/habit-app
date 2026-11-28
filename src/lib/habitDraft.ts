// 精靈用的「草稿」：把 Habit 拆成一格一格好編輯的欄位，存檔時再組回去
import type { Habit, HabitKind } from '../types';

export const NEED_OPTIONS = ['放鬆', '逃避壓力', '無聊', '孤單', '好奇'];

export interface Draft {
  kind: HabitKind;
  name: string;
  alias: string;
  /** '' = 不選；'new' = 寫一個新的；其他 = 既有身分 id */
  identityChoice: string;
  newIdentity: string;
  // 好習慣、工作習慣
  iiTime: string;
  iiLocation: string;
  iiBehavior: string;
  stackAfter: string;
  stackThen: string;
  bundleNeed: string;
  bundleWant: string;
  twoMin: string;
  target: string;
  current: string;
  reward: string;
  reminderTime: string;
  // 戒除
  trigger: string;
  needs: string[];
  needOther: string;
  invisible: string[];
  unattractive: string[];
  difficult: string[];
  unsatisfying: string[];
  replacements: string[];
}

export function emptyDraft(kind: HabitKind): Draft {
  return {
    kind,
    name: '',
    alias: '',
    identityChoice: '',
    newIdentity: '',
    iiTime: '',
    iiLocation: '',
    iiBehavior: '',
    stackAfter: '',
    stackThen: '',
    bundleNeed: '',
    bundleWant: '',
    twoMin: '',
    target: '',
    current: '',
    reward: '',
    reminderTime: '',
    trigger: '',
    needs: [],
    needOther: '',
    invisible: [],
    unattractive: [],
    difficult: [],
    unsatisfying: [],
    replacements: [],
  };
}

/** 替代行為存成一行一個 */
export function splitLines(text?: string): string[] {
  return (text ?? '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function habitToDraft(h: Habit): Draft {
  const d = emptyDraft(h.kind);
  d.name = h.name;
  d.alias = h.alias ?? '';
  d.identityChoice = h.identityId ?? '';
  d.iiTime = h.implementationIntention?.time ?? '';
  d.iiLocation = h.implementationIntention?.location ?? '';
  d.iiBehavior = h.implementationIntention?.behavior ?? '';
  d.stackAfter = h.habitStack?.after ?? '';
  d.stackThen = h.habitStack?.then ?? '';
  d.bundleNeed = h.temptationBundle?.need ?? '';
  d.bundleWant = h.temptationBundle?.want ?? '';
  d.twoMin = h.twoMinuteVersion ?? '';
  d.target = h.targetVersion ?? '';
  d.current = h.currentLevel ?? '';
  d.reward = h.reward ?? '';
  d.reminderTime = h.reminderTime ?? '';
  const bp = h.breakPlan;
  if (bp) {
    d.trigger = bp.trigger ?? '';
    const needs = (bp.underlyingNeed ?? '').split('、').map((s) => s.trim()).filter(Boolean);
    d.needs = needs.filter((n) => NEED_OPTIONS.includes(n));
    d.needOther = needs.filter((n) => !NEED_OPTIONS.includes(n)).join('、');
    d.invisible = [...bp.invisible];
    d.unattractive = [...bp.unattractive];
    d.difficult = [...bp.difficult];
    d.unsatisfying = [...bp.unsatisfying];
    d.replacements = splitLines(bp.replacement);
  }
  return d;
}

const t = (s: string) => s.trim() || undefined;
const list = (xs: string[]) => xs.map((s) => s.trim()).filter(Boolean);

/** 草稿組回 Habit。identityId 由呼叫的人先處理好（可能是剛新增的身分） */
export function draftToHabit(
  d: Draft,
  base: Pick<Habit, 'id' | 'createdAt' | 'archived'>,
  identityId: string | undefined,
): Habit {
  const habit: Habit = {
    ...base,
    kind: d.kind,
    name: d.name.trim(),
    alias: t(d.alias),
  };

  if (d.kind === 'break') {
    const needs = [...d.needs, ...list(d.needOther.split('、'))];
    habit.breakPlan = {
      trigger: t(d.trigger),
      underlyingNeed: needs.length ? needs.join('、') : undefined,
      invisible: list(d.invisible),
      unattractive: list(d.unattractive),
      difficult: list(d.difficult),
      unsatisfying: list(d.unsatisfying),
      replacement: list(d.replacements).join('\n') || undefined,
    };
    habit.identityId = identityId;
    return habit;
  }

  habit.identityId = identityId;
  if (d.iiTime.trim() || d.iiLocation.trim() || d.iiBehavior.trim()) {
    habit.implementationIntention = {
      time: d.iiTime.trim(),
      location: d.iiLocation.trim(),
      behavior: d.iiBehavior.trim() || d.name.trim(),
    };
  }
  if (d.stackAfter.trim() || d.stackThen.trim()) {
    habit.habitStack = { after: d.stackAfter.trim(), then: d.stackThen.trim() || d.name.trim() };
  }
  if (d.bundleWant.trim()) {
    habit.temptationBundle = { need: d.bundleNeed.trim() || d.name.trim(), want: d.bundleWant.trim() };
  }
  habit.twoMinuteVersion = t(d.twoMin);
  habit.targetVersion = t(d.target);
  habit.currentLevel = t(d.current);
  habit.reward = t(d.reward);
  habit.reminderTime = t(d.reminderTime);
  return habit;
}
