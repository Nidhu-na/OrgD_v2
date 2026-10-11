import { create } from 'zustand';
import { ScheduleBlock, UserPreferences, FocusSession, EveningReview, AuthUser, AtmospherePalette, AppNotificationItem, NotificationCategory, DayOfWeek, DAYS_OF_WEEK } from '../types';
import { generateInitialSchedule, shiftDownstreamBlocks, reshuffleSchedule, minutesToTime, timeToMinutes } from '../lib/adaptiveEngine';
import { sound } from '../lib/sound';
import { notifications } from '../lib/notifications';
import { syncBlockToFirestore, syncUserProfile, syncSessionToFirestore, syncReviewToFirestore, syncAllToFirestore } from '../lib/firebase';

interface ScheduleState {
  // Navigation & UI
  currentScreen: 'splash' | 'onboarding' | 'home' | 'schedule' | 'focus' | 'review' | 'insights' | 'profile';
  theme: 'dark' | 'light';
  atmospherePalette: AtmospherePalette;
  setAtmospherePalette: (palette: AtmospherePalette) => void;
  toast: { message: string; visible: boolean } | null;
  companionOpen: boolean;
  setCompanionOpen: (open: boolean) => void;

  // Auth
  user: AuthUser | null;
  setUser: (user: AuthUser | null) => void;

  // Onboarding
  hasCompletedOnboarding: boolean;
  preferences: UserPreferences;
  updatePreferences: (prefs: Partial<UserPreferences>) => void;

  // Schedule
  selectedDay: DayOfWeek;
  setSelectedDay: (day: DayOfWeek) => void;
  weeklySchedules: Record<DayOfWeek, ScheduleBlock[]>;
  copyScheduleToDay: (fromDay: DayOfWeek, toDay: DayOfWeek) => void;
  blocks: ScheduleBlock[];
  selectedBlockId: string | null;

  // History & Undo/Redo
  history: ScheduleBlock[][];
  historyIndex: number;
  canUndo: boolean;
  canRedo: boolean;
  undo: () => void;
  redo: () => void;

  // Focus Mode
  activeFocusBlockId: string | null;
  focusSecondsRemaining: number;
  focusInitialSeconds: number;
  isFocusRunning: boolean;
  focusElapsedSeconds: number;

  // History & Metrics
  focusSessions: FocusSession[];
  eveningReviews: EveningReview[];

  // App Notifications log & Center
  appNotifications: AppNotificationItem[];
  activeNotificationBar: AppNotificationItem | null;
  notificationCenterOpen: boolean;
  setNotificationCenterOpen: (open: boolean) => void;
  dismissNotificationBar: () => void;
  addAppNotification: (title: string, message: string, category?: NotificationCategory, type?: 'info' | 'success' | 'alert' | 'reminder') => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  deleteNotification: (id: string) => void;
  clearAllNotifications: () => void;
  triggerTestNudge: () => void;

  // Actions
  setScreen: (screen: 'splash' | 'onboarding' | 'home' | 'schedule' | 'focus' | 'review' | 'insights' | 'profile') => void;
  toggleTheme: () => void;
  completeOnboarding: (prefs: Partial<UserPreferences>) => void;
  showToast: (message: string) => void;
  hideToast: () => void;

  // Schedule Manipulation
  updateBlock: (id: string, updates: Partial<ScheduleBlock>, cascadeShift?: boolean) => void;
  addBlock: (block: Omit<ScheduleBlock, 'id'>) => void;
  removeBlock: (id: string) => void;
  removeAllBlocks: () => void;
  reorderBlocks: (startIndex: number, endIndex: number) => void;
  toggleBlockComplete: (id: string, day?: DayOfWeek) => void;
  reshuffleDay: (day?: DayOfWeek) => void;
  importScheduleBlocks: (blocks: ScheduleBlock[]) => void;

  // Focus Mode
  startFocus: (blockId: string) => void;
  pauseFocus: () => void;
  resumeFocus: () => void;
  tickFocus: () => void;
  finishFocus: (completed?: boolean) => void;
  exitFocus: () => void;
  syncFocusToRealTime: () => void;

  // Evening Review
  submitEveningReview: (energy: 1 | 2 | 3 | 4 | 5, mood: 'peaceful' | 'productive' | 'tired' | 'stressed' | 'energized', completionRate: number, notes?: string, wins?: string[], aiInsight?: string) => void;
  prebuildTomorrow: () => void;
  loadCloudData: (cloudData: any) => void;
  resetToFreshApp: () => void;
}

const getInitialNotifications = (): AppNotificationItem[] => {
  try {
    const saved = localStorage.getItem('orgd_app_notifications');
    if (saved) return JSON.parse(saved);
  } catch {}
  return [];
};

