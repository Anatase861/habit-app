// 漸進升級（金髮姑娘法則）：連續 7 天完成就建議加一點難度，連續 3 天沒做到就建議降一級
import type { Habit, HabitLog } from '../types';
import { addDays, diffDays, toTaipeiDate } from './dates';

export const MINUTE_LADDER = [2, 10, 20, 30, 45, 60];
const UP_DAYS = 7;
const DOWN_DAYS = 3;
const SNOOZE_DAYS = 7;

export function parseMinutes(text?: string): number | undefined {
  const m = text?.match(/(\d+)\s*分鐘/);
  return m ? Number(m[1]) : undefined;
}

export interface LevelHint {
  type: 'up' | 'down';
  /** 建議的新版本文字，例如「15 分鐘」；目前版本不是分鐘數時沒有 */
  suggested?: string;
}

type Logish = Pick<HabitLog, 'date' | 'status'>;
type Habitish = Pick<
  Habit,
  'kind' | 'currentLevel' | 'targetVersion' | 'createdAt' | 'levelChangedAt' | 'levelHintDismissedAt'
>;

export function levelHint(habit: Habitish, logs: Logish[], today: string): LevelHint | null {
  if (habit.kind !== 'build') return null;
  if (habit.levelHintDismissedAt && diffDays(habit.levelHintDismissedAt, today) < SNOOZE_DAYS) return null;

  const since = habit.levelChangedAt ?? toTaipeiDate(new Date(habit.createdAt));
  const map = new Map(logs.map((l) => [l.date, l.status]));
  const current = parseMinutes(habit.currentLevel);
  const target = parseMinutes(habit.targetVersion) ?? MINUTE_LADDER[MINUTE_LADDER.length - 1];

  // 往上：連續完成完整版本 7 天（跳過的日子不中斷）
  let streak = 0;
  for (let d = map.get(today) === 'done' ? today : addDays(today, -1); d >= since; d = addDays(d, -1)) {
    const s = map.get(d);
    if (s === 'done') streak++;
    else if (s !== 'skipped') break;
  }
  if (streak >= UP_DAYS) {
    if (current === undefined) return { type: 'up' };
    if (current >= target) return null;
    const next = MINUTE_LADDER.find((m) => m > current) ?? target;
    return { type: 'up', suggested: `${Math.min(next, target)} 分鐘` };
  }

  // 往下：昨天往回 3 天都沒做到完整版本（也沒刻意跳過）
  if (current === undefined) return null;
  const recent = Array.from({ length: DOWN_DAYS }, (_, i) => addDays(today, -(i + 1)));
  if (recent.some((d) => d < since)) return null;
  const struggling = recent.every((d) => {
    const s = map.get(d);
    return s !== 'done' && s !== 'skipped';
  });
  if (!struggling) return null;
  const lower = [...MINUTE_LADDER].reverse().find((m) => m < current);
  if (lower === undefined) return null;
  return { type: 'down', suggested: `${lower} 分鐘` };
}
