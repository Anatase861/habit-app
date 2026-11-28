// 讀寫資料庫的動作
import type { HabitLog, LogStatus, Settings, SettingsRow } from '../types';
import { db } from './schema';

export function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

export const DEFAULT_SETTINGS: Settings = {
  privacyMode: true,
  onboardingDone: false,
};

export async function getSettings(): Promise<Settings> {
  const row = await db.settings.get('main');
  return { ...DEFAULT_SETTINGS, ...row };
}

export async function updateSettings(patch: Partial<Settings>): Promise<void> {
  const current = await getSettings();
  const row: SettingsRow = { ...current, ...patch, id: 'main' };
  await db.settings.put(row);
}

/** 記錄某習慣某天的狀態；同一天已有紀錄就覆蓋 */
export async function setLog(
  habitId: string,
  date: string,
  status: LogStatus,
  extra: Pick<HabitLog, 'minutes' | 'note'> = {},
): Promise<void> {
  await db.transaction('rw', db.logs, async () => {
    const existing = await db.logs.where({ habitId, date }).first();
    const log: HabitLog = {
      id: existing?.id ?? uid(),
      habitId,
      date,
      status,
      minutes: extra.minutes,
      note: extra.note,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    };
    await db.logs.put(log);
  });
}

/** 復原：刪掉某習慣某天的紀錄 */
export async function clearLog(habitId: string, date: string): Promise<void> {
  await db.logs.where({ habitId, date }).delete();
}