const DEFAULT_PREFERENCES: UserPreferences = {
  userName: 'Planner User',
  userEmail: 'user@example.com',
  wakeTime: '07:00',
  sleepTime: '23:00',
  workStart: '09:00',
  workEnd: '17:00',
  topPriorities: ['Core Product Architecture', 'Client Presentation Deck', 'Evening Fitness & Wellness'],
  theme: 'dark',
  notificationsEnabled: true,
  waterRemindersEnabled: true,
  notificationCountToday: 0,
  lastNotificationDate: new Date().toISOString().split('T')[0],
};

const INITIAL_SCHEDULE = generateInitialSchedule(DEFAULT_PREFERENCES);

export const getTodayWeekday = (): DayOfWeek => {
  const days: DayOfWeek[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return days[new Date().getDay()];
};

const getInitialOnboardingStatus = (): boolean => {
  try {
    const savedState = localStorage.getItem('orgd_state_v1');
    if (savedState) {
      const parsed = JSON.parse(savedState);
      if (typeof parsed.hasCompletedOnboarding === 'boolean') {
        return parsed.hasCompletedOnboarding;
      }
    }
    return localStorage.getItem('orgd_has_completed_onboarding') === 'true';
  } catch {}
  return false;
};

const getInitialPreferences = (): UserPreferences => {
  try {
    const savedState = localStorage.getItem('orgd_state_v1');
    if (savedState?.preferences) return { ...DEFAULT_PREFERENCES, ...savedState.preferences };
    const saved = localStorage.getItem('orgd_preferences');
    if (saved) return { ...DEFAULT_PREFERENCES, ...JSON.parse(saved) };
  } catch {}
  return DEFAULT_PREFERENCES;
};

const getInitialUser = (): AuthUser | null => {
  try {
    const savedState = localStorage.getItem('orgd_state_v1');
    if (savedState?.user) return savedState.user;
    const saved = localStorage.getItem('orgd_user');
    if (saved) return JSON.parse(saved);
  } catch {}
  return null;
};

const getInitialFocusSessions = (): FocusSession[] => {
  try {
    const savedState = localStorage.getItem('orgd_state_v1');
    if (savedState?.focusSessions) return savedState.focusSessions;
    const saved = localStorage.getItem('orgd_focus_sessions');
    if (saved) return JSON.parse(saved);
  } catch {}
  return [];
};

const getInitialEveningReviews = (): EveningReview[] => {
  try {
    const savedState = localStorage.getItem('orgd_state_v1');
    if (savedState?.eveningReviews) return savedState.eveningReviews;
    const saved = localStorage.getItem('orgd_evening_reviews');
    if (saved) return JSON.parse(saved);
  } catch {}
  return [];
};

const getInitialWeeklyState = () => {
  const today = getTodayWeekday();
  const defaultWeekly: Record<DayOfWeek, ScheduleBlock[]> = {
    Sun: [],
    Mon: [],
    Tue: [],
    Wed: [],
    Thu: [],
    Fri: [],
    Sat: [],
  };

  try {
    const savedState = localStorage.getItem('orgd_state_v1');
    if (savedState) {
      const parsed = JSON.parse(savedState);
      if (parsed.weeklySchedules && typeof parsed.weeklySchedules === 'object') {
        const weekly = { ...defaultWeekly, ...parsed.weeklySchedules };
        const savedDay = parsed.selectedDay || (localStorage.getItem('orgd_selected_day') as DayOfWeek) || today;
        return {
          selectedDay: savedDay,
          weeklySchedules: weekly,
          currentBlocks: weekly[savedDay] || [],
        };
      }
    }

    const saved = localStorage.getItem('orgd_weekly_schedules');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object') {
        const weekly = { ...defaultWeekly, ...parsed };
        const savedDay = (localStorage.getItem('orgd_selected_day') as DayOfWeek) || today;
        return {
          selectedDay: savedDay,
          weeklySchedules: weekly,
          currentBlocks: weekly[savedDay] || [],
        };
      }
    }
  } catch {}

  defaultWeekly[today] = INITIAL_SCHEDULE;
  return {
    selectedDay: today,
    weeklySchedules: defaultWeekly,
    currentBlocks: INITIAL_SCHEDULE,
  };
};

const initialWeekly = getInitialWeeklyState();
const initialHasCompletedOnboarding = getInitialOnboardingStatus();

