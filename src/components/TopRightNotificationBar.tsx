import React from 'react';
import { useScheduleStore } from '../store/useScheduleStore';
import {
  Bell,
  CheckCircle2,
  Clock,
  Sparkles,
  Layers,
  X,
  ChevronRight,
  ShieldAlert
} from 'lucide-react';
import { NotificationCategory } from '../types';

export const TopRightNotificationBar: React.FC = () => {
  const activeNotificationBar = useScheduleStore(state => state.activeNotificationBar);
  const dismissNotificationBar = useScheduleStore(state => state.dismissNotificationBar);
  const setNotificationCenterOpen = useScheduleStore(state => state.setNotificationCenterOpen);
  const theme = useScheduleStore(state => state.theme);

  if (!activeNotificationBar) return null;

  const isDark = theme === 'dark';

  const getCategoryTheme = (category: NotificationCategory) => {
    switch (category) {
      case 'focus':
        return {
          icon: <Clock className="w-4 h-4 text-[#22E3A5]" />,
          border: 'border-[#22E3A5]/40',
          accent: 'bg-[#22E3A5]',
          badgeText: 'Focus Session',
          badgeBg: 'bg-[#22E3A5]/15 text-[#22E3A5]'
        };
      case 'schedule':
        return {
          icon: <Layers className="w-4 h-4 text-[#4F8CFF]" />,
          border: 'border-[#4F8CFF]/40',
          accent: 'bg-[#4F8CFF]',
          badgeText: 'Schedule Shift',
          badgeBg: 'bg-[#4F8CFF]/15 text-[#4F8CFF]'
        };
      case 'nudge':
        return {
          icon: <Sparkles className="w-4 h-4 text-[#F59E0B]" />,
          border: 'border-[#F59E0B]/40',
          accent: 'bg-[#F59E0B]',
          badgeText: 'Nudge & Alert',
          badgeBg: 'bg-[#F59E0B]/15 text-[#F59E0B]'
        };
      case 'review':
        return {
          icon: <CheckCircle2 className="w-4 h-4 text-[#C084FC]" />,
          border: 'border-[#C084FC]/40',
          accent: 'bg-[#C084FC]',
          badgeText: 'Daily Review',
          badgeBg: 'bg-[#C084FC]/15 text-[#C084FC]'
        };
      default:
        return {
          icon: <Bell className="w-4 h-4 text-[#38BDF8]" />,
          border: 'border-[#38BDF8]/40',
          accent: 'bg-[#38BDF8]',
          badgeText: 'System Notice',
          badgeBg: 'bg-[#38BDF8]/15 text-[#38BDF8]'
        };
    };
  };

  const catTheme = getCategoryTheme(activeNotificationBar.category || 'system');

  return (
    <div className="fixed top-4 right-4 z-50 max-w-sm w-[calc(100vw-2rem)] sm:w-96 animate-in slide-in-from-top-4 fade-in duration-300">
      <div
        onClick={() => {
          dismissNotificationBar();
          setNotificationCenterOpen(true);
        }}
        className={`p-3.5 rounded-2xl border shadow-2xl backdrop-blur-xl transition-all cursor-pointer group flex items-start gap-3 relative overflow-hidden ${
          isDark
            ? 'bg-[#0E1726]/95 border-[#1F314D] hover:border-[#334E7A] text-[#E6EDF7]'
            : 'bg-white/95 border-[#CBD5E1] hover:border-[#94A3B8] text-[#1E293B] shadow-slate-200'
        } ${catTheme.border}`}
      >
        {/* Left Vertical Accent Bar */}
        <div className={`absolute left-0 top-0 bottom-0 w-1 ${catTheme.accent}`} />

        {/* Icon */}
        <div className="p-2 rounded-xl bg-[#080E18]/60 border border-[#1A293D] shrink-0 mt-0.5">
          {catTheme.icon}
        </div>

        {/* Details */}
        <div className="min-w-0 flex-1 space-y-1 pr-6">
          <div className="flex items-center gap-2">
            <span className={`px-2 py-0.5 rounded-md text-[9px] font-mono font-bold uppercase tracking-wider ${catTheme.badgeBg}`}>
              {catTheme.badgeText}
            </span>
            <span className="text-[10px] font-mono text-[#7A8699]">
              {activeNotificationBar.timestamp}
            </span>
          </div>

          <h4 className="text-xs font-bold truncate tracking-tight text-[#E6EDF7] group-hover:text-[#4F8CFF] transition-colors">
            {activeNotificationBar.title}
          </h4>

          <p className="text-[11px] text-[#8C9BAE] leading-relaxed line-clamp-2">
            {activeNotificationBar.message}
          </p>

          <div className="pt-0.5 flex items-center text-[10px] font-medium text-[#4F8CFF] gap-0.5 group-hover:underline">
            <span>Open Notification Center</span>
            <ChevronRight className="w-3 h-3 stroke-[2.5]" />
          </div>
        </div>

        {/* Close Button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            dismissNotificationBar();
          }}
          className="absolute top-3 right-3 p-1 rounded-lg text-[#7A8699] hover:text-white hover:bg-[#1C2C42] transition-colors"
          title="Dismiss alert"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
