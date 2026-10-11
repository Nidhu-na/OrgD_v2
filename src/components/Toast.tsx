import React from 'react';
import { useScheduleStore } from '../store/useScheduleStore';
import { Sparkles, CheckCircle2 } from 'lucide-react';

export const Toast: React.FC = () => {
  const toast = useScheduleStore(state => state.toast);
  const hideToast = useScheduleStore(state => state.hideToast);

  if (!toast || !toast.visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      onClick={hideToast}
      className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-[#162032] border border-[#2A3B53] text-[#E6EDF7] shadow-xl shadow-black/40 text-xs sm:text-sm font-medium tracking-wide animate-in fade-in slide-in-from-bottom-3 duration-200 cursor-pointer backdrop-blur-md"
    >
      <div className="w-2 h-2 rounded-full bg-[#22E3A5] animate-pulse" />
      <span>{toast.message}</span>
    </div>
  );
};
