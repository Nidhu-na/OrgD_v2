import React, { useEffect } from 'react';
import { useScheduleStore, getTodayWeekday } from './store/useScheduleStore';
import { SplashScreen } from './screens/SplashScreen';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { HomeScreen } from './screens/HomeScreen';
import { ScheduleEditorScreen } from './screens/ScheduleEditorScreen';
import { FocusModeScreen } from './screens/FocusModeScreen';
import { EveningReviewScreen } from './screens/EveningReviewScreen';
import { InsightsScreen } from './screens/InsightsScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { Navigation } from './components/Navigation';
import { Toast } from './components/Toast';
import { CompanionModal } from './components/CompanionModal';
import { TopRightNotificationBar } from './components/TopRightNotificationBar';
import { NotificationCenter } from './components/NotificationCenter';

import { notifications } from './lib/notifications';
import { timeToMinutes } from './lib/adaptiveEngine';
import { getActiveAtmosphereConfig } from './lib/atmosphere';
import { auth, loadUserDataFromFirestore } from './lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';

export default function App() {
  const currentScreen = useScheduleStore(state => state.currentScreen);
  const theme = useScheduleStore(state => state.theme);
  const atmospherePalette = useScheduleStore(state => state.atmospherePalette);
  const companionOpen = useScheduleStore(state => state.companionOpen);
  const setCompanionOpen = useScheduleStore(state => state.setCompanionOpen);
  const undo = useScheduleStore(state => state.undo);
  const redo = useScheduleStore(state => state.redo);

  const setUser = useScheduleStore(state => state.setUser);
  const loadCloudData = useScheduleStore(state => state.loadCloudData);

  const atmosphere = getActiveAtmosphereConfig(atmospherePalette);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  // Global Firebase Auth State Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        setUser({
          uid: fbUser.uid,
          email: fbUser.email,
          displayName: fbUser.displayName,
          photoURL: fbUser.photoURL,
        });

        const cloudData = await loadUserDataFromFirestore(fbUser.uid);
        if (cloudData) {
          loadCloudData(cloudData);
        }
      } else {
        setUser(null);
      }
    });
    return () => unsubscribe();
  }, [setUser, loadCloudData]);

  // Request notification permissions & initialize native Android scheduled alarms on mount
  useEffect(() => {
    notifications.requestPermission().then(() => {
      const state = useScheduleStore.getState();
      const today = getTodayWeekday();
      const todayBlocks = state.weeklySchedules[today] || [];
      notifications.scheduleDayBlocks(todayBlocks);
    });
  }, []);

  // Periodic App Background Loop: Hydration & Next Task Notifications
  useEffect(() => {
    const checkAppEvents = () => {
      const state = useScheduleStore.getState();
      const { preferences, isFocusRunning, addAppNotification } = state;

      if (!preferences.notificationsEnabled) return;

      const today = getTodayWeekday();
      const blocks = state.weeklySchedules[today] || [];
      const now = new Date();
      const currentMins = now.getHours() * 60 + now.getMinutes();

      // 1. Hourly Hydration Reminder (Skips meal hours & active focus sessions)
      if (preferences.waterRemindersEnabled !== false && !isFocusRunning) {
        const wakeMins = timeToMinutes(preferences.wakeTime || '07:00');
        const sleepMins = timeToMinutes(preferences.sleepTime || '23:00');

        if (currentMins >= wakeMins && currentMins <= sleepMins) {
          const isMealTime = blocks.some(b => {
            if (b.category !== 'meal') return false;
            const startMins = timeToMinutes(b.startTime);
            const endMins = timeToMinutes(b.endTime);
            return currentMins >= startMins && currentMins < endMins;
          });

          if (!isMealTime) {
            const currentHourKey = `${now.toISOString().split('T')[0]}-${now.getHours()}`;
            const lastWaterHour = localStorage.getItem('orgd_last_water_hour');

            if (lastWaterHour !== currentHourKey) {
              localStorage.setItem('orgd_last_water_hour', currentHourKey);
              const title = '💧 Hydration Alert 🌊';
              const body = 'Time to drink a glass of water! Stay energized & hydrated.';
              notifications.sendDirect(title, body);
              addAppNotification(title, body, 'nudge', 'alert');
            }
          }
        }
      }

      // 2. Upcoming Next Task Reminder (Triggers when task start time arrives or is within 2 minutes)
      const upcomingBlock = blocks.find(b => {
        if (b.completed) return false;
        const startMins = timeToMinutes(b.startTime);
        return currentMins >= startMins - 1 && currentMins <= startMins + 2;
      });

      if (upcomingBlock) {
        const todayStr = now.toISOString().split('T')[0];
        const notifKey = `orgd_notified_${upcomingBlock.id}_${todayStr}`;
        const alreadyNotified = localStorage.getItem(notifKey);

        if (!alreadyNotified) {
          localStorage.setItem(notifKey, 'true');
          const title = `Task Starting: ${upcomingBlock.title} 🚀`;
          const body = `Scheduled for ${upcomingBlock.startTime} (${upcomingBlock.durationMinutes}m). Ready to begin?`;
          notifications.sendDirect(title, body);
          addAppNotification(title, body, 'reminder', 'alert');
        }
      }
    };

    const interval = setInterval(checkAppEvents, 20000);
    checkAppEvents();
    return () => clearInterval(interval);
  }, []);

  // Global Ctrl+Z (Undo) and Ctrl+Y / Ctrl+Shift+Z (Redo) listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement;
      const isInput = activeEl && (
        activeEl.tagName === 'INPUT' ||
        activeEl.tagName === 'TEXTAREA' ||
        (activeEl as HTMLElement).isContentEditable
      );

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        if (!isInput) {
          e.preventDefault();
          undo();
        }
      } else if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))) {
        if (!isInput) {
          e.preventDefault();
          redo();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undo, redo]);

  const renderScreen = () => {
    switch (currentScreen) {
      case 'splash':
        return <SplashScreen />;
      case 'onboarding':
        return <OnboardingScreen />;
      case 'home':
        return <HomeScreen />;
      case 'schedule':
        return <ScheduleEditorScreen />;
      case 'review':
        return <EveningReviewScreen />;
      case 'insights':
        return <InsightsScreen />;
      case 'profile':
        return <ProfileScreen />;
      default:
        return <HomeScreen />;
    }
  };

  return (
    <div
      className={`min-h-screen font-sans antialiased relative transition-colors duration-500 overflow-x-hidden ${
        theme === 'dark' ? 'text-[#E6EDF7]' : 'text-[#1A2233]'
      }`}
      style={{
        backgroundColor: theme === 'dark' ? atmosphere.bgBase : '#F7F9FC',
      }}
    >
      {/* Atmospheric Ambient Glowing Light Orbs */}
      {theme === 'dark' && (
        <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
          <div
            className="cg-glow-orb-1"
            style={{ background: atmosphere.orb1 }}
          />
          <div
            className="cg-glow-orb-2"
            style={{ background: atmosphere.orb2 }}
          />
          <div
            className="cg-glow-orb-3"
            style={{ background: atmosphere.orb3 }}
          />
        </div>
      )}

      {/* Screen Content */}
      <div className="relative z-10">
        {renderScreen()}
      </div>

      <FocusModeScreen />
      <Navigation />
      <Toast />
      <TopRightNotificationBar />
      <NotificationCenter />
      <CompanionModal
        isOpen={companionOpen}
        onClose={() => setCompanionOpen(false)}
      />
    </div>
  );
}
