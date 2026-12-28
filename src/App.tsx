import React, { Suspense, lazy, useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  BarChart3,
  Bot,
  Dumbbell,
  Home,
  RefreshCw,
  User,
  WifiOff,
} from 'lucide-react';
import { registerSW } from 'virtual:pwa-register';
import { OnboardingModal } from './components/common/OnboardingModal';
import { HomeView } from './components/home/HomeView';
import { db } from './db/database';
import { seedDatabaseIfEmpty } from './db/seed';

const WorkoutView = lazy(() =>
  import('./components/workout/WorkoutView').then((m) => ({ default: m.WorkoutView }))
);
const CoachView = lazy(() =>
  import('./components/coach/CoachView').then((m) => ({ default: m.CoachView }))
);
const ProgressView = lazy(() =>
  import('./components/progress/ProgressView').then((m) => ({ default: m.ProgressView }))
);
const ProfileView = lazy(() =>
  import('./components/profile/ProfileView').then((m) => ({ default: m.ProfileView }))
);
const PublicSiteView = lazy(() =>
  import('./components/public/PublicSiteView').then((m) => ({ default: m.PublicSiteView }))
);

const TabSkeleton: React.FC = () => (
  <div className="space-y-4 pb-nav-safe pt-2" aria-busy="true" aria-label="Loading view">
    <div className="h-8 w-44 rounded-xl pf-skeleton" />
    <div className="h-32 w-full rounded-2xl pf-skeleton" />
    <div className="grid grid-cols-2 gap-3">
      <div className="h-24 rounded-2xl pf-skeleton" />
      <div className="h-24 rounded-2xl pf-skeleton" />
    </div>
  </div>
);

export type TabKey = 'home' | 'workout' | 'coach' | 'progress' | 'profile';

export const App: React.FC = () => {
  const [ready, setReady] = useState(false);
  const [publicSection, setPublicSection] = useState<
    'landing' | 'tools' | 'learn' | 'waitlist' | null
  >(() => {
    if (typeof window === 'undefined') return null;
    const h = window.location.hash;
    if (h.startsWith('#/tools')) return 'tools';
    if (h.startsWith('#/learn')) return 'learn';
    if (h.startsWith('#/waitlist')) return 'waitlist';
    if (h.startsWith('#/site')) return 'landing';
    return null;
  });
  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);
  const [profileInitialSection, setProfileInitialSection] = useState<
    'general' | 'habits' | undefined
  >(undefined);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [updateAvailable, setUpdateAvailable] = useState<(() => Promise<void>) | null>(
    null
  );

  useEffect(() => {
    seedDatabaseIfEmpty().then(() => {
      setReady(true);
      // Warm core Workout chunk so offline gym transitions never stall
      void import('./components/workout/WorkoutView');
    });
  }, []);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    const updateSW = registerSW({
      onNeedRefresh() {
        setUpdateAvailable(() => () => updateSW(true));
      },
    });

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const profile = useLiveQuery(() => db.userProfiles.toCollection().first(), [ready]);
  const settings = useLiveQuery(() => db.userSettings.toCollection().first(), [ready]);
  const activeSession = useLiveQuery(
    () =>
      db.workoutSessions
        .filter((s) => s.status === 'in_progress' || s.status === 'paused')
        .first(),
    [ready]
  );

  useEffect(() => {
    const pref = settings?.theme ?? 'dark';
    const isDark =
      pref === 'dark' ||
      (pref === 'system' &&
        window.matchMedia?.('(prefers-color-scheme: dark)').matches);
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.classList.toggle('reduced-motion', Boolean(settings?.reducedMotion));
    document.documentElement.classList.toggle('font-scale-large', settings?.fontScale === 'large');
  }, [settings?.theme, settings?.reducedMotion, settings?.fontScale]);

  if (publicSection) {
    return (
      <Suspense fallback={<TabSkeleton />}>
        <PublicSiteView
          initialSection={publicSection}
          onEnterApp={() => {
            window.location.hash = '';
            setPublicSection(null);
          }}
        />
      </Suspense>
    );
  }

  if (!ready || !profile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--vf-bg)] text-[var(--vf-text)]">
        <div className="text-center space-y-2">
          <div className="w-10 h-10 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin mx-auto" />
          <p className="text-xs font-semibold tracking-wider uppercase text-emerald-400">
            Loading Personall Fitness
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--vf-bg)] text-[var(--vf-text)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-3 focus:py-2 focus:rounded-lg focus:bg-emerald-500 focus:text-black focus:font-bold focus:text-xs"
      >
        Skip to main content
      </a>
      <main id="main-content" className="max-w-lg mx-auto px-4 pt-safe">
        {!isOnline && (
          <div className="mb-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 flex items-center gap-2 text-xs text-amber-300">
            <WifiOff className="w-4 h-4 shrink-0" />
            <span>Offline mode — workouts, coach & habits save locally on your device.</span>
          </div>
        )}

        {updateAvailable && !activeSession && (
          <div className="mb-3 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 flex items-center justify-between gap-2 text-xs">
            <span className="font-medium text-emerald-300">App update ready</span>
            <button
              type="button"
              onClick={() => updateAvailable()}
              className="min-h-[34px] px-3 rounded-lg bg-emerald-500 text-black font-bold flex items-center gap-1"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Update</span>
            </button>
          </div>
        )}

        <Suspense fallback={<TabSkeleton />}>
          <div key={activeTab} className="pf-fade-in">
            {activeTab === 'home' && (
              <HomeView
                onStartWorkout={(tplId) => {
                  setSelectedTemplateId(tplId ?? null);
                  setActiveTab('workout');
                }}
                onNavigateTab={(tab, section) => {
                  if (tab === 'profile' && section === 'habits') {
                    setProfileInitialSection('habits');
                  } else {
                    setProfileInitialSection(undefined);
                  }
                  setActiveTab(tab);
                }}
              />
            )}
            {activeTab === 'workout' && (
              <WorkoutView selectedTemplateId={selectedTemplateId} />
            )}
            {activeTab === 'coach' && <CoachView />}
            {activeTab === 'progress' && <ProgressView />}
            {activeTab === 'profile' && (
              <ProfileView initialSection={profileInitialSection} />
            )}
          </div>
        </Suspense>
      </main>

      <nav
        aria-label="Primary navigation"
        className="no-print fixed bottom-0 inset-x-0 z-30 border-t border-[var(--vf-border)] bg-[var(--vf-surface)]/95 backdrop-blur pb-safe"
      >
        <div className="max-w-lg mx-auto grid grid-cols-5">
          {(
            [
              ['home', 'Home', Home],
              ['workout', 'Workout', Dumbbell],
              ['coach', 'Coach', Bot],
              ['progress', 'Progress', BarChart3],
              ['profile', 'Profile', User],
            ] as Array<[TabKey, string, React.ComponentType<{ className?: string }>]>
          ).map(([key, label, Icon]) => {
            const active = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => {
                  setProfileInitialSection(undefined);
                  setActiveTab(key);
                }}
                className={`min-h-[56px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition ${
                  active ? 'text-emerald-400' : 'text-[var(--vf-text-muted)]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {!profile.onboardingCompleted && (
        <OnboardingModal profile={profile} onComplete={() => {}} />
      )}
    </div>
  );
};
