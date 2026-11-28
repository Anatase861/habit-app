// Dexie（IndexedDB）資料表定義
import Dexie, { type EntityTable } from 'dexie';
import type {
  Habit,
  HabitLog,
  Identity,
  ScorecardItem,
  SettingsRow,
  WeeklyReview,
} from '../types';

export class HabitDB extends Dexie {
  identities!: EntityTable<Identity, 'id'>;
  habits!: EntityTable<Habit, 'id'>;
  logs!: EntityTable<HabitLog, 'id'>;
  scorecard!: EntityTable<ScorecardItem, 'id'>;
  reviews!: EntityTable<WeeklyReview, 'id'>;
  settings!: EntityTable<SettingsRow, 'id'>;

  constructor() {
    super('habit-app');
    this.version(1).stores({
      identities: 'id',
      habits: 'id, kind',
      // 同一個習慣同一天只會有一筆紀錄
      logs: 'id, habitId, date, &[habitId+date]',
      scorecard: 'id, order',
      reviews: 'id, weekStart',
      settings: 'id',
    });
  }
}

export const db = new HabitDB();
