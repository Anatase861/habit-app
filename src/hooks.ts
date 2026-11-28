import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { DEFAULT_SETTINGS, getSettings } from './db/actions';
import { toTaipeiDate } from './lib/dates';
import type { Habit, Settings } from './types';

/** 今天（台北時區），App 開著跨過午夜也會自動更新 */
export function useToday(): string {
  const [today, setToday] = useState(toTaipeiDate);
  useEffect(() => {
    const tick = () => setToday(toTaipeiDate());
    const timer = setInterval(tick, 60_000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);
  return today;
}

export function useSettings(): Settings {
  return useLiveQuery(getSettings) ?? DEFAULT_SETTINGS;
}

/** 隱私模式開啟時，有代稱的習慣顯示代稱 */
export function displayName(habit: Pick<Habit, 'name' | 'alias'>, settings: Settings): string {
  return settings.privacyMode && habit.alias ? habit.alias : habit.name;
}
