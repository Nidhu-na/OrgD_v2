import React, { useState } from 'react';
import { useScheduleStore } from '../store/useScheduleStore';
import {
  Bell,
  BellOff,
  CheckCheck,
  Trash2,
  X,
  Sparkles,
  Clock,
  Layers,
  CheckCircle2,
  Info,
  SlidersHorizontal,
  Send
} from 'lucide-react';
import { AppNotificationItem, NotificationCategory } from '../types';
import { sound } from '../lib/sound';

export const NotificationCenter: React.FC = () => {
  const notificationCenterOpen = useScheduleStore(state => state.notificationCenterOpen);
  const setNotificationCenterOpen = useScheduleStore(state => state.setNotificationCenterOpen);
  const appNotifications = useScheduleStore(state => state.appNotifications);
  const markNotificationRead = useScheduleStore(state => state.markNotificationRead);
  const markAllNotificationsRead = useScheduleStore(state => state.markAllNotificationsRead);
  const deleteNotification = useScheduleStore(state => state.deleteNotification);
  const clearAllNotifications = useScheduleStore(state => state.clearAllNotifications);
  const triggerTestNudge = useScheduleStore(state => state.triggerTestNudge);
  const preferences = useScheduleStore(state => state.preferences);
  const updatePreferences = useScheduleStore(state => state.updatePreferences);
  const showToast = useScheduleStore(state => state.showToast);
  const theme = useScheduleStore(state => state.theme);

  const [activeFilter, setActiveFilter] = useState<'all' | 'unread'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  if (!notificationCenterOpen) return null;

  const isDark = theme === 'dark';
  const isEnabled = preferences.notificationsEnabled ?? true;

  const toggleMuteNotifications = () => {
    sound.tap();
    const nextVal = !isEnabled;
    updatePreferences({ notificationsEnabled: nextVal });
    showToast(nextVal ? 'Notifications unmuted & active 🔔' : 'Notifications muted 🔕');
  };

  // Helper for relative timestamp
  const getRelativeTime = (createdAt: number, timeStr: string) => {
    if (!createdAt) return timeStr || 'Just now';
    const diffMs = Date.now() - createdAt;
    const diffMins = Math.floor(diffMs / (1000 * 60));
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays === 1) return 'Yesterday';
    return `${diffDays}d ago`;
  };

  const categories: { id: string; label: string; icon: React.ReactNode }[] = [
    { id: 'all', label: 'All', icon: <SlidersHorizontal className="w-3 h-3" /> },
    { id: 'focus', label: 'Focus', icon: <Clock className="w-3 h-3 text-[#22E3A5]" /> },
    { id: 'schedule', label: 'Schedule', icon: <Layers className="w-3 h-3 text-[#4F8CFF]" /> },
    { id: 'nudge', label: 'Nudge', icon: <Sparkles className="w-3 h-3 text-[#F59E0B]" /> },
    { id: 'review', label: 'Review', icon: <CheckCircle2 className="w-3 h-3 text-[#C084FC]" /> },
    { id: 'system', label: 'System', icon: <Info className="w-3 h-3 text-[#38BDF8]" /> },
  ];

  const filteredNotifications = appNotifications.filter(notif => {
    if (activeFilter === 'unread' && notif.read) return false;
    if (selectedCategory !== 'all' && notif.category !== selectedCategory) return false;
    return true;
  });

  const unreadCount = appNotifications.filter(n => !n.read).length;

  const getCategoryConfig = (category: NotificationCategory) => {
    switch (category) {
      case 'focus':
        return {
          icon: <Clock className="w-3.5 h-3.5 text-[#22E3A5]" />,
          color: 'text-[#22E3A5]',
          bg: 'bg-[#22E3A5]/10 border-[#22E3A5]/25',
          label: 'Focus'
        };
      case 'schedule':
        return {
          icon: <Layers className="w-3.5 h-3.5 text-[#4F8CFF]" />,
          color: 'text-[#4F8CFF]',
          bg: 'bg-[#4F8CFF]/10 border-[#4F8CFF]/25',
          label: 'Schedule'
        };
      case 'nudge':
        return {
          icon: <Sparkles className="w-3.5 h-3.5 text-[#F59E0B]" />,
          color: 'text-[#F59E0B]',
          bg: 'bg-[#F59E0B]/10 border-[#F59E0B]/25',
          label: 'Nudge'
        };
      case 'review':
        return {
          icon: <CheckCircle2 className="w-3.5 h-3.5 text-[#C084FC]" />,
          color: 'text-[#C084FC]',
          bg: 'bg-[#C084FC]/10 border-[#C084FC]/25',
          label: 'Review'
        };
      default:
        return {
          icon: <Info className="w-3.5 h-3.5 text-[#38BDF8]" />,
          color: 'text-[#38BDF8]',
          bg: 'bg-[#38BDF8]/10 border-[#38BDF8]/25',
          label: 'System'
        };
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in">
      <div className={`w-full max-w-lg rounded-t-3xl sm:rounded-3xl border shadow-2xl p-5 space-y-4 animate-in slide-in-from-bottom-6 text-left max-h-[85vh] flex flex-col ${
        isDark ? 'bg-[#0D1522] border-[#1C2B42] text-[#E6EDF7]' : 'bg-white border-[#E2E8F0] text-[#1E293B]'
      }`}>
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[#1E2D44]/80 shrink-0">
          <div className="flex items-center gap-2.5">
            {/* Interactive Bell Icon button for Mute / Unmute Notifications */}
            <button
              onClick={toggleMuteNotifications}
              className={`p-2 rounded-xl border transition-all active:scale-95 cursor-pointer flex items-center justify-center ${
                isEnabled
                  ? 'bg-[#4F8CFF]/15 border-[#4F8CFF]/30 text-[#4F8CFF] hover:bg-[#4F8CFF]/25 shadow-sm shadow-[#4F8CFF]/10'
                  : 'bg-[#EF4444]/15 border-[#EF4444]/30 text-[#EF4444] hover:bg-[#EF4444]/25 shadow-sm shadow-[#EF4444]/10'
              }`}
              title={isEnabled ? 'Notifications Active — Click to Mute' : 'Notifications Muted — Click to Unmute'}
              aria-label={isEnabled ? 'Mute Notifications' : 'Unmute Notifications'}
            >
              {isEnabled ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base text-[#E6EDF7]">Notification Center</h3>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-[#EF4444] text-white text-[10px] font-bold font-mono">
                    {unreadCount} unread
                  </span>
                )}
              </div>
              <p className="text-xs text-[#7A8699]">
                {isEnabled ? 'Persistent activity history & routine nudges' : 'Notifications muted • Tap bell to unmute'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Test Nudge Trigger Button */}
            <button
              onClick={triggerTestNudge}
              className="px-2.5 py-1.5 rounded-xl bg-[#F59E0B]/15 hover:bg-[#F59E0B]/25 border border-[#F59E0B]/30 text-[#F59E0B] text-xs font-semibold flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer"
              title="Trigger a sample real-time test nudge"
            >
              <Send className="w-3 h-3" />
              <span className="hidden sm:inline">Test Nudge</span>
            </button>

            <button
              onClick={() => setNotificationCenterOpen(false)}
              className="p-1.5 rounded-xl text-[#7A8699] hover:text-white hover:bg-[#1A283C] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Filter Controls Bar */}
        <div className="space-y-2.5 shrink-0">
          <div className="flex items-center justify-between">
            {/* All / Unread Filter */}
            <div className="p-1 rounded-xl bg-[#080E18] border border-[#1A293D] flex items-center gap-1 text-xs">
              <button
                onClick={() => setActiveFilter('all')}
                className={`px-3 py-1 rounded-lg font-medium transition-all ${
                  activeFilter === 'all'
                    ? 'bg-[#2563EB] text-white font-semibold shadow-sm'
                    : 'text-[#7A8699] hover:text-white'
                }`}
              >
                All ({appNotifications.length})
              </button>
              <button
                onClick={() => setActiveFilter('unread')}
                className={`px-3 py-1 rounded-lg font-medium transition-all ${
                  activeFilter === 'unread'
                    ? 'bg-[#2563EB] text-white font-semibold shadow-sm'
                    : 'text-[#7A8699] hover:text-white'
                }`}
              >
                Unread ({unreadCount})
              </button>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2 text-xs">
              {unreadCount > 0 && (
                <button
                  onClick={markAllNotificationsRead}
                  className="px-2.5 py-1 rounded-lg text-[#4F8CFF] hover:bg-[#4F8CFF]/10 font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                  title="Mark all notifications as read"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>Mark all read</span>
                </button>
              )}

              {appNotifications.length > 0 && (
                <button
                  onClick={clearAllNotifications}
                  className="px-2.5 py-1 rounded-lg text-[#EF4444] hover:bg-[#EF4444]/10 font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                  title="Clear all notification history"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear all</span>
                </button>
              )}
            </div>
          </div>

          {/* Category Horizontal Filter Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 custom-scrollbar">
            {categories.map(cat => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border flex items-center gap-1.5 shrink-0 transition-all cursor-pointer ${
                  selectedCategory === cat.id
                    ? 'bg-[#1E3A8A]/40 border-[#2563EB] text-[#4F8CFF] font-semibold'
                    : 'bg-[#080E18] border-[#1C2C43] text-[#7A8699] hover:text-[#E6EDF7]'
                }`}
              >
                {cat.icon}
                <span>{cat.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Notifications List */}
        <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar min-h-[220px]">
          {filteredNotifications.length === 0 ? (
            <div className="py-12 text-center space-y-3 text-[#7A8699]">
              <div className="w-12 h-12 rounded-full bg-[#121E30] border border-[#1E2D44] flex items-center justify-center mx-auto text-[#7A8699]">
                <BellOff className="w-6 h-6 stroke-[1.5]" />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#E6EDF7]">No notifications match this filter</p>
                <p className="text-[11px]">Real-time focus alerts, schedule shifts, and hydration nudges will appear here.</p>
              </div>
              <button
                onClick={triggerTestNudge}
                className="mt-2 px-3.5 py-1.5 rounded-xl bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#1d4ed8] transition-all cursor-pointer"
              >
                Trigger Test Nudge
              </button>
            </div>
          ) : (
            filteredNotifications.map((notif) => {
              const cfg = getCategoryConfig(notif.category || 'system');
              return (
                <div
                  key={notif.id}
                  onClick={() => markNotificationRead(notif.id)}
                  className={`p-3.5 rounded-2xl border transition-all cursor-pointer relative group flex items-start gap-3 ${
                    notif.read
                      ? 'bg-[#080E18]/60 border-[#182538] opacity-75'
                      : 'bg-[#121E30] border-[#2563EB]/40 ring-1 ring-[#2563EB]/20 shadow-md'
                  }`}
                >
                  {/* Category Pill Icon */}
                  <div className={`p-2 rounded-xl border shrink-0 mt-0.5 ${cfg.bg}`}>
                    {cfg.icon}
                  </div>

                  {/* Body Content */}
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] font-mono font-bold uppercase ${cfg.color}`}>
                          {cfg.label}
                        </span>
                        {!notif.read && (
                          <span className="w-2 h-2 rounded-full bg-[#EF4444] animate-pulse" title="Unread" />
                        )}
                      </div>
                      <span className="text-[10px] font-mono text-[#7A8699] shrink-0">
                        {getRelativeTime(notif.createdAt, notif.timestamp)}
                      </span>
                    </div>

                    <h4 className={`text-xs font-bold ${notif.read ? 'text-[#9EABB8]' : 'text-[#E6EDF7]'}`}>
                      {notif.title}
                    </h4>

                    <p className="text-[11px] text-[#8C9BAE] leading-relaxed">
                      {notif.message}
                    </p>
                  </div>

                  {/* Right Action: Delete Button */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteNotification(notif.id);
                    }}
                    className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-[#7A8699] hover:text-[#EF4444] hover:bg-[#EF4444]/10 transition-all shrink-0"
                    title="Delete notification"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
