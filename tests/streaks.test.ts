import { describe, expect, it } from 'vitest';
import { addDays, diffDays, formatDateLabel, toTaipeiDate } from '../src/lib/dates';
import { currentStreak, longestStreak, missLevel } from '../src/lib/streaks';
import { votesByIdentity } from '../src/lib/votes';
import type { LogStatus } from '../src/types';

const L = (date: string, status: LogStatus) => ({ date, status });

describe('dates', () => {
  it('台北時區：UTC 晚上 4 點以後已經是隔天', () => {
    expect(toTaipeiDate(new Date('2026-11-29T15:59:00Z'))).toBe('2026-11-29');
    expect(toTaipeiDate(new Date('2026-11-29T16:00:00Z'))).toBe('2026-11-30');
  });
  it('跨月、跨年、閏年', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDays('2028-03-01', -1)).toBe('2028-02-29');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31');
    expect(diffDays('2026-12-30', '2027-01-02')).toBe(3);
  });
  it('日期標籤', () => {
    expect(formatDateLabel('2026-11-29')).toBe('11 月 29 日 星期日');
  });
});

describe('currentStreak 好習慣', () => {
  it('沒有紀錄是 0', () => {
    expect(currentStreak('build', [], '2026-11-29')).toBe(0);
  });
  it('done 與 two_min 都算', () => {
    const logs = [L('2026-11-27', 'done'), L('2026-11-28', 'two_min'), L('2026-11-29', 'done')];
    expect(currentStreak('build', logs, '2026-11-29')).toBe(3);
  });
  it('今天還沒打卡，從昨天往回算', () => {
    const logs = [L('2026-11-27', 'done'), L('2026-11-28', 'done')];
    expect(currentStreak('build', logs, '2026-11-29')).toBe(2);
  });
  it('昨天和今天都沒紀錄就歸零', () => {
    const logs = [L('2026-11-26', 'done'), L('2026-11-27', 'done')];
    expect(currentStreak('build', logs, '2026-11-29')).toBe(0);
  });
  it('中間漏一天就中斷', () => {
    const logs = [L('2026-11-25', 'done'), L('2026-11-27', 'done'), L('2026-11-28', 'done')];
    expect(currentStreak('build', logs, '2026-11-28')).toBe(2);
  });
  it('skipped 不中斷也不加天數', () => {
    const logs = [
      L('2026-11-25', 'done'),
      L('2026-11-26', 'skipped'),
      L('2026-11-27', 'skipped'),
      L('2026-11-28', 'done'),
    ];
    expect(currentStreak('build', logs, '2026-11-28')).toBe(2);
  });
  it('今天 skipped 也不中斷', () => {
    const logs = [L('2026-11-28', 'done'), L('2026-11-29', 'skipped')];
    expect(currentStreak('build', logs, '2026-11-29')).toBe(1);
  });
  it('跨月', () => {
    const logs = [L('2026-10-30', 'done'), L('2026-10-31', 'done'), L('2026-11-01', 'done')];
    expect(currentStreak('build', logs, '2026-11-01')).toBe(3);
  });
  it('跨年', () => {
    const logs = [L('2026-12-30', 'done'), L('2026-12-31', 'two_min'), L('2027-01-01', 'done')];
    expect(currentStreak('work', logs, '2027-01-02')).toBe(3);
  });
  it('跨年加上 skipped', () => {
    const logs = [L('2026-12-31', 'done'), L('2027-01-01', 'skipped'), L('2027-01-02', 'done')];
    expect(currentStreak('build', logs, '2027-01-02')).toBe(2);
  });
});

describe('currentStreak 壞習慣', () => {
  it('以 resisted 計算', () => {
    const logs = [L('2026-11-27', 'resisted'), L('2026-11-28', 'resisted')];
    expect(currentStreak('break', logs, '2026-11-28')).toBe(2);
  });
  it('slipped 中斷', () => {
    const logs = [L('2026-11-26', 'resisted'), L('2026-11-27', 'slipped'), L('2026-11-28', 'resisted')];
    expect(currentStreak('break', logs, '2026-11-28')).toBe(1);
  });
  it('今天 slipped 就是 0', () => {
    const logs = [L('2026-11-28', 'resisted'), L('2026-11-29', 'slipped')];
    expect(currentStreak('break', logs, '2026-11-29')).toBe(0);
  });
  it('沒紀錄的日子不算，會中斷', () => {
    const logs = [L('2026-11-25', 'resisted'), L('2026-11-27', 'resisted'), L('2026-11-28', 'resisted')];
    expect(currentStreak('break', logs, '2026-11-28')).toBe(2);
  });
});

describe('longestStreak', () => {
  it('找出最長一段，skipped 不中斷', () => {
    const logs = [
      L('2026-12-28', 'done'),
      L('2026-12-29', 'done'),
      L('2026-12-30', 'skipped'),
      L('2026-12-31', 'done'),
      L('2027-01-01', 'done'),
      L('2027-01-03', 'done'),
    ];
    expect(longestStreak('build', logs)).toBe(4);
  });
  it('壞習慣', () => {
    const logs = [L('2026-11-01', 'resisted'), L('2026-11-02', 'slipped'), L('2026-11-03', 'resisted'), L('2026-11-04', 'resisted')];
    expect(longestStreak('break', logs)).toBe(2);
  });
});

describe('missLevel 絕不錯過兩次', () => {
  const created = '2026-11-01';
  it('昨天有做就沒事', () => {
    expect(missLevel([L('2026-11-28', 'done')], '2026-11-29', created)).toBe('ok');
  });
  it('昨天跳過也沒事', () => {
    expect(missLevel([L('2026-11-28', 'skipped')], '2026-11-29', created)).toBe('ok');
  });
  it('昨天漏了，前天有做 → 黃色', () => {
    expect(missLevel([L('2026-11-27', 'done')], '2026-11-29', created)).toBe('yellow');
  });
  it('連兩天都漏 → 紅色', () => {
    expect(missLevel([L('2026-11-26', 'done')], '2026-11-29', created)).toBe('red');
  });
  it('今天已經做了就不再提醒', () => {
    expect(missLevel([L('2026-11-29', 'two_min')], '2026-11-29', created)).toBe('ok');
  });
  it('昨天才建立的習慣，前天不算漏', () => {
    expect(missLevel([], '2026-11-29', '2026-11-28')).toBe('yellow');
  });
  it('今天才建立的習慣不提醒', () => {
    expect(missLevel([], '2026-11-29', '2026-11-29')).toBe('ok');
  });
  it('跨年', () => {
    expect(missLevel([L('2026-12-30', 'done')], '2027-01-01', created)).toBe('yellow');
    expect(missLevel([], '2027-01-01', created)).toBe('red');
  });
});

describe('votesByIdentity', () => {
  it('done、two_min、resisted 各一票', () => {
    const habits = [
      { id: 'h1', identityId: 'i1' },
      { id: 'h2', identityId: 'i1' },
      { id: 'h3' },
    ];
    const logs = [
      { habitId: 'h1', date: '2026-11-29', status: 'done' as const },
      { habitId: 'h2', date: '2026-11-29', status: 'two_min' as const },
      { habitId: 'h2', date: '2026-11-28', status: 'resisted' as const },
      { habitId: 'h1', date: '2026-11-27', status: 'skipped' as const },
      { habitId: 'h3', date: '2026-11-29', status: 'resisted' as const },
    ];
    expect(votesByIdentity(habits, logs, '2026-11-29').get('i1')).toBe(2);
    expect(votesByIdentity(habits, logs).get('i1')).toBe(3);
  });
});
