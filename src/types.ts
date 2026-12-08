// 資料模型（對應 CLAUDE.md 第 4 節）

export interface Identity {
  id: string;
  statement: string;
  createdAt: string;
}

export type HabitKind = 'build' | 'break' | 'work';

export interface Habit {
  id: string;
  kind: HabitKind;
  name: string;
  alias?: string;
  identityId?: string;
  implementationIntention?: { behavior: string; time: string; location: string };
  habitStack?: { after: string; then: string };
  temptationBundle?: { need: string; want: string };
  twoMinuteVersion?: string;
  targetVersion?: string;
  currentLevel?: string;
  reward?: string;
  breakPlan?: {
    invisible: string[];
    unattractive: string[];
    difficult: string[];
    unsatisfying: string[];
    trigger?: string;
    underlyingNeed?: string;
    replacement?: string;
  };
  reminderTime?: string;
  /** 目前版本最後一次調整的日期（YYYY-MM-DD），升降級提示從這天之後開始算 */
  levelChangedAt?: string;
  /** 按「先不要」的日期，之後幾天不再提示升降級 */
  levelHintDismissedAt?: string;
  archived: boolean;
  createdAt: string;
}

export type LogStatus = 'done' | 'two_min' | 'resisted' | 'slipped' | 'skipped';

export interface HabitLog {
  id: string;
  habitId: string;
  date: string;
  status: LogStatus;
  minutes?: number;
  note?: string;
  createdAt: string;
}

export interface ScorecardItem {
  id: string;
  order: number;
  description: string;
  rating: '+' | '-' | '=';
}

export interface WeeklyReview {
  id: string;
  weekStart: string;
  answers: Record<string, string>;
  createdAt: string;
}

export interface Settings {
  privacyMode: boolean;
  pinLock?: string;
  onboardingDone: boolean;
  lastBackupAt?: string;
  /** 自訂的「交給 Claude 分析」提示詞範本，沒設定就用預設 */
  claudePromptTemplate?: string;
}

/** 設定存在資料庫時固定用 id = 'main' 這一筆 */
export interface SettingsRow extends Settings {
  id: 'main';
}
