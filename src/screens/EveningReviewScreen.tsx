import React, { useState } from 'react';
import { useScheduleStore } from '../store/useScheduleStore';
import { Header } from '../components/Header';
import {
  CheckCircle2,
  Clock,
  BookOpen,
  Target
} from 'lucide-react';
import { sound } from '../lib/sound';

export const EveningReviewScreen: React.FC = () => {
  const blocks = useScheduleStore(state => state.blocks);
  const focusSessions = useScheduleStore(state => state.focusSessions);
  const submitEveningReview = useScheduleStore(state => state.submitEveningReview);
  const prebuildTomorrow = useScheduleStore(state => state.prebuildTomorrow);
  const setScreen = useScheduleStore(state => state.setScreen);

  // Metrics computation
  const completedBlocks = blocks.filter(b => b.completed);
  const totalCount = blocks.length;
  const initialRate = totalCount > 0 ? Math.round((completedBlocks.length / totalCount) * 100) : 100;

  // Total Focus Minutes Logged Today
  const totalFocusMinutes = focusSessions.reduce((acc, s) => acc + (s.durationMinutes || 0), 0);
  const focusHours = Math.floor(totalFocusMinutes / 60);
  const focusMinsRem = totalFocusMinutes % 60;

  // Review Form State
  const [completionRate] = useState<number>(initialRate);
  const [notes, setNotes] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSubmitReview = () => {
    sound.focusComplete();
    submitEveningReview(
      5,
      'productive',
      completionRate,
      notes,
      []
    );
    setIsSubmitted(true);
  };

  const handlePrebuildTomorrow = () => {
    sound.tap();
    prebuildTomorrow();
  };

  return (
    <div className="min-h-screen bg-[#0B1220] text-[#E6EDF7] pb-36 max-w-lg mx-auto">
      <Header title="Daily Review" subtitle="Audit performance, capture lessons & perfect tomorrow" />

      <main className="p-4 space-y-5">
        {!isSubmitted ? (
          <>
            {/* 1. Accomplishment & Schedule Perfection Audit */}
            <section className="p-4 rounded-3xl bg-[#121B2B] border border-[#1E2C42] space-y-3.5 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Target className="w-4 h-4 text-[#4F8CFF]" />
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#4F8CFF]">Accomplishment Audit</span>
                </div>
                <span className="text-xs font-mono font-bold text-[#22E3A5]">{completionRate}% Completed</span>
              </div>

              <div className="grid grid-cols-2 gap-3 py-1">
                <div className="p-3.5 rounded-2xl bg-[#0B1220] border border-[#1C2A3F] space-y-1">
                  <div className="flex items-center gap-1.5 text-xs text-[#7A8699]">
                    <Clock className="w-3.5 h-3.5 text-[#22E3A5]" />
                    <span>Focus Time Logged</span>
                  </div>
                  <p className="text-xl font-bold font-mono text-[#E6EDF7]">
                    {focusHours > 0 ? `${focusHours}h ${focusMinsRem}m` : `${focusMinsRem} mins`}
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#0B1220] border border-[#1C2A3F] space-y-1">
                  <div className="flex items-center gap-1.5 text-xs text-[#7A8699]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#4F8CFF]" />
                    <span>Tasks Completed</span>
                  </div>
                  <p className="text-xl font-bold font-mono text-[#E6EDF7]">
                    {completedBlocks.length} / {totalCount}
                  </p>
                </div>
              </div>
            </section>

            {/* 2. Reflections & Lessons Learned for Betterment */}
            <section className="p-4 rounded-3xl bg-[#121B2B] border border-[#1E2C42] space-y-3">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#22E3A5]" />
                <span className="text-xs font-semibold uppercase tracking-wider text-[#22E3A5]">Reflections & Lessons Learned</span>
              </div>

              <div className="space-y-1.5">
                <textarea
                  rows={4}
                  placeholder="What went well today? What friction did you encounter, and how will you prevent it tomorrow? Note your key learnings..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full bg-[#0B1220] border border-[#22334C] rounded-2xl p-3.5 text-xs text-[#E6EDF7] focus:outline-none focus:border-[#4F8CFF] resize-none leading-relaxed"
                />
              </div>
            </section>

            {/* Submit & Save Daily Review */}
            <button
              onClick={handleSubmitReview}
              className="w-full h-13 rounded-2xl bg-[#4F8CFF] hover:bg-[#3d7beb] active:scale-[0.98] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#4F8CFF]/20 transition-all cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
              <span>Save Reflection & Complete Review</span>
            </button>
          </>
        ) : (
          /* Confirmation & Pre-build Tomorrow */
          <div className="p-6 rounded-3xl bg-[#121B2B] border border-[#1E2C42] text-center space-y-5 animate-in fade-in">
            <div className="w-14 h-14 rounded-full bg-[#22E3A5]/15 border border-[#22E3A5]/30 flex items-center justify-center text-[#22E3A5] mx-auto">
              <CheckCircle2 className="w-7 h-7 stroke-[2]" />
            </div>

            <div className="space-y-1.5">
              <h3 className="text-xl font-bold text-[#E6EDF7]">Day Recorded & Saved</h3>
              <p className="text-xs text-[#7A8699] max-w-xs mx-auto leading-relaxed">
                Your daily reflections and accomplishments are safely saved. Pre-build tomorrow’s schedule with 1 tap.
              </p>
            </div>

            <div className="pt-2 space-y-2.5">
              <button
                onClick={handlePrebuildTomorrow}
                className="w-full h-12 rounded-2xl bg-[#4F8CFF] hover:bg-[#3d7beb] active:scale-[0.98] text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-md shadow-[#4F8CFF]/20 transition-all cursor-pointer"
              >
                <span>Pre-build Tomorrow’s Schedule</span>
              </button>

              <button
                onClick={() => setScreen('home')}
                className="w-full h-12 rounded-2xl bg-[#162132] border border-[#23354E] hover:text-white text-[#94A3B8] text-xs font-semibold transition-all cursor-pointer"
              >
                Back to Today
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
