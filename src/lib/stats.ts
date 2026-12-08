// 習慣詳細頁用的統計
import type { HabitKind, HabitLog } from '../types';
import { addDays, weekStartOf } from './dates';
import { isSuccess } from './streaks';

type L = Pick<HabitLog, 'date' | 'status'>;

/**
 * 近 N 天完成率。
 * - 從習慣建立日或 N 天前（較晚的那個）開始算
 * - 今天還沒紀錄就先不算今天
 * - 刻意跳過的日子不算進分母
 */
export function completionRate(
  kind: HabitKind,
  logs: L[],
  today: string,
  createdDate: string,
  days = 30,
): { success: number; total: number; rate: number | null } {
  const map = new Map(logs.map((l) => [l.date, l.status]));
  const windowStart = addDays(today, -(days - 1));
  const start = createdDate > windowStart ? createdDate : windowStart;
  const end = map.has(today) ? today : addDays(today, -1);
  let success = 0;
  let total = 0;
  for (let d = start; d <= end; d = addDays(d, 1)) {
    const s = map.get(d);
    if (s === 'skipped') continue;
    total++;
    if (s && isSuccess(kind, s)) success++;
  }
  return { success, total, rate: total ? success / total : null };
}

/** 完整版本和兩分鐘版本各做了幾次 */
export function versionSplit(logs: L[]): { done: number; twoMin: number } {
  let done = 0;
  let twoMin = 0;
  for (const l of logs) {
    if (l.status === 'done') done++;
    else if (l.status === 'two_min') twoMin++;
  }
  return { done, twoMin };
}

/** 最近幾週（週一開始）的總分鐘數，由舊到新 */
export function weeklyMinutes(
  logs: Pick<HabitLog, 'date' | 'minutes'>[],
  today: string,
  weeks = 8,
): { weekStart: string; minutes: number }[] {
  const thisWeek = weekStartOf(today);
  const result = Array.from({ length: weeks }, (_, i) => ({
    weekStart: addDays(thisWeek, -7 * (weeks - 1 - i)),
    minutes: 0,
  }));
  const index = new Map(result.map((r, i) => [r.weekStart, i]));
  for (const l of logs) {
    if (!l.minutes) continue;
    const i = index.get(weekStartOf(l.date));
    if (i !== undefined) result[i].minutes += l.minutes;
  }
  return result;
}
