import React from 'react';
import { useScheduleStore } from '../store/useScheduleStore';
import { Compass, ArrowRight, Sparkles, Clock, Check } from 'lucide-react';
import { sound } from '../lib/sound';

export const SplashScreen: React.FC = () => {
  const setScreen = useScheduleStore(state => state.setScreen);
  const hasCompletedOnboarding = useScheduleStore(state => state.hasCompletedOnboarding);

  const handleStart = () => {
    sound.tap();
    if (hasCompletedOnboarding) {
      setScreen('home');
    } else {
      setScreen('onboarding');
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1220] text-[#E6EDF7] flex flex-col justify-between p-6 max-w-lg mx-auto select-none">
      <div className="pt-8 sm:pt-14 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <img src="/logo.png" alt="OrgD Logo" className="w-9 h-9 rounded-2xl object-cover shadow-md shadow-[#4F8CFF]/20 border border-[#2B3E5C]" />
          <span className="font-bold text-lg tracking-tight">OrgD</span>
        </div>
        <span className="text-xs font-mono text-[#7A8699] tracking-wider uppercase">Adaptive Planner</span>
      </div>

      {/* Main Hero */}
      <div className="space-y-6 my-auto py-10">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#162032] border border-[#223147] text-xs text-[#22E3A5] font-medium">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Real-time adaptive rescheduling</span>
        </div>

        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.15] text-balance">
          Plan less.<br />
          Do more.<br />
          <span className="text-[#4F8CFF]">Stay on track.</span>
        </h1>

        <p className="text-base text-[#7A8699] leading-relaxed max-w-sm">
          Set your day once. OrgD dynamically adapts your schedule in real time as life happens. Zero rigid guilt.
        </p>

        <div className="space-y-3 pt-2 text-sm text-[#A0AEC0]">
          <div className="flex items-center gap-3">
            <div className="w-5 h-5 rounded-full bg-[#22E3A5]/10 flex items-center justify-center text-[#22E3A5]">
              <Check className="w-3.5 h-3.5 stroke-[2.5]" />
            </div>
            <span>Auto-shifts downstream blocks when tasks overrun</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-5 h-5 rounded-full bg-[#4F8CFF]/10 flex items-center justify-center text-[#4F8CFF]">
              <Clock className="w-3.5 h-3.5 stroke-[2.5]" />
            </div>
            <span>Full-screen distraction-free Focus Mode</span>
          </div>
        </div>
      </div>

      {/* Action Footer */}
      <div className="pb-6 space-y-3">
        <button
          onClick={handleStart}
          className="w-full h-13 rounded-2xl bg-[#4F8CFF] hover:bg-[#3d7beb] active:scale-[0.98] text-white font-semibold text-base flex items-center justify-center gap-2 shadow-lg shadow-[#4F8CFF]/20 transition-all cursor-pointer"
        >
          <span>{hasCompletedOnboarding ? 'Open Today’s Schedule' : 'Set Up Your Day'}</span>
          <ArrowRight className="w-4 h-4 stroke-[2.5]" />
        </button>

        <p className="text-center text-[11px] text-[#7A8699]">
          Under 60 seconds setup • No signup required
        </p>
      </div>
    </div>
  );
};
