import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { ScheduleBlock } from '../types';

export interface SmartNotification {
  id: string;
  title: string;
  body: string;
  timestamp: number;
}

const MAX_DAILY_NOTIFICATIONS = 30;

class SmartNotificationManager {
  private dailyCount: number = 0;
  private lastDateStr: string = '';
  private channelCreated: boolean = false;

  constructor() {
    this.loadState();
    this.initChannel();
  }

  private loadState() {
    try {
      const today = new Date().toISOString().split('T')[0];
      const savedDate = localStorage.getItem('orgd_notif_date') || '';
      const savedCount = parseInt(localStorage.getItem('orgd_notif_count') || '0', 10);

      if (savedDate === today) {
        this.dailyCount = savedCount;
        this.lastDateStr = savedDate;
      } else {
        this.dailyCount = 0;
        this.lastDateStr = today;
        this.saveState();
      }
    } catch {
      this.dailyCount = 0;
    }
  }

  private saveState() {
    try {
      localStorage.setItem('orgd_notif_date', this.lastDateStr);
      localStorage.setItem('orgd_notif_count', this.dailyCount.toString());
    } catch {}
  }

  async initChannel(): Promise<void> {
    if (this.channelCreated) return;
    try {
      if (Capacitor.isNativePlatform()) {
        await LocalNotifications.createChannel({
          id: 'orgd-tasks',
          name: 'Orgd Schedule & Reminders',
          description: 'Scheduled reminders for tasks and daily agenda',
          importance: 5, // High importance (heads-up notification + sound)
          visibility: 1, // Public on lock screen
          vibration: true,
          sound: 'default',
        });
        this.channelCreated = true;
      }
    } catch (e) {
      console.warn('Channel creation error:', e);
    }
  }

  async requestPermission(): Promise<boolean> {
    await this.initChannel();

    if (Capacitor.isNativePlatform()) {
      try {
        const status = await LocalNotifications.checkPermissions();
        if (status.display === 'granted') return true;
        const req = await LocalNotifications.requestPermissions();
        return req.display === 'granted';
      } catch (e) {
        console.warn('Native permission request error:', e);
      }
    }

    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'granted') return true;
      if (Notification.permission !== 'denied') {
        const res = await Notification.requestPermission();
        return res === 'granted';
      }
    }
    return false;
  }

  canNotify(isFocusActive: boolean = false): boolean {
    if (isFocusActive) return false;

    const today = new Date().toISOString().split('T')[0];
    if (this.lastDateStr !== today) {
      this.lastDateStr = today;
      this.dailyCount = 0;
      this.saveState();
    }

    return this.dailyCount < MAX_DAILY_NOTIFICATIONS;
  }

  async send(title: string, body: string, isFocusActive: boolean = false): Promise<boolean> {
    if (!this.canNotify(isFocusActive)) {
      return false;
    }

    this.dailyCount += 1;
    this.saveState();

    return this.sendDirect(title, body);
  }

  async sendDirect(title: string, body: string): Promise<boolean> {
    if (Capacitor.isNativePlatform()) {
      try {
        await this.initChannel();
        await LocalNotifications.schedule({
          notifications: [
            {
              id: Math.floor(Math.random() * 800000) + 100000,
              title,
              body,
              smallIcon: 'ic_stat_icon',
              largeIcon: 'ic_stat_large',
              iconColor: '#4F8CFF',
              schedule: {
                at: new Date(Date.now() + 500),
                allowWhileIdle: true,
              },
              channelId: 'orgd-tasks',
            },
          ],
        });
        return true;
      } catch (e) {
        console.warn('Native sendDirect error:', e);
      }
    }

    // Web Fallback
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'granted') {
        try {
          new Notification(title, {
            body,
            icon: '/logo.png',
            silent: false,
          });
          return true;
        } catch {}
      } else if (Notification.permission !== 'denied') {
        Notification.requestPermission().then((permission) => {
          if (permission === 'granted') {
            try {
              new Notification(title, { body, icon: '/logo.png' });
            } catch {}
          }
        });
      }
    }
    return false;
  }

  /**
   * Schedule Native Android Alarms for today's blocks so notifications
   * fire even when the app is completely closed or the phone screen is off!
   */
  async scheduleDayBlocks(blocks: ScheduleBlock[]): Promise<void> {
    if (!Capacitor.isNativePlatform()) return;

    try {
      await this.initChannel();

      // Cancel previous scheduled task alarms
      try {
        const pending = await LocalNotifications.getPending();
        if (pending.notifications.length > 0) {
          await LocalNotifications.cancel({ notifications: pending.notifications });
        }
      } catch {}

      const now = new Date();
      const notificationsToSchedule: any[] = [];
      let idCounter = 1000;

      for (const block of blocks) {
        if (block.completed) continue;

        const [startH, startM] = block.startTime.split(':').map(Number);
        const startDate = new Date();
        startDate.setHours(startH, startM, 0, 0);

        // 1. Alarm right at scheduled start time
        if (startDate.getTime() > now.getTime()) {
          notificationsToSchedule.push({
            id: idCounter++,
            title: `Task Starting: ${block.title} 🚀`,
            body: `Scheduled for ${block.startTime} (${block.durationMinutes}m). Ready to begin?`,
            smallIcon: 'ic_stat_icon',
            largeIcon: 'ic_stat_large',
            iconColor: '#4F8CFF',
            schedule: {
              at: startDate,
              allowWhileIdle: true, // Triggers even in Android Doze / Phone screen off
            },
            channelId: 'orgd-tasks',
          });
        }

        // 2. Pre-alarm 5 minutes before scheduled start time
        const fiveMinBefore = new Date(startDate.getTime() - 5 * 60 * 1000);
        if (fiveMinBefore.getTime() > now.getTime()) {
          notificationsToSchedule.push({
            id: idCounter++,
            title: `Upcoming in 5m: ${block.title} ⏱️`,
            body: `Get ready! "${block.title}" starts at ${block.startTime}.`,
            smallIcon: 'ic_stat_icon',
            largeIcon: 'ic_stat_large',
            iconColor: '#4F8CFF',
            schedule: {
              at: fiveMinBefore,
              allowWhileIdle: true,
            },
            channelId: 'orgd-tasks',
          });
        }
      }

      if (notificationsToSchedule.length > 0) {
        await LocalNotifications.schedule({
          notifications: notificationsToSchedule,
        });
      }
    } catch (e) {
      console.warn('scheduleDayBlocks error:', e);
    }
  }

  getRemainingQuota(): number {
    return Math.max(0, MAX_DAILY_NOTIFICATIONS - this.dailyCount);
  }

  resetDailyCount() {
    this.dailyCount = 0;
    this.saveState();
  }
}

export const notifications = new SmartNotificationManager();
