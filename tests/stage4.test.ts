import { describe, expect, it } from 'vitest';
import { weekStartOf } from '../src/lib/dates';
import { completionRate, versionSplit, weeklyMinutes } from '../src/lib/stats';
import { levelHint, parseMinutes } from '../src/lib/progression';
import { buildClaudePrompt } from '../src/lib/claudePrompt';
import { buildDefaultData } from '../src/db/seed';
import type { HabitLog, LogStatus } from '../src/types';

const L = (date: string, status: LogStatus, minutes?: number) => ({ date, status, minutes });

describe('weekStartOf', () => {
  it('週一開始，週日算在前一週', () => {
    expect(weekStartOf('2026-12-07')).toBe('2026-12-07'); // 週一
    expect(weekStartOf('2026-12-09')).toBe('2026-12-07'); // 週三
    expect(weekStartOf('2026-12-13')).toBe('2026-12-07'); // 週日
    expect(weekStartOf('2027-01-01')).toBe('2026-12-28'); // 跨年
  });
});

describe('completionRate', () => {
  it('從建立日開始算，跳過不算分母，今天沒紀錄先不算', () => {
    const logs = [L('2026-12-05', 'done'), L('2026-12-06', 'skipped'), L('2026-12-07', 'two_min')];
    // 12/05~12/08：4 天，扣掉跳過 3 天，成功 2 天
    expect(completionRate('build', logs, '2026-12-09', '2026-12-05')).toEqual({ success: 2, total: 3, rate: 2 / 3 });
  });
  it('最多看 30 天', () => {
    const r = completionRate('build', [], '2026-12-09', '2026-01-01');
    expect(r.total).toBe(29);
  });
  it('壞習慣看 resisted', () => {
    const logs = [L('2026-12-08', 'resisted'), L('2026-12-09', 'slipped')];
    expect(completionRate('break', logs, '2026-12-09', '2026-12-08').rate).toBe(0.5);
  });
});

describe('versionSplit 與 weeklyMinutes', () => {
  it('分開算完整與兩分鐘', () => {
    expect(versionSplit([L('a', 'done'), L('b', 'two_min'), L('c', 'done'), L('d', 'skipped')])).toEqual({ done: 2, twoMin: 1 });
  });
  it('每週總分鐘數', () => {
    const logs = [L('2026-12-07', 'done', 30), L('2026-12-09', 'done', 20), L('2026-12-06', 'done', 15)];
    const w = weeklyMinutes(logs, '2026-12-09', 3);
    expect(w).toEqual([
      { weekStart: '2026-11-23', minutes: 0 },
      { weekStart: '2026-11-30', minutes: 15 },
      { weekStart: '2026-12-07', minutes: 50 },
    ]);
  });
});

describe('levelHint 漸進升級', () => {
  const base = {
    kind: 'build' as const,
    currentLevel: '10 分鐘',
    targetVersion: '每天 60 分鐘',
    createdAt: '2026-11-01T00:00:00+08:00',
  };
  const doneDays = (from: number, n: number) =>
    Array.from({ length: n }, (_, i) => L(`2026-12-${String(from + i).padStart(2, '0')}`, 'done'));

  it('parseMinutes', () => {
    expect(parseMinutes('10 分鐘')).toBe(10);
    expect(parseMinutes('每天 60 分鐘')).toBe(60);
    expect(parseMinutes('先做兩分鐘')).toBeUndefined();
  });
  it('連續 7 天完成 → 建議升到下一級', () => {
    expect(levelHint(base, doneDays(2, 7), '2026-12-09')).toEqual({ type: 'up', suggested: '20 分鐘' });
  });
  it('只有 6 天 → 不提示', () => {
    expect(levelHint(base, doneDays(3, 6), '2026-12-09')).toBeNull();
  });
  it('跳過的日子不中斷', () => {
    const logs = [...doneDays(1, 4), L('2026-12-05', 'skipped'), ...doneDays(6, 3)];
    expect(levelHint(base, logs, '2026-12-09')?.type).toBe('up');
  });
  it('升級之後重新計算', () => {
    expect(levelHint({ ...base, levelChangedAt: '2026-12-05' }, doneDays(2, 7), '2026-12-09')).toBeNull();
  });
  it('已經到目標就不再升', () => {
    expect(levelHint({ ...base, currentLevel: '60 分鐘' }, doneDays(2, 7), '2026-12-09')).toBeNull();
  });
  it('連續 3 天沒做到 → 建議降一級', () => {
    const logs = [L('2026-12-06', 'two_min')];
    expect(levelHint(base, logs, '2026-12-09')).toEqual({ type: 'down', suggested: '2 分鐘' });
  });
  it('其中一天有完成 → 不降級', () => {
    expect(levelHint(base, [L('2026-12-07', 'done')], '2026-12-09')).toBeNull();
  });
  it('已經是 2 分鐘就不再降', () => {
    expect(levelHint({ ...base, currentLevel: '2 分鐘' }, [], '2026-12-09')).toBeNull();
  });
  it('剛建立不到 3 天不降級', () => {
    expect(levelHint({ ...base, createdAt: '2026-12-08T09:00:00+08:00' }, [], '2026-12-09')).toBeNull();
  });
  it('按過「先不要」之後一週內不提示', () => {
    expect(levelHint({ ...base, levelHintDismissedAt: '2026-12-05' }, doneDays(2, 7), '2026-12-09')).toBeNull();
    expect(levelHint({ ...base, levelHintDismissedAt: '2026-12-01' }, doneDays(2, 7), '2026-12-09')?.type).toBe('up');
  });
  it('戒除習慣不提示', () => {
    expect(levelHint({ ...base, kind: 'break' }, doneDays(2, 7), '2026-12-09')).toBeNull();
  });
});

describe('buildClaudePrompt', () => {
  const { identities, habits } = buildDefaultData('2026-12-01T00:00:00+08:00');
  const [japanese, threads] = habits;
  const logs: HabitLog[] = [
    { id: '1', habitId: japanese.id, date: '2026-12-07', status: 'done', minutes: 30, createdAt: '' },
    { id: '2', habitId: threads.id, date: '2026-12-08', status: 'slipped', note: '當時在做：剛開完會', createdAt: '' },
  ];
  const input = {
    days: 7,
    today: '2026-12-09',
    identities,
    habits,
    logs,
    reviews: [{ id: 'r', weekStart: '2026-11-30', answers: { smooth: '學日文很順' }, createdAt: '' }],
  };

  it('隱私模式只用代稱', () => {
    const text = buildClaudePrompt({ ...input, privacyMode: true });
    expect(text).toContain('【滑手機】');
    expect(text).not.toContain('無聊時滑 Threads');
    expect(text).toContain('最近 7 天');
    expect(text).toContain('12/7（一） 完成：30 分鐘');
    expect(text).toContain('沒忍住：當時在做：剛開完會');
    expect(text).toContain('學日文很順');
    expect(text).toContain('我是每天都會碰日文的人（這段期間投了 1 票）');
    expect(text).not.toMatch(/\{.+\}/);
  });
  it('關閉隱私模式顯示真實名稱', () => {
    expect(buildClaudePrompt({ ...input, privacyMode: false })).toContain('【無聊時滑 Threads】');
  });
  it('可以用自訂範本', () => {
    expect(buildClaudePrompt({ ...input, privacyMode: true, template: '天數={天數}' })).toBe('天數=7');
  });
});
