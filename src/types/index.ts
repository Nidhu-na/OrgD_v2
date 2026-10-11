export type DayOfWeek = 'Sun' | 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';
export const DAYS_OF_WEEK: DayOfWeek[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export type BlockCategory =
  | 'deep_work'
  | 'break'
  | 'meal'
  | 'exercise'
  | 'personal'
  | 'sleep';

export interface ScheduleBlock {
  id: string;
  title: string;
  category: BlockCategory;
  startTime: string; // "08:00"
  endTime: string;   // "09:30"
  durationMinutes: number; // 90
  completed?: boolean;
  actualDurationMinutes?: number;
  isPriority?: boolean;
  notes?: string;
}

export interface UserPreferences {
  userName?: string;
  userEmail?: string;
  wakeTime: string;      // "07:00"
  sleepTime: string;     // "23:00"
  workStart: string;     // "09:00"
  workEnd: string;       // "17:00"
  topPriorities: string[];
  theme: 'dark' | 'light';
  notificationsEnabled: boolean;
  waterRemindersEnabled?: boolean;
  soundEnabled?: boolean;
  notificationCountToday: number;
  lastNotificationDate: string;
}

export interface FocusSession {
  id: string;
  blockId: string;
  blockTitle: string;
  category: BlockCategory;
  startedAt: string;
  endedAt?: string;
  durationMinutes: number;
  completed: boolean;
}

export interface EveningReview {
  id: string;
  date: string;
  energyLevel: 1 | 2 | 3 | 4 | 5; // 1 = Low, 5 = High
  mood: 'peaceful' | 'productive' | 'tired' | 'stressed' | 'energized';
  completionRate: number; // Percentage 0 - 100
  notes?: string;
  wins?: string[];
  aiInsight?: string;
  createdAt: string;
}

export interface AuthUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

export interface DayInsight {
  date: string;
  dayName: string;
  plannedMinutes: number;
  actualMinutes: number;
  deepWorkMinutes: number;
}

export type AtmospherePalette =
  | 'cosmic_aurora'
  | 'cyber_twilight'
  | 'sunset_ember'
  | 'zen_forest'
  | 'stealth_monolith'
  | 'circadian_adaptive';

export interface AtmosphereConfig {
  id: AtmospherePalette;
  name: string;
  icon: string;
  description: string;
  colors: [string, string, string];
  bgBase: string;
  orb1: string;
  orb2: string;
  orb3: string;
}

export type NotificationCategory = 'focus' | 'schedule' | 'nudge' | 'review' | 'system';

export interface AppNotificationItem {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  createdAt: number;
  read: boolean;
  category: NotificationCategory;
  type?: 'info' | 'success' | 'alert' | 'reminder';
}

