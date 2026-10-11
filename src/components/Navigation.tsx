import React from 'react';
import { useScheduleStore, getTodayWeekday } from '../store/useScheduleStore';
import { LayoutGrid, CalendarRange, CheckCircle, BarChart3, User } from 'lucide-react';

export const Navigation: React.FC = () => {
  const currentScreen = useScheduleStore(state => state.currentScreen);
  const setScreen = useScheduleStore(state => state.setScreen);
  const setSelectedDay = useScheduleStore(state => state.setSelectedDay);
  const theme = useScheduleStore(state => state.theme);

  // Hidden in splash, onboarding, and focus mode
  if (['splash', 'onboarding'].includes(currentScreen)) {
    return null;
  }

  const navItems = [
    { id: 'home', label: 'Today', icon: LayoutGrid },
    { id: 'schedule', label: 'Schedule', icon: CalendarRange },
    { id: 'review', label: 'Review', icon: CheckCircle },
    { id: 'insights', label: 'Insights', icon: BarChart3 },
    { id: 'profile', label: 'Profile', icon: User },
  ] as const;

  const handleNavClick = (id: typeof navItems[number]['id']) => {
    if (id === 'home') {
      setSelectedDay(getTodayWeekday());
    }
    setScreen(id);
  };

  const isDark = theme === 'dark';

  return (
    <nav
      aria-label="Main Navigation"
      className={`fixed bottom-0 left-0 right-0 z-40 backdrop-blur-xl border-t px-4 max-w-lg mx-auto transition-colors ${
        isDark ? 'bg-[#0B1220]/95 border-[#1C293D]' : 'bg-[#FFFFFF]/95 border-[#E2E8F0]'
      }`}
      style={{
        paddingTop: '0.5rem',
        paddingBottom: 'max(1.25rem, calc(env(safe-area-inset-bottom, 0px) + 0.75rem))',
      }}
    >
      <div className="flex items-center justify-around h-12">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentScreen === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleNavClick(item.id)}
              className={`flex flex-col items-center justify-center flex-1 py-1 transition-all duration-200 active:scale-95 ${
                isActive
                  ? 'text-[#4F8CFF] font-semibold'
                  : isDark ? 'text-[#7A8699] hover:text-[#B1BED4]' : 'text-[#64748B] hover:text-[#1A2233]'
              }`}
            >
              <div className="relative">
                <Icon className={`w-5 h-5 stroke-[1.75] transition-transform duration-200 ${isActive ? 'scale-110' : ''}`} />
                {isActive && (
                  <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-[#4F8CFF]" />
                )}
              </div>
              <span className="text-[10px] tracking-wide mt-1">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
