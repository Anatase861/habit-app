// 備份匯出／匯入（CLAUDE.md 6.6）
import type {
  Habit,
  HabitLog,
  Identity,
  ScorecardItem,
  SettingsRow,
  WeeklyReview,
} from '../types';
import type { HabitDB } from '../db/schema';

/** 資料結構版本，日後改資料格式時加一，匯入時可以據此升級舊備份 */
export const SCHEMA_VERSION = 1;

export interface BackupData {
  identities: Identity[];
  habits: Habit[];
  logs: HabitLog[];
  scorecard: ScorecardItem[];
  reviews: WeeklyReview[];
  settings: SettingsRow[];
}

export interface BackupFile {
  app: 'habit-app';
  schemaVersion: number;
  exportedAt: string;
  data: BackupData;
}

export interface BackupSummary {
  exportedAt: string;
  habits: number;
  logs: number;
  identities: number;
  reviews: number;
  scorecard: number;
}

export type ParseResult =
  | { ok: true; backup: BackupFile; summary: BackupSummary }
  | { ok: false; error: string };

export function buildBackup(data: BackupData, now: string): BackupFile {
  return {
    app: 'habit-app',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: now,
    data: {
      ...data,
      settings: data.settings.map((s) => ({ ...s, lastBackupAt: now })),
    },
  };
}

export function backupFileName(date: string): string {
  return `habit-backup-${date}.json`;
}

export function summarize(b: BackupFile): BackupSummary {
  return {
    exportedAt: b.exportedAt,
    habits: b.data.habits.length,
    logs: b.data.logs.length,
    identities: b.data.identities.length,
    reviews: b.data.reviews.length,
    scorecard: b.data.scorecard.length,
  };
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const isStr = (v: unknown): v is string => typeof v === 'string';
const KINDS = ['build', 'break', 'work'];
const STATUSES = ['done', 'two_min', 'resisted', 'slipped', 'skipped'];

/** 讀取備份檔文字，檢查格式；有問題就回傳白話的錯誤訊息 */
export function parseBackup(text: string): ParseResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: '這個檔案打不開，可能不是習慣小舖的備份檔。' };
  }
  if (!isObj(raw) || raw.app !== 'habit-app' || !isObj(raw.data)) {
    return { ok: false, error: '這個檔案不是習慣小舖的備份檔。' };
  }
  if (typeof raw.schemaVersion !== 'number') {
    return { ok: false, error: '備份檔缺少版本資訊，無法匯入。' };
  }
  if (raw.schemaVersion > SCHEMA_VERSION) {
    return { ok: false, error: '這個備份來自比較新版的 App，請先更新 App 再匯入。' };
  }
  const d = raw.data;
  const tables = ['identities', 'habits', 'logs', 'scorecard', 'reviews', 'settings'] as const;
  for (const t of tables) {
    if (d[t] === undefined) d[t] = [];
    if (!Array.isArray(d[t])) return { ok: false, error: '備份檔的內容格式不對，無法匯入。' };
  }
  const habits = d.habits as unknown[];
  const logs = d.logs as unknown[];
  const badHabit = habits.some(
    (h) => !isObj(h) || !isStr(h.id) || !isStr(h.name) || !KINDS.includes(h.kind as string),
  );
  const badLog = logs.some(
    (l) =>
      !isObj(l) ||
      !isStr(l.id) ||
      !isStr(l.habitId) ||
      !isStr(l.date) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(l.date) ||
      !STATUSES.includes(l.status as string),
  );
  if (badHabit || badLog) {
    return { ok: false, error: '備份檔裡有些資料看起來壞掉了，無法匯入。' };
  }
  const backup = raw as unknown as BackupFile;
  return { ok: true, backup, summary: summarize(backup) };
}

/** 距離上次備份超過 14 天（或從沒備份、且已經用超過 14 天）就提醒 */
export function needsBackupReminder(
  lastBackupAt: string | undefined,
  firstUseAt: string | undefined,
  now: Date,
): boolean {
  const since = lastBackupAt ?? firstUseAt;
  if (!since) return false;
  return now.getTime() - new Date(since).getTime() > 14 * 86_400_000;
}

// ───────── 和資料庫打交道的部分 ─────────

export async function exportAll(db: HabitDB, now = new Date().toISOString()): Promise<BackupFile> {
  const data: BackupData = {
    identities: await db.identities.toArray(),
    habits: await db.habits.toArray(),
    logs: await db.logs.toArray(),
    scorecard: await db.scorecard.toArray(),
    reviews: await db.reviews.toArray(),
    settings: await db.settings.toArray(),
  };
  if (data.settings.length === 0) {
    data.settings = [{ id: 'main', privacyMode: true, onboardingDone: false }];
  }
  return buildBackup(data, now);
}

/** 匯入：清掉現有資料，換成備份內容 */
export async function importAll(db: HabitDB, backup: BackupFile): Promise<void> {
  const d = backup.data;
  await db.transaction('rw', [db.identities, db.habits, db.logs, db.scorecard, db.reviews, db.settings], async () => {
    await Promise.all([
      db.identities.clear(),
      db.habits.clear(),
      db.logs.clear(),
      db.scorecard.clear(),
      db.reviews.clear(),
      db.settings.clear(),
    ]);
    await db.identities.bulkAdd(d.identities);
    await db.habits.bulkAdd(d.habits);
    await db.logs.bulkAdd(d.logs);
    await db.scorecard.bulkAdd(d.scorecard);
    await db.reviews.bulkAdd(d.reviews);
    await db.settings.bulkAdd(d.settings);
  });
}
