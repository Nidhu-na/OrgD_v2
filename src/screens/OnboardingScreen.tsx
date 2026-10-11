import React, { useState } from 'react';
import { useScheduleStore } from '../store/useScheduleStore';
import { ArrowRight, ArrowLeft, Sun, Moon, Briefcase, Target, Sparkles } from 'lucide-react';
import { sound } from '../lib/sound';

export const OnboardingScreen: React.FC = () => {
  const completeOnboarding = useScheduleStore(state => state.completeOnboarding);
  const currentPreferences = useScheduleStore(state => state.preferences);

  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Form State
  const [wakeTime, setWakeTime] = useState(currentPreferences.wakeTime || '07:00');
  const [sleepTime, setSleepTime] = useState(currentPreferences.sleepTime || '23:00');
  const [workStart, setWorkStart] = useState(currentPreferences.workStart || '09:00');
  const [workEnd, setWorkEnd] = useState(currentPreferences.workEnd || '17:00');
  const [p1, setP1] = useState(currentPreferences.topPriorities[0] || 'Deep Work: Core Architecture');
  const [p2, setP2] = useState(currentPreferences.topPriorities[1] || 'Design System Refinement');
  const [p3, setP3] = useState(currentPreferences.topPriorities[2] || 'Team Sync & Daily Closeout');

  const handleNext = () => {
    sound.tap();
    if (step < 3) {
      setStep((step + 1) as 1 | 2 | 3);
    } else {
      completeOnboarding({
        wakeTime,
        sleepTime,
        workStart,
        workEnd,
        topPriorities: [p1.trim(), p2.trim(), p3.trim()].filter(Boolean)
      });
    }
  };

  const handleBack = () => {
    sound.tap();
    if (step > 1) {
      setStep((step - 1) as 1 | 2 | 3);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1220] text-[#E6EDF7] flex flex-col justify-between p-6 max-w-lg mx-auto">
      {/* Top Bar with Progress Dots */}
      <div className="pt-6 sm:pt-8 flex items-center justify-between">
        <button
          onClick={handleBack}
          disabled={step === 1}
          className={`p-2 rounded-full text-[#7A8699] transition-opacity ${step === 1 ? 'opacity-0 pointer-events-none' : 'hover:text-white'}`}
          aria-label="Previous step"
        >
          <ArrowLeft className="w-5 h-5 stroke-[2]" />
        </button>

        {/* 3 Progress Dots */}
        <div className="flex items-center gap-2">
          {[1, 2, 3].map((dot) => (
            <div
              key={dot}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                dot === step
                  ? 'w-7 bg-[#4F8CFF]'
                  : dot < step
                  ? 'w-2 bg-[#22E3A5]'
                  : 'w-2 bg-[#1E2C42]'
              }`}
            />
          ))}
        </div>

        <span className="text-xs font-mono text-[#7A8699] font-medium">
          Step {step} of 3
        </span>
      </div>

      {/* Screen Body */}
      <div className="my-auto py-8">
        {step === 1 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="space-y-2">
              <span className="text-xs font-medium uppercase tracking-wider text-[#4F8CFF]">Natural Rhythm</span>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">When does your day start and end?</h2>
              <p className="text-sm text-[#7A8699]">OrgD anchors your schedule so work never eats into healthy sleep.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              {/* Wake Time */}
              <div className="p-4 rounded-2xl bg-[#131B2E] border border-[#202E44] space-y-3">
                <div className="flex items-center gap-2 text-xs font-medium text-[#F59E0B]">
                  <Sun className="w-4 h-4" />
                  <span>Wake Up</span>
                </div>
                <input
                  type="time"
                  value={wakeTime}
                  onChange={(e) => setWakeTime(e.target.value)}
                  className="w-full text-2xl font-mono font-bold bg-[#0B1220] border border-[#24354F] rounded-xl px-3 py-2 text-[#E6EDF7] focus:outline-none focus:border-[#4F8CFF]"
                />
              </div>

              {/* Sleep Time */}
              <div className="p-4 rounded-2xl bg-[#131B2E] border border-[#202E44] space-y-3">
                <div className="flex items-center gap-2 text-xs font-medium text-[#A78BFA]">
                  <Moon className="w-4 h-4" />
                  <span>Bedtime</span>
                </div>
                <input
                  type="time"
                  value={sleepTime}
                  onChange={(e) => setSleepTime(e.target.value)}
                  className="w-full text-2xl font-mono font-bold bg-[#0B1220] border border-[#24354F] rounded-xl px-3 py-2 text-[#E6EDF7] focus:outline-none focus:border-[#4F8CFF]"
                />
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="space-y-2">
              <span className="text-xs font-medium uppercase tracking-wider text-[#4F8CFF]">Peak Focus Window</span>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Your work or study hours</h2>
              <p className="text-sm text-[#7A8699]">We will place deep focus sessions and restorative meals inside this window.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              {/* Work Start */}
              <div className="p-4 rounded-2xl bg-[#131B2E] border border-[#202E44] space-y-3">
                <div className="flex items-center gap-2 text-xs font-medium text-[#4F8CFF]">
                  <Briefcase className="w-4 h-4" />
                  <span>Work Start</span>
                </div>
                <input
                  type="time"
                  value={workStart}
                  onChange={(e) => setWorkStart(e.target.value)}
                  className="w-full text-2xl font-mono font-bold bg-[#0B1220] border border-[#24354F] rounded-xl px-3 py-2 text-[#E6EDF7] focus:outline-none focus:border-[#4F8CFF]"
                />
              </div>

              {/* Work End */}
              <div className="p-4 rounded-2xl bg-[#131B2E] border border-[#202E44] space-y-3">
                <div className="flex items-center gap-2 text-xs font-medium text-[#22E3A5]">
                  <Briefcase className="w-4 h-4" />
                  <span>Work End</span>
                </div>
                <input
                  type="time"
                  value={workEnd}
                  onChange={(e) => setWorkEnd(e.target.value)}
                  className="w-full text-2xl font-mono font-bold bg-[#0B1220] border border-[#24354F] rounded-xl px-3 py-2 text-[#E6EDF7] focus:outline-none focus:border-[#4F8CFF]"
                />
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="space-y-2">
              <span className="text-xs font-medium uppercase tracking-wider text-[#22E3A5]">Daily Clarity</span>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Top 3 priorities for today</h2>
              <p className="text-sm text-[#7A8699]">If only these 3 get done, today is an unquestionable win.</p>
            </div>

            <div className="space-y-3 pt-2">
              {[
                { val: p1, setter: setP1, num: '1', placeholder: 'Most important task...' },
                { val: p2, setter: setP2, num: '2', placeholder: 'Secondary objective...' },
                { val: p3, setter: setP3, num: '3', placeholder: 'Wrap-up or learning goal...' }
              ].map((item, idx) => (
                <div key={idx} className="flex items-center gap-3 p-3.5 rounded-2xl bg-[#131B2E] border border-[#202E44] focus-within:border-[#4F8CFF] transition-colors">
                  <div className="w-7 h-7 rounded-full bg-[#1C283E] text-xs font-bold text-[#4F8CFF] flex items-center justify-center shrink-0">
                    {item.num}
                  </div>
                  <input
                    type="text"
                    value={item.val}
                    onChange={(e) => item.setter(e.target.value)}
                    placeholder={item.placeholder}
                    className="w-full bg-transparent text-sm text-[#E6EDF7] placeholder-[#5A687D] focus:outline-none"
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Footer Button */}
      <div className="pb-6">
        <button
          onClick={handleNext}
          className="w-full h-13 rounded-2xl bg-[#4F8CFF] hover:bg-[#3d7beb] active:scale-[0.98] text-white font-semibold text-base flex items-center justify-center gap-2 shadow-lg shadow-[#4F8CFF]/20 transition-all cursor-pointer"
        >
          {step === 3 ? (
            <>
              <Sparkles className="w-4 h-4" />
              <span>Generate My Schedule</span>
            </>
          ) : (
            <>
              <span>Continue</span>
              <ArrowRight className="w-4 h-4 stroke-[2.5]" />
            </>
          )}
        </button>
      </div>
    </div>
  );
};
