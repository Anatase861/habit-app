// 連續天數與「絕不錯過兩次」（CLAUDE.md 6.1、6.2）
import type { HabitKind, HabitLog, LogStatus } from '../types';
import { addDays } from './dates';

/** 這筆紀錄算不算「成功」：好習慣看 done/two_min，壞習慣看 resisted */
export function isSuccess(kind: HabitKind, status: LogStatus): boolean {
  if (kind === 'break') return status === 'resisted';
  return status === 'done' || status === 'two_min';
}

function toMap(logs: Pick<HabitLog, 'date' | 'status'>[]): Map<string, LogStatus> {
  const map = new Map<string, LogStatus>();
  for (const l of logs) map.set(l.date, l.status);
  return map;
}

/**
 * 目前連續天數。
 * - 從今天往回數；今天還沒紀錄時從昨天開始算（今天還沒結束，不算中斷）。
 * - skipped：不中斷，也不加天數。
 * - 沒有紀錄的日子、或失敗（壞習慣 slipped）會中斷。
 */
export function currentStreak(
  kind: HabitKind,
  logs: Pick<HabitLog, 'date' | 'status'>[],
  today: string,
): number {
  if (logs.length === 0) return 0;
  const map = toMap(logs);
  const earliest = logs.reduce((min, l) => (l.date < min ? l.date : min), logs[0].date);

  let day = map.has(today) ? today : addDays(today, -1);
  let count = 0;
  while (day >= earliest) {
    const s = map.get(day);
    if (s === undefined) break;
    if (isSuccess(kind, s)) count++;
    else if (s !== 'skipped') break;
    day = addDays(day, -1);
  }
  return count;
}

/** 歷史最長連續天數（規則同上） */
export function longestStreak(kind: HabitKind, logs: Pick<HabitLog, 'date' | 'status'>[]): number {
  if (logs.length === 0) return 0;
  const map = toMap(logs);
  const dates = [...map.keys()].sort();
  const last = dates[dates.length - 1];
  let best = 0;
  let run = 0;
  for (let day = dates[0]; day <= last; day = addDays(day, 1)) {
    const s = map.get(day);
    if (s !== undefined && isSuccess(kind, s)) {
      run++;
      if (run > best) best = run;
    } else if (s !== 'skipped') {
      run = 0;
    }
  }
  return best;
}

export type MissLevel = 'ok' | 'yellow' | 'red';

/**
 * 絕不錯過兩次（只用在好習慣與工作習慣）。
 * - 今天已經完成或跳過 → ok
 * - 昨天沒有 done/two_min/skipped → yellow
 * - 昨天和前天都沒有 → red
 * - 習慣建立之前的日子不算漏掉
 */
export function missLevel(
  logs: Pick<HabitLog, 'date' | 'status'>[],
  today: string,
  createdDate: string,
): MissLevel {
  const map = toMap(logs);
  const covered = (d: string) => {
    const s = map.get(d);
    return s === 'done' || s === 'two_min' || s === 'skipped';
  };
  if (covered(today)) return 'ok';
  const y1 = addDays(today, -1);
  const y2 = addDays(today, -2);
  if (y1 < createdDate || covered(y1)) return 'ok';
  if (y2 >= createdDate && !covered(y2)) return 'red';
  return 'yellow';
}