export const useScheduleStore = create<ScheduleState>((set, get) => ({
  appNotifications: getInitialNotifications(),
  activeNotificationBar: null,
  notificationCenterOpen: false,
  setNotificationCenterOpen: (open) => set({ notificationCenterOpen: open }),
  dismissNotificationBar: () => set({ activeNotificationBar: null }),

  addAppNotification: (title, message, category = 'system', type = 'info') => {
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    const newNotif: AppNotificationItem = {
      id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      title,
      message,
      timestamp: timeStr,
      createdAt: Date.now(),
      read: false,
      category,
      type,
    };
    const updated = [newNotif, ...get().appNotifications].slice(0, 50);
    try {
      localStorage.setItem('orgd_app_notifications', JSON.stringify(updated));
    } catch {}

    const shouldPopUp = type === 'alert' || category === 'nudge';
    set({
      appNotifications: updated,
      ...(shouldPopUp ? { activeNotificationBar: newNotif } : {}),
    });

    // Auto-dismiss top-right alert bar after 4.5 seconds
    if (shouldPopUp) {
      setTimeout(() => {
        if (get().activeNotificationBar?.id === newNotif.id) {
          set({ activeNotificationBar: null });
        }
      }, 4500);
    }
  },

  markNotificationRead: (id) => {
    const updated = get().appNotifications.map(n => n.id === id ? { ...n, read: true } : n);
    try {
      localStorage.setItem('orgd_app_notifications', JSON.stringify(updated));
    } catch {}
    set({ appNotifications: updated });
  },

  markAllNotificationsRead: () => {
    const updated = get().appNotifications.map(n => ({ ...n, read: true }));
    try {
      localStorage.setItem('orgd_app_notifications', JSON.stringify(updated));
    } catch {}
    set({ appNotifications: updated });
  },

  deleteNotification: (id) => {
    const updated = get().appNotifications.filter(n => n.id !== id);
    try {
      localStorage.setItem('orgd_app_notifications', JSON.stringify(updated));
    } catch {}
    set({ appNotifications: updated });
  },

  clearAllNotifications: () => {
    try {
      localStorage.setItem('orgd_app_notifications', JSON.stringify([]));
    } catch {}
    set({ appNotifications: [], activeNotificationBar: null });
  },

  triggerTestNudge: () => {
    const sampleNudges = [
      { title: '⚡ Peak Energy Window', message: 'Your deep work productivity is highest right now. Eliminate distractions!', category: 'nudge' as NotificationCategory },
      { title: '💧 Hydration Nudge', message: 'Time to drink a fresh glass of water to keep your brain focused and clear.', category: 'nudge' as NotificationCategory },
      { title: '🎯 Priorities Focus', message: 'Remember to complete your Top Daily Priorities before evening review.', category: 'nudge' as NotificationCategory },
      { title: '⏱️ Focus Milestone', message: 'Great job maintaining your daily focus streaks! Keep going strong.', category: 'focus' as NotificationCategory },
    ];
    const picked = sampleNudges[Math.floor(Math.random() * sampleNudges.length)];
    get().addAppNotification(picked.title, picked.message, picked.category, 'info');
  },

  currentScreen: initialHasCompletedOnboarding ? 'home' : 'splash',
  theme: 'dark',
  atmospherePalette: (localStorage.getItem('orgd_atmosphere_palette') as AtmospherePalette) || 'cosmic_aurora',
  setAtmospherePalette: (palette: AtmospherePalette) => {
    localStorage.setItem('orgd_atmosphere_palette', palette);
    set({ atmospherePalette: palette });
    sound.tap();
  },
  toast: null,
  companionOpen: false,
  setCompanionOpen: (open) => set({ companionOpen: open }),

  user: getInitialUser(),
  setUser: (user) => {
    try {
      if (user) {
        localStorage.setItem('orgd_user', JSON.stringify(user));
      } else {
        localStorage.removeItem('orgd_user');
      }
    } catch {}
    set({ user });
  },

  hasCompletedOnboarding: initialHasCompletedOnboarding,
  preferences: getInitialPreferences(),

  selectedDay: initialWeekly.selectedDay,
  setSelectedDay: (day) => {
    const weekly = get().weeklySchedules;
    const dayBlocks = weekly[day] || [];
    try {
      localStorage.setItem('orgd_selected_day', day);
    } catch {}
    set({
      selectedDay: day,
      blocks: dayBlocks,
      history: [dayBlocks],
      historyIndex: 0,
      canUndo: false,
      canRedo: false,
    });
    sound.tap();
  },

  weeklySchedules: initialWeekly.weeklySchedules,

  copyScheduleToDay: (fromDay, toDay) => {
    const weekly = get().weeklySchedules;
    const sourceBlocks = weekly[fromDay] || [];
    const copiedBlocks = sourceBlocks.map((b, idx) => ({
      ...b,
      id: `block-${toDay.toLowerCase()}-${Date.now()}-${idx}`,
      completed: false,
    }));
    const updatedWeekly = {
      ...weekly,
      [toDay]: copiedBlocks,
    };
    try {
      localStorage.setItem('orgd_weekly_schedules', JSON.stringify(updatedWeekly));
    } catch {}

    const currentSelected = get().selectedDay;
    const isCurrent = currentSelected === toDay;
    set({
      weeklySchedules: updatedWeekly,
      ...(isCurrent ? { blocks: copiedBlocks, history: [copiedBlocks], historyIndex: 0 } : {}),
    });
    get().showToast(`Copied schedule from ${fromDay} to ${toDay}!`);
    sound.focusComplete();
  },

  blocks: initialWeekly.currentBlocks,
  selectedBlockId: null,

  // Undo / Redo history initialization
  history: [initialWeekly.currentBlocks],
  historyIndex: 0,
  canUndo: false,
  canRedo: false,

  undo: () => {
    const { history, historyIndex, selectedDay, weeklySchedules } = get();
    if (historyIndex > 0) {
      const prevIndex = historyIndex - 1;
      const prevBlocks = history[prevIndex];
      const updatedWeekly = {
        ...weeklySchedules,
        [selectedDay]: prevBlocks,
      };
      try {
        localStorage.setItem('orgd_weekly_schedules', JSON.stringify(updatedWeekly));
      } catch {}

      set({
        blocks: prevBlocks,
        weeklySchedules: updatedWeekly,
        historyIndex: prevIndex,
        canUndo: prevIndex > 0,
        canRedo: true,
      });
      get().showToast('Undid schedule change.');
      sound.tap();
    } else {
      get().showToast('Nothing to undo.');
    }
  },

  redo: () => {
    const { history, historyIndex, selectedDay, weeklySchedules } = get();
    if (historyIndex < history.length - 1) {
      const nextIndex = historyIndex + 1;
      const nextBlocks = history[nextIndex];
      const updatedWeekly = {
        ...weeklySchedules,
        [selectedDay]: nextBlocks,
      };
      try {
        localStorage.setItem('orgd_weekly_schedules', JSON.stringify(updatedWeekly));
      } catch {}

      set({
        blocks: nextBlocks,
        weeklySchedules: updatedWeekly,
        historyIndex: nextIndex,
        canUndo: true,
        canRedo: nextIndex < history.length - 1,
      });
      get().showToast('Redid schedule change.');
      sound.tap();
    }
  },

  activeFocusBlockId: null,
  focusSecondsRemaining: 25 * 60,
  focusInitialSeconds: 25 * 60,
  isFocusRunning: false,
  focusElapsedSeconds: 0,

  focusSessions: getInitialFocusSessions(),
  eveningReviews: getInitialEveningReviews(),

  setScreen: (screen) => {
    sound.tap();
    set({ currentScreen: screen });
  },

  toggleTheme: () => {
    set((state) => {
      const next = state.theme === 'dark' ? 'light' : 'dark';
      if (typeof document !== 'undefined') {
        if (next === 'dark') {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }
      }
      sound.tap();
      return { theme: next };
    });
  },

  showToast: (message) => {
    set({ toast: { message, visible: true } });
    setTimeout(() => {
      if (get().toast?.message === message) {
        set({ toast: null });
      }
    }, 2800);
  },

  hideToast: () => set({ toast: null }),

  completeOnboarding: (prefs) => {
    const updatedPrefs = { ...get().preferences, ...prefs };
    try {
      localStorage.setItem('orgd_has_completed_onboarding', 'true');
      localStorage.setItem('orgd_preferences', JSON.stringify(updatedPrefs));
    } catch {}

    const currentWeekly = get().weeklySchedules;
    const currentDay = get().selectedDay;
    const existingDayBlocks = currentWeekly[currentDay] || [];

    let newSchedule = existingDayBlocks;
    let updatedWeekly = currentWeekly;

    if (existingDayBlocks.length === 0) {
      newSchedule = generateInitialSchedule(updatedPrefs);
      updatedWeekly = {
        ...currentWeekly,
        [currentDay]: newSchedule,
      };
      try {
        localStorage.setItem('orgd_weekly_schedules', JSON.stringify(updatedWeekly));
      } catch {}
    }

    set({
      preferences: updatedPrefs,
      hasCompletedOnboarding: true,
      weeklySchedules: updatedWeekly,
      blocks: newSchedule,
      history: [newSchedule],
      historyIndex: 0,
      canUndo: false,
      canRedo: false,
      currentScreen: 'home'
    });
    get().showToast("Schedule generated. Let's make today count.");
    sound.focusStart();
  },

  updatePreferences: (newPrefs) => {
    set((state) => {
      const updated = { ...state.preferences, ...newPrefs };
      try {
        localStorage.setItem('orgd_preferences', JSON.stringify(updated));
      } catch {}
      return { preferences: updated };
    });
    get().showToast('Profile preferences updated.');
    sound.tap();
  },

  updateBlock: (id, updates, cascadeShift = true) => {
    set((state) => {
      let newBlocks = state.blocks.map(b => b.id === id ? { ...b, ...updates } : b);
      if (cascadeShift && updates.durationMinutes !== undefined) {
        newBlocks = shiftDownstreamBlocks(newBlocks, id, updates.durationMinutes);
      }
      const updatedWeekly = {
        ...state.weeklySchedules,
        [state.selectedDay]: newBlocks,
      };
      try {
        localStorage.setItem('orgd_weekly_schedules', JSON.stringify(updatedWeekly));
      } catch {}

      const newHistory = state.history.slice(0, state.historyIndex + 1);
      newHistory.push(newBlocks);
      if (newHistory.length > 30) newHistory.shift();
      return {
        blocks: newBlocks,
        weeklySchedules: updatedWeekly,
        history: newHistory,
        historyIndex: newHistory.length - 1,
        canUndo: true,
        canRedo: false,
      };
    });
  },

  addBlock: (newBlockData) => {
    set((state) => {
      const id = `block-${Date.now()}`;
      const block: ScheduleBlock = { ...newBlockData, id };
      const newBlocks = [...state.blocks, block].sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
      const updatedWeekly = {
        ...state.weeklySchedules,
        [state.selectedDay]: newBlocks,
      };
      try {
        localStorage.setItem('orgd_weekly_schedules', JSON.stringify(updatedWeekly));
      } catch {}

      const newHistory = state.history.slice(0, state.historyIndex + 1);
      newHistory.push(newBlocks);
      if (newHistory.length > 30) newHistory.shift();
      return {
        blocks: newBlocks,
        weeklySchedules: updatedWeekly,
        history: newHistory,
        historyIndex: newHistory.length - 1,
        canUndo: true,
        canRedo: false,
      };
    });
    get().showToast('Block added (Ctrl+Z to undo).');
  },

  removeBlock: (id) => {
    set((state) => {
      const newBlocks = state.blocks.filter(b => b.id !== id);
      const updatedWeekly = {
        ...state.weeklySchedules,
        [state.selectedDay]: newBlocks,
      };
      try {
        localStorage.setItem('orgd_weekly_schedules', JSON.stringify(updatedWeekly));
      } catch {}

      const newHistory = state.history.slice(0, state.historyIndex + 1);
      newHistory.push(newBlocks);
      if (newHistory.length > 30) newHistory.shift();
      return {
        blocks: newBlocks,
        weeklySchedules: updatedWeekly,
        history: newHistory,
        historyIndex: newHistory.length - 1,
        canUndo: true,
        canRedo: false,
      };
    });
    get().showToast('Block removed (Ctrl+Z to undo).');
  },

  removeAllBlocks: () => {
    sound.tap();
    set((state) => {
      const updatedWeekly = {
        ...state.weeklySchedules,
        [state.selectedDay]: [],
      };
      try {
        localStorage.setItem('orgd_weekly_schedules', JSON.stringify(updatedWeekly));
      } catch {}

      const newHistory = state.history.slice(0, state.historyIndex + 1);
      newHistory.push([]);
      return {
        blocks: [],
        weeklySchedules: updatedWeekly,
        history: newHistory,
        historyIndex: newHistory.length - 1,
        canUndo: true,
        canRedo: false,
        activeFocusBlockId: null,
        isFocusRunning: false
      };
    });
    get().showToast(`Cleared all tasks from ${get().selectedDay} schedule.`);
  },

  reorderBlocks: (startIndex, endIndex) => {
    set((state) => {
      const result = Array.from(state.blocks);
      const [removed] = result.splice(startIndex, 1);
      result.splice(endIndex, 0, removed);

      if (result.length > 0) {
        let cursor = timeToMinutes(result[0].startTime);
        for (let i = 0; i < result.length; i++) {
          result[i].startTime = minutesToTime(cursor);
          cursor += result[i].durationMinutes;
          result[i].endTime = minutesToTime(cursor);
        }
      }

      const updatedWeekly = {
        ...state.weeklySchedules,
        [state.selectedDay]: result,
      };
      try {
        localStorage.setItem('orgd_weekly_schedules', JSON.stringify(updatedWeekly));
      } catch {}

      const newHistory = state.history.slice(0, state.historyIndex + 1);
      newHistory.push(result);
      if (newHistory.length > 30) newHistory.shift();
      return {
        blocks: result,
        weeklySchedules: updatedWeekly,
        history: newHistory,
        historyIndex: newHistory.length - 1,
        canUndo: true,
        canRedo: false,
      };
    });
  },

  toggleBlockComplete: (id, day) => {
    const targetDay = day || get().selectedDay;
    const targetDayBlocks = get().weeklySchedules[targetDay] || [];
    const target = targetDayBlocks.find(b => b.id === id);
    if (target && !target.completed) {
      sound.focusComplete();
      const nextPending = targetDayBlocks.find(nb => nb.id !== id && !nb.completed);
      get().addAppNotification(
        'Task Completed',
        `Completed "${target.title}". ${nextPending ? `Up next: ${nextPending.title} at ${nextPending.startTime}.` : 'All tasks completed for today!'}`,
        'success'
      );
    }

    set((state) => {
      const dayBlocks = state.weeklySchedules[targetDay] || [];
      const updated = dayBlocks.map(b => {
        if (b.id === id) {
          return { ...b, completed: !b.completed };
        }
        return b;
      });

      const updatedWeekly = {
        ...state.weeklySchedules,
        [targetDay]: updated,
      };
      try {
        localStorage.setItem('orgd_weekly_schedules', JSON.stringify(updatedWeekly));
      } catch {}

      const isCurrentSelected = state.selectedDay === targetDay;
      const newHistory = state.history.slice(0, state.historyIndex + 1);
      if (isCurrentSelected) {
        newHistory.push(updated);
        if (newHistory.length > 30) newHistory.shift();
      }

      return {
        weeklySchedules: updatedWeekly,
        ...(isCurrentSelected ? {
          blocks: updated,
          history: newHistory,
          historyIndex: newHistory.length - 1,
          canUndo: true,
          canRedo: false,
        } : {}),
      };
    });
  },

  reshuffleDay: (day) => {
    const targetDay = day || get().selectedDay;
    const targetDayBlocks = get().weeklySchedules[targetDay] || [];
    const { preferences, activeFocusBlockId } = get();
    const result = reshuffleSchedule(targetDayBlocks, undefined, preferences.sleepTime, activeFocusBlockId);
    set((state) => {
      const updatedWeekly = {
        ...state.weeklySchedules,
        [targetDay]: result.updatedBlocks,
      };
      try {
        localStorage.setItem('orgd_weekly_schedules', JSON.stringify(updatedWeekly));
      } catch {}

      const newHistory = state.history.slice(0, state.historyIndex + 1);
      newHistory.push(result.updatedBlocks);
      if (newHistory.length > 30) newHistory.shift();

      return {
        selectedDay: targetDay,
        weeklySchedules: updatedWeekly,
        blocks: result.updatedBlocks,
        history: newHistory,
        historyIndex: newHistory.length - 1,
        canUndo: true,
        canRedo: false,
      };
    });
    get().showToast(`${result.message}`);
    sound.tap();
  },

  importScheduleBlocks: (newBlocks) => {
    set((state) => {
      const updatedWeekly = {
        ...state.weeklySchedules,
        [state.selectedDay]: newBlocks,
      };
      try {
        localStorage.setItem('orgd_weekly_schedules', JSON.stringify(updatedWeekly));
      } catch {}

      const newHistory = state.history.slice(0, state.historyIndex + 1);
      newHistory.push(newBlocks);
      if (newHistory.length > 30) newHistory.shift();
      return {
        blocks: newBlocks,
        weeklySchedules: updatedWeekly,
        history: newHistory,
        historyIndex: newHistory.length - 1,
        canUndo: false,
        canRedo: false,
      };
    });
    get().showToast('Schedule imported successfully (Ctrl+Z to undo).');
    sound.tap();
  },

  startFocus: (blockId) => {
    const today = getTodayWeekday();
    const { blocks, weeklySchedules, selectedDay } = get();
    let block = blocks.find(b => b.id === blockId);
    if (!block) {
      block = (weeklySchedules[today] || []).find(b => b.id === blockId) || (weeklySchedules[selectedDay] || []).find(b => b.id === blockId);
    }
    if (!block) return;

    sound.focusStart();
    get().addAppNotification(
      'Focus Session Started',
      `Currently focusing on "${block.title}" (${block.durationMinutes}m).`,
      'info'
    );
    const durationSeconds = block.durationMinutes * 60;

    // Automatically calculate real-time elapsed and remaining seconds
    const now = new Date();
    const currentMins = now.getHours() * 60 + now.getMinutes();
    const currentSecs = now.getSeconds();
    const startMins = timeToMinutes(block.startTime);
    const endMins = timeToMinutes(block.endTime);

    let elapsedSecs = 0;
    let remainingSecs = durationSeconds;

    if (currentMins >= startMins && currentMins < endMins) {
      const elapsedM = currentMins - startMins;
      elapsedSecs = elapsedM * 60 + currentSecs;
      remainingSecs = Math.max(1, (endMins - currentMins) * 60 - currentSecs);
    } else if (currentMins >= endMins) {
      const elapsedM = currentMins - startMins;
      elapsedSecs = elapsedM * 60 + currentSecs;
      remainingSecs = 0;
    }

    set({
      activeFocusBlockId: blockId,
      focusInitialSeconds: durationSeconds,
      focusSecondsRemaining: remainingSecs,
      focusElapsedSeconds: elapsedSecs,
      isFocusRunning: true
    });
  },

  syncFocusToRealTime: () => {
    const { activeFocusBlockId, blocks, weeklySchedules } = get();
    if (!activeFocusBlockId) return;

    const today = getTodayWeekday();
    const block = blocks.find(b => b.id === activeFocusBlockId) || (weeklySchedules[today] || []).find(b => b.id === activeFocusBlockId);
    if (!block) return;

    const now = new Date();
    const currentMins = now.getHours() * 60 + now.getMinutes();
    const currentSecs = now.getSeconds();
    const startMins = timeToMinutes(block.startTime);
    const endMins = timeToMinutes(block.endTime);

    const durationSeconds = block.durationMinutes * 60;
    let elapsedSecs = 0;
    let remainingSecs = durationSeconds;

    if (currentMins >= startMins && currentMins < endMins) {
      const elapsedM = currentMins - startMins;
      elapsedSecs = elapsedM * 60 + currentSecs;
      remainingSecs = Math.max(1, (endMins - currentMins) * 60 - currentSecs);
    } else if (currentMins >= endMins) {
      const elapsedM = currentMins - startMins;
      elapsedSecs = elapsedM * 60 + currentSecs;
      remainingSecs = 0;
    }

    set({
      focusSecondsRemaining: remainingSecs,
      focusElapsedSeconds: elapsedSecs
    });
    get().showToast('Timer auto-adjusted to current time.');
  },

  pauseFocus: () => {
    sound.tap();
    set({ isFocusRunning: false });
  },

  resumeFocus: () => {
    sound.tap();
    set({ isFocusRunning: true });
  },

  tickFocus: () => {
    const { isFocusRunning, focusSecondsRemaining, focusElapsedSeconds } = get();
    if (!isFocusRunning) return;

    if (focusSecondsRemaining <= 1) {
      get().finishFocus(true);
    } else {
      set({
        focusSecondsRemaining: focusSecondsRemaining - 1,
        focusElapsedSeconds: focusElapsedSeconds + 1
      });
    }
  },

  finishFocus: (completed = true) => {
    const { activeFocusBlockId, focusElapsedSeconds, blocks, focusSessions, weeklySchedules, selectedDay } = get();
    sound.focusComplete();

    const actualMins = Math.max(1, Math.round(focusElapsedSeconds / 60));
    const today = getTodayWeekday();
    const todayBlocks = weeklySchedules[today] || [];
    const targetBlock = blocks.find(b => b.id === activeFocusBlockId) || todayBlocks.find(b => b.id === activeFocusBlockId);

    if (targetBlock) {
      const newSession: FocusSession = {
        id: `session-${Date.now()}`,
        blockId: targetBlock.id,
        blockTitle: targetBlock.title,
        category: targetBlock.category,
        startedAt: new Date(Date.now() - focusElapsedSeconds * 1000).toISOString(),
        endedAt: new Date().toISOString(),
        durationMinutes: actualMins,
        completed
      };

      // 1. Update blocks in current active view
      let updatedBlocks = blocks.map(b => 
        b.id === activeFocusBlockId ? { ...b, completed: true, actualDurationMinutes: actualMins } : b
      );
      if (actualMins > targetBlock.durationMinutes) {
        updatedBlocks = shiftDownstreamBlocks(updatedBlocks, targetBlock.id, actualMins);
        get().showToast(`Nice work. ${actualMins} focused minutes. Schedule adjusted.`);
      } else {
        get().showToast(`Nice work. ${actualMins} focused minutes.`);
      }

      // 2. Also update today's blocks in weeklySchedules
      let updatedTodayBlocks = todayBlocks.map(b =>
        b.id === activeFocusBlockId ? { ...b, completed: true, actualDurationMinutes: actualMins } : b
      );
      if (actualMins > targetBlock.durationMinutes) {
        updatedTodayBlocks = shiftDownstreamBlocks(updatedTodayBlocks, targetBlock.id, actualMins);
      }

      const updatedWeekly: Record<DayOfWeek, ScheduleBlock[]> = {
        ...weeklySchedules,
        [today]: updatedTodayBlocks,
        [selectedDay]: updatedBlocks,
      };

      try {
        localStorage.setItem('orgd_weekly_schedules', JSON.stringify(updatedWeekly));
      } catch {}

      // Re-schedule daily alarms now that this task is complete
      notifications.scheduleDayBlocks(updatedTodayBlocks);

      // Send completion and next task notifications
      const currentIndex = updatedTodayBlocks.findIndex(b => b.id === activeFocusBlockId);
      const nextBlock = updatedTodayBlocks.slice(currentIndex + 1).find(b => !b.completed);

      notifications.sendDirect(
        `Task Completed: ${targetBlock.title} 🎉`,
        nextBlock ? `Up Next: ${nextBlock.title} at ${nextBlock.startTime} 🚀` : `All tasks completed for today!`
      );

      get().addAppNotification(
        'Task Completed',
        `Completed "${targetBlock.title}". ${nextBlock ? `Up next: ${nextBlock.title} at ${nextBlock.startTime}.` : 'All tasks completed for today!'}`,
        'success'
      );

      set((state) => {
        const newHistory = state.history.slice(0, state.historyIndex + 1);
        newHistory.push(updatedBlocks);
        return {
          blocks: updatedBlocks,
          weeklySchedules: updatedWeekly,
          history: newHistory,
          historyIndex: newHistory.length - 1,
          canUndo: true,
          canRedo: false,
          focusSessions: [newSession, ...focusSessions],
          activeFocusBlockId: null,
          isFocusRunning: false
        };
      });
    } else {
      set({
        activeFocusBlockId: null,
        isFocusRunning: false
      });
    }
  },

  exitFocus: () => {
    sound.tap();
    set({
      activeFocusBlockId: null,
      isFocusRunning: false
    });
  },

  submitEveningReview: (energy, mood, completionRate, notes, wins, aiInsight) => {
    const review: EveningReview = {
      id: `review-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      energyLevel: energy,
      mood,
      completionRate,
      notes,
      wins,
      aiInsight,
      createdAt: new Date().toISOString()
    };

    set((state) => ({
      eveningReviews: [review, ...state.eveningReviews]
    }));

    sound.focusComplete();
    get().showToast('Evening review saved. Tomorrow is prepared.');
  },

  prebuildTomorrow: () => {
    const { preferences } = get();
    const newSchedule = generateInitialSchedule(preferences);
    set((state) => {
      const newHistory = state.history.slice(0, state.historyIndex + 1);
      newHistory.push(newSchedule);
      return {
        blocks: newSchedule,
        history: newHistory,
        historyIndex: newHistory.length - 1,
        canUndo: true,
        canRedo: false,
        currentScreen: 'home'
      };
    });
    get().showToast("Tomorrow's schedule is ready.");
  },

  loadCloudData: (cloudData) => {
    if (!cloudData) return;
    set((state) => ({
      preferences: cloudData.preferences ? { ...state.preferences, ...cloudData.preferences } : state.preferences,
      blocks: cloudData.blocks && cloudData.blocks.length > 0 ? cloudData.blocks : state.blocks,
      focusSessions: cloudData.focusSessions && cloudData.focusSessions.length > 0 ? cloudData.focusSessions : state.focusSessions,
      eveningReviews: cloudData.eveningReviews && cloudData.eveningReviews.length > 0 ? cloudData.eveningReviews : state.eveningReviews,
    }));
    get().showToast('Synced to Firestore cloud.');
  },

  resetToFreshApp: () => {
    try {
      localStorage.removeItem('orgd_state_v1');
      localStorage.removeItem('orgd_weekly_schedules');
      localStorage.removeItem('orgd_selected_day');
      localStorage.removeItem('orgd_has_completed_onboarding');
      localStorage.removeItem('orgd_preferences');
      localStorage.removeItem('orgd_user');
      localStorage.removeItem('orgd_focus_sessions');
      localStorage.removeItem('orgd_evening_reviews');
      localStorage.removeItem('orgd_app_notifications');
    } catch {}
    const freshSchedule = generateInitialSchedule(DEFAULT_PREFERENCES);
    set({
      appNotifications: [],
      currentScreen: 'splash',
      hasCompletedOnboarding: false,
      preferences: DEFAULT_PREFERENCES,
      blocks: freshSchedule,
      history: [freshSchedule],
      historyIndex: 0,
      canUndo: false,
      canRedo: false,
      focusSessions: [],
      eveningReviews: [],
      user: null,
      activeFocusBlockId: null,
      isFocusRunning: false
    });
    sound.tap();
  }
}));

// Sync to local storage and Firestore Cloud
useScheduleStore.subscribe((state) => {
  try {
    const toSave = {
      hasCompletedOnboarding: state.hasCompletedOnboarding,
      preferences: state.preferences,
      blocks: state.blocks,
      weeklySchedules: state.weeklySchedules,
      selectedDay: state.selectedDay,
      focusSessions: state.focusSessions,
      eveningReviews: state.eveningReviews,
      theme: state.theme,
      user: state.user
    };
    localStorage.setItem('orgd_state_v1', JSON.stringify(toSave));
    localStorage.setItem('orgd_weekly_schedules', JSON.stringify(state.weeklySchedules));
    localStorage.setItem('orgd_has_completed_onboarding', state.hasCompletedOnboarding ? 'true' : 'false');
    localStorage.setItem('orgd_preferences', JSON.stringify(state.preferences));

    if (state.user?.uid) {
      syncAllToFirestore(
        state.user.uid,
        state.preferences,
        state.blocks,
        state.focusSessions,
        state.eveningReviews
      );
    }

    // Keep native Android system alarms synchronized for today's tasks
    const today = getTodayWeekday();
    const todayBlocks = state.weeklySchedules[today] || [];
    notifications.scheduleDayBlocks(todayBlocks);
  } catch {}
});
