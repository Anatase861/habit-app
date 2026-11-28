import { describe, expect, it } from 'vitest';
import { buildDefaultData } from '../src/db/seed';
import { draftToHabit, emptyDraft, habitToDraft, splitLines } from '../src/lib/habitDraft';

describe('habitDraft', () => {
  const { habits } = buildDefaultData('2026-11-29T00:00:00.000Z');

  it('預設習慣轉成草稿再轉回來，內容不變', () => {
    for (const h of habits) {
      const back = draftToHabit(habitToDraft(h), h, h.identityId);
      expect(stripUndefined(back)).toEqual(stripUndefined(h));
    }
  });

  it('戒除習慣的需求：預設選項與「其他」分開', () => {
    const d = emptyDraft('break');
    d.name = '測試';
    d.needs = ['無聊', '放鬆'];
    d.needOther = '想被關心';
    const h = draftToHabit(d, { id: 'x', createdAt: '', archived: false }, undefined);
    expect(h.breakPlan?.underlyingNeed).toBe('無聊、放鬆、想被關心');
    const d2 = habitToDraft(h);
    expect(d2.needs).toEqual(['無聊', '放鬆']);
    expect(d2.needOther).toBe('想被關心');
  });

  it('空白欄位不會存成空字串', () => {
    const d = emptyDraft('build');
    d.name = '  運動 ';
    d.twoMin = '   ';
    const h = draftToHabit(d, { id: 'x', createdAt: '', archived: false }, undefined);
    expect(h.name).toBe('運動');
    expect(h.twoMinuteVersion).toBeUndefined();
    expect(h.implementationIntention).toBeUndefined();
    expect(h.breakPlan).toBeUndefined();
  });

  it('splitLines 去掉空行', () => {
    expect(splitLines('a\n\n b \n')).toEqual(['a', 'b']);
    expect(splitLines(undefined)).toEqual([]);
  });
});

function stripUndefined<T extends object>(o: T): T {
  return JSON.parse(JSON.stringify(o));
}
