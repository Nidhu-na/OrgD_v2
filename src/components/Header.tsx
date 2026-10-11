import React, { useState, useEffect } from 'react';
import { useScheduleStore } from '../store/useScheduleStore';
import { Undo2, Bell } from 'lucide-react';

interface Props {
  title?: string;
  subtitle?: string;
}

export const Header: React.FC<Props> = ({ title = 'OrgD', subtitle }) => {
  const theme = useScheduleStore(state => state.theme);
  const undo = useScheduleStore(state => state.undo);
  const canUndo = useScheduleStore(state => state.canUndo);

  const appNotifications = useScheduleStore(state => state.appNotifications);
  const setNotificationCenterOpen = useScheduleStore(state => state.setNotificationCenterOpen);

  const [currentTime, setCurrentTime] = useState('');

  const unreadCount = appNotifications.filter(n => !n.read).length;

  useEffect(() => {
    const update = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
      );
    };
    update();
    const interval = setInterval(update, 10000);
    return () => clearInterval(interval);
  }, []);

  const isDark = theme === 'dark';

  return (
    <header
      className={`sticky top-0 z-30 backdrop-blur-md px-4 pb-3 border-b transition-colors relative ${
        isDark ? 'bg-[#0B1220]/80 border-[#1A2638] text-[#E6EDF7]' : 'bg-[#F7F9FC]/90 border-[#E2E8F0] text-[#1A2233]'
      }`}
      style={{
        paddingTop: 'max(0.75rem, calc(env(safe-area-inset-top, 0px) + 0.5rem))',
      }}
    >
      <div className="max-w-lg mx-auto flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <img src="/logo.png" alt="OrgD" className="w-5 h-5 rounded-md object-cover shadow-sm" />
            <span className={`font-bold text-base tracking-tight ${isDark ? 'text-[#E6EDF7]' : 'text-[#1A2233]'}`}>
              {title}
            </span>
            <span className={`text-[11px] font-mono font-medium px-2.5 py-0.5 rounded-full border ${
              isDark ? 'text-[#7A8699] bg-[#162032] border-[#223147]' : 'text-[#5A687D] bg-[#EDF2F7] border-[#CBD5E1]'
            }`}>
              {currentTime}
            </span>
          </div>
          {subtitle && (
            <p className={`text-xs font-medium tracking-wide mt-0.5 ${isDark ? 'text-[#7A8699]' : 'text-[#64748B]'}`}>
              {subtitle}
            </p>
          )}
        </div>

        {/* Right Header Action Icons */}
        <div className="flex items-center gap-2 relative">
          {/* Symbol-Only Go Back / Undo Arrow Button */}
          <button
            onClick={undo}
            disabled={!canUndo}
            className={`p-2 rounded-xl border transition-all active:scale-95 disabled:opacity-25 cursor-pointer flex items-center justify-center ${
              isDark
                ? 'bg-[#142136] border-[#23354E] text-[#4F8CFF] hover:border-[#4F8CFF] hover:bg-[#1B2B48]'
                : 'bg-white border-[#CBD5E1] text-[#2563EB] hover:border-[#2563EB] hover:bg-[#F1F5F9]'
            }`}
            title="Go back / Undo last action (Ctrl+Z)"
            aria-label="Go back / Undo last action (Ctrl+Z)"
          >
            <Undo2 className="w-4 h-4 stroke-[2.2]" />
          </button>

          {/* Notification Bell Symbol */}
          <button
            onClick={() => setNotificationCenterOpen(true)}
            className={`p-2 rounded-xl border transition-all active:scale-95 cursor-pointer relative flex items-center justify-center ${
              isDark
                ? 'bg-[#142136] border-[#23354E] text-[#4F8CFF] hover:border-[#4F8CFF] hover:bg-[#1B2B48]'
                : 'bg-white border-[#CBD5E1] text-[#2563EB] hover:border-[#2563EB] hover:bg-[#F1F5F9]'
            }`}
            title="Open Notification Center"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4 stroke-[2.2]" />

            {/* Unread Indicator Badge with Luminous Glow */}
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-4 px-1 rounded-full bg-[#EF4444] text-white text-[9px] font-bold font-mono items-center justify-center ring-2 ring-[#0B1220] shadow-sm shadow-red-500/50">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#EF4444] opacity-50" />
                <span className="relative">{unreadCount > 9 ? '9+' : unreadCount}</span>
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
