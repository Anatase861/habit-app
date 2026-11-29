import { describe, expect, it } from 'vitest';
import {
  SCHEMA_VERSION,
  backupFileName,
  buildBackup,
  needsBackupReminder,
  parseBackup,
  type BackupData,
} from '../src/lib/backup';
import { buildDefaultData } from '../src/db/seed';

function sampleData(): BackupData {
  const { identities, habits } = buildDefaultData('2026-11-01T00:00:00.000Z');
  return {
    identities,
    habits,
    logs: [
      { id: 'l1', habitId: habits[0].id, date: '2026-11-28', status: 'done', minutes: 30, createdAt: '' },
      { id: 'l2', habitId: habits[1].id, date: '2026-11-28', status: 'slipped', note: '很累', createdAt: '' },
    ],
    scorecard: [],
    reviews: [],
    settings: [{ id: 'main', privacyMode: true, onboardingDone: true }],
  };
}

describe('備份', () => {
  it('匯出再讀回來，內容一樣，並附上版本號', () => {
    const now = '2026-11-29T02:00:00.000Z';
    const data = sampleData();
    const backup = buildBackup(data, now);
    const result = parseBackup(JSON.stringify(backup));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.backup.schemaVersion).toBe(SCHEMA_VERSION);
    expect(result.backup.data.logs).toEqual(data.logs);
    expect(result.backup.data.settings[0].lastBackupAt).toBe(now);
    expect(result.summary).toMatchObject({ habits: 4, logs: 2, identities: 2, reviews: 0 });
  });

  it('檔名含日期', () => {
    expect(backupFileName('2026-11-29')).toBe('habit-backup-2026-11-29.json');
  });

  it('不是 JSON', () => {
    const r = parseBackup('hello');
    expect(r.ok).toBe(false);
  });

  it('別的 App 的 JSON', () => {
    const r = parseBackup(JSON.stringify({ foo: 1 }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain('不是習慣小舖');
  });

  it('比較新版本的備份不能匯入', () => {
    const b = buildBackup(sampleData(), '2026-11-29T00:00:00Z');
    const r = parseBackup(JSON.stringify({ ...b, schemaVersion: SCHEMA_VERSION + 1 }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain('比較新版');
  });

  it('紀錄壞掉時拒絕匯入', () => {
    const b = buildBackup(sampleData(), '2026-11-29T00:00:00Z');
    (b.data.logs[0] as unknown as { status: string }).status = 'oops';
    expect(parseBackup(JSON.stringify(b)).ok).toBe(false);
  });

  it('缺少的資料表當成空的', () => {
    const b = buildBackup(sampleData(), '2026-11-29T00:00:00Z');
    const partial = { ...b, data: { habits: b.data.habits, logs: b.data.logs } };
    const r = parseBackup(JSON.stringify(partial));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.backup.data.reviews).toEqual([]);
  });
});

describe('needsBackupReminder', () => {
  const now = new Date('2026-11-29T00:00:00Z');
  it('13 天前備份過，不提醒', () => {
    expect(needsBackupReminder('2026-11-16T00:00:00Z', undefined, now)).toBe(false);
  });
  it('15 天前備份過，提醒', () => {
    expect(needsBackupReminder('2026-11-14T00:00:00Z', undefined, now)).toBe(true);
  });
  it('從沒備份，剛開始用，不提醒', () => {
    expect(needsBackupReminder(undefined, '2026-11-25T00:00:00Z', now)).toBe(false);
  });
  it('從沒備份，已經用了 20 天，提醒', () => {
    expect(needsBackupReminder(undefined, '2026-11-09T00:00:00Z', now)).toBe(true);
  });
  it('還沒有任何習慣，不提醒', () => {
    expect(needsBackupReminder(undefined, undefined, now)).toBe(false);
  });
});
