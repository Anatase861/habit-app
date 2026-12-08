import { useEffect, useState } from 'react';
import { HashRouter, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './db/schema';
import LockScreen from './components/LockScreen';
import Onboarding from './pages/Onboarding';
import Today from './pages/Today';
import Habits from './pages/Habits';
import Review from './pages/Review';
import SettingsPage, { SettingsSubPage } from './pages/Settings';
import HabitWizard from './pages/HabitWizard';
import HabitDetail from './pages/HabitDetail';

const TABS = [
  { to: '/', label: '今天', icon: 'M12 3v2m0 14v2m9-9h-2M5 12H3m15.4-6.4-1.4 1.4M7 17l-1.4 1.4m12.8 0L17 17M7 7 5.6 5.6M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z' },
  { to: '/habits', label: '習慣', icon: 'M4 6h16M4 12h16M4 18h10' },
  { to: '/review', label: '回顧', icon: 'M4 19V9m6 10V5m6 14v-7m4 7H2' },
  { to: '/settings', label: '設定', icon: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.4-3a7.4 7.4 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7.4 7.4 0 0 0-2-1.2L14.5 3h-5l-.4 2.6a7.4 7.4 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7.4 7.4 0 0 0 2 1.2l.4 2.6h5l.4-2.6a7.4 7.4 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2Z' },
];

// 精靈與引導畫面專心填答，不顯示分頁列
function useIsWizard(): boolean {
  const { pathname } = useLocation();
  return pathname.startsWith('/habits/new') || pathname.endsWith('/edit') || pathname === '/welcome';
}

const RELOCK_AFTER_MS = 60_000;

function TabBar() {
  if (useIsWizard()) return null;
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-stone-200 bg-white/95 backdrop-blur dark:border-stone-800 dark:bg-stone-900/95">
      <ul className="mx-auto flex max-w-md pb-[env(safe-area-inset-bottom)]">
        {TABS.map((t) => (
          <li key={t.to} className="flex-1">
            <NavLink
              to={t.to}
              end={t.to === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 py-2 text-xs ${
                  isActive ? 'text-teal-700 dark:text-teal-400' : 'text-stone-500 dark:text-stone-400'
                }`
              }
            >
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                <path d={t.icon} />
              </svg>
              {t.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function Shell() {
  const wizard = useIsWizard();
  const { pathname } = useLocation();
  const settingsRow = useLiveQuery(() => db.settings.get('main').then((r) => r ?? null));
  const habitCount = useLiveQuery(() => db.habits.count());
  // null = 還沒決定；打開 App 時有設 PIN 就先鎖住
  const [locked, setLocked] = useState<boolean | null>(null);

  useEffect(() => {
    if (settingsRow !== undefined && locked === null) setLocked(Boolean(settingsRow?.pinLock));
  }, [settingsRow, locked]);

  // 離開 App 超過一分鐘再回來就重新上鎖
  useEffect(() => {
    let hiddenAt = 0;
    const onChange = () => {
      if (document.hidden) hiddenAt = Date.now();
      else if (hiddenAt && Date.now() - hiddenAt > RELOCK_AFTER_MS) setLocked(true);
    };
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, []);

  if (settingsRow === undefined || habitCount === undefined || locked === null) return null;
  if (locked && settingsRow?.pinLock) {
    return <LockScreen stored={settingsRow.pinLock} onUnlock={() => setLocked(false)} />;
  }
  // 第一次使用（還沒完成引導、也沒有任何習慣）先進引導
  if (!settingsRow?.onboardingDone && habitCount === 0 && pathname !== '/welcome') {
    return <Navigate to="/welcome" replace />;
  }

  return (
    <>
      <main className={`mx-auto min-h-dvh max-w-md px-4 pt-[max(1rem,env(safe-area-inset-top))] ${wizard ? '' : 'pb-28'}`}>
        <Routes>
          <Route path="/" element={<Today />} />
          <Route path="/habits" element={<Habits />} />
          <Route path="/habits/new/:kind" element={<HabitWizard />} />
          <Route path="/habits/:id" element={<HabitDetail />} />
          <Route path="/habits/:id/edit" element={<HabitWizard />} />
          <Route path="/review" element={<Review />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/settings/reminders" element={<SettingsSubPage kind="reminders" />} />
          <Route path="/settings/identities" element={<SettingsSubPage kind="identities" />} />
          <Route path="/settings/scorecard" element={<SettingsSubPage kind="scorecard" />} />
          <Route path="/welcome" element={<Onboarding />} />
        </Routes>
      </main>
      <TabBar />
    </>
  );
}

export default function App() {
  return (
    <HashRouter>
      <Shell />
    </HashRouter>
  );
}
