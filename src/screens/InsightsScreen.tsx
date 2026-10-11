import React, { useState } from 'react';
import { useScheduleStore } from '../store/useScheduleStore';
import { Header } from '../components/Header';
import { CategoryBadge } from '../components/CategoryBadge';
import {
  Brain,
  Flame,
  Clock,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Sparkles,
  Award
} from 'lucide-react';
import { sound } from '../lib/sound';
import { ScheduleBlock, BlockCategory } from '../types';

export const InsightsScreen: React.FC = () => {
  const focusSessions = useScheduleStore(state => state.focusSessions);
  const blocks = useScheduleStore(state => state.blocks);
  const eveningReviews = useScheduleStore(state => state.eveningReviews);
  const addBlock = useScheduleStore(state => state.addBlock);
  const showToast = useScheduleStore(state => state.showToast);

  // Today's Date Info
  const today = new Date();
  const todayStr = today.toISOString().split('T')[0];

  // Calendar State
  const [selectedDateStr, setSelectedDateStr] = useState<string>(todayStr);
  const [viewYear, setViewYear] = useState<number>(today.getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(today.getMonth()); // 0-indexed

  // Compute Overall Insights Metrics
  const totalFocusedMinutes = focusSessions.reduce((acc, s) => acc + (s.durationMinutes || 0), 0);
  const totalFocusedHours = (totalFocusedMinutes / 60).toFixed(1);

  const completedTodayCount = blocks.filter(b => b.completed).length;
  const totalTodayCount = blocks.length;
  const overallAdherence = totalTodayCount > 0 ? Math.round((completedTodayCount / totalTodayCount) * 100) : 0;
  const streakDays = focusSessions.length > 0 ? Array.from(new Set(focusSessions.map(s => s.startedAt.split('T')[0]))).length : 0;

  // Calendar Navigation Helpers
  const handlePrevMonth = () => {
    sound.tap();
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear(prev => prev - 1);
    } else {
      setViewMonth(prev => prev - 1);
    }
  };

  const handleNextMonth = () => {
    sound.tap();
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear(prev => prev + 1);
    } else {
      setViewMonth(prev => prev + 1);
    }
  };

  const handleGoToToday = () => {
    sound.tap();
    setViewYear(today.getFullYear());
    setViewMonth(today.getMonth());
    setSelectedDateStr(todayStr);
  };

  // Calendar Grid Calculation
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const startWeekday = new Date(viewYear, viewMonth, 1).getDay(); // 0 = Sun

  const formatDateStr = (year: number, month: number, day: number) => {
    const mm = String(month + 1).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    return `${year}-${mm}-${dd}`;
  };

  // Helper to get task data for any date
  const getTasksForDate = (dateStr: string) => {
    if (dateStr === todayStr) {
      const done = blocks.filter(b => b.completed);
      const undone = blocks.filter(b => !b.completed);
      const focusMins = focusSessions
        .filter(s => s.startedAt && s.startedAt.startsWith(todayStr))
        .reduce((sum, s) => sum + (s.durationMinutes || 0), 0);
      const review = eveningReviews.find(r => r.date === todayStr);

      return { done, undone, focusMins, review };
    }

    // Past / Other Date (Strictly real logged user sessions)
    const matchingSessions = focusSessions.filter(s => s.startedAt && s.startedAt.startsWith(dateStr));
    const review = eveningReviews.find(r => r.date === dateStr);

    // Derived past done tasks from actual focus sessions
    let done: ScheduleBlock[] = matchingSessions.map((s) => ({
      id: s.id,
      title: s.blockTitle,
      category: s.category,
      startTime: '09:00',
      endTime: '10:30',
      durationMinutes: s.durationMinutes,
      completed: true,
      actualDurationMinutes: s.durationMinutes,
    }));

    let undone: ScheduleBlock[] = [];

    const focusMins = done.reduce((sum, b) => sum + (b.durationMinutes || 0), 0);

    return { done, undone, focusMins, review };
  };

  const selectedData = getTasksForDate(selectedDateStr);

  const handleRolloverTask = (title: string, category: BlockCategory) => {
    sound.tap();
    addBlock({
      title,
      category,
      startTime: '10:00',
      endTime: '11:00',
      durationMinutes: 60,
      completed: false,
    });
    showToast(`"${title}" added to today's schedule!`);
  };

  return (
    <div className="min-h-screen bg-[#0B1220] text-[#E6EDF7] pb-36 max-w-lg mx-auto">
      <Header title="Insights & Calendar" subtitle="Analyze rhythm & inspect done/undone tasks by date" />

      <main className="p-4 space-y-5">
        {/* Top Performance Overview Cards */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="p-3.5 rounded-2xl bg-[#121B2B] border border-[#1E2C42] space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] text-[#22E3A5] font-semibold uppercase tracking-wider">
              <Brain className="w-3.5 h-3.5" />
              <span>Deep Focus</span>
            </div>
            <p className="text-xl font-bold font-mono tracking-tight text-[#E6EDF7]">
              {totalFocusedHours}h
            </p>
            <span className="text-[10px] text-[#7A8699]">Logged overall</span>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#121B2B] border border-[#1E2C42] space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] text-[#4F8CFF] font-semibold uppercase tracking-wider">
              <Flame className="w-3.5 h-3.5" />
              <span>Adherence</span>
            </div>
            <p className="text-xl font-bold font-mono tracking-tight text-[#E6EDF7]">
              {overallAdherence}%
            </p>
            <span className="text-[10px] text-[#7A8699]">Completed</span>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#121B2B] border border-[#1E2C42] space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] text-[#F59E0B] font-semibold uppercase tracking-wider">
              <Award className="w-3.5 h-3.5" />
              <span>Streak</span>
            </div>
            <p className="text-xl font-bold font-mono tracking-tight text-[#E6EDF7]">
              {streakDays} {streakDays === 1 ? 'Day' : 'Days'}
            </p>
            <span className="text-[10px] text-[#7A8699]">Consistency</span>
          </div>
        </div>

        {/* Interactive Calendar Feature */}
        <section className="p-4 rounded-3xl bg-[#121B2B] border border-[#1E2C42] space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarIcon className="w-4 h-4 text-[#4F8CFF]" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#E6EDF7]">
                {monthNames[viewMonth]} {viewYear}
              </h3>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={handleGoToToday}
                className="px-2.5 py-1 rounded-lg bg-[#1C2B3F] hover:bg-[#253852] text-[10px] font-semibold text-[#4F8CFF] transition-all cursor-pointer"
              >
                Today
              </button>
              <button
                onClick={handlePrevMonth}
                className="p-1 rounded-lg bg-[#101826] hover:bg-[#1C293D] text-[#7A8699] hover:text-[#E6EDF7] transition-all cursor-pointer"
                aria-label="Previous Month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={handleNextMonth}
                className="p-1 rounded-lg bg-[#101826] hover:bg-[#1C293D] text-[#7A8699] hover:text-[#E6EDF7] transition-all cursor-pointer"
                aria-label="Next Month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Weekday Labels */}
          <div className="grid grid-cols-7 text-center text-[10px] font-semibold text-[#7A8699] uppercase tracking-wider border-b border-[#1C2C40] pb-2">
            <span>Sun</span>
            <span>Mon</span>
            <span>Tue</span>
            <span>Wed</span>
            <span>Thu</span>
            <span>Fri</span>
            <span>Sat</span>
          </div>

          {/* Calendar Day Cells */}
          <div className="grid grid-cols-7 gap-1 text-center text-xs">
            {/* Empty slots before start weekday */}
            {Array.from({ length: startWeekday }).map((_, i) => (
              <div key={`empty-${i}`} className="h-9" />
            ))}

            {/* Month Days */}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const dateStr = formatDateStr(viewYear, viewMonth, day);
              const isSelected = dateStr === selectedDateStr;
              const isTodayDate = dateStr === todayStr;

              const dayTasks = getTasksForDate(dateStr);
              const totalCount = dayTasks.done.length + dayTasks.undone.length;
              const hasDone = dayTasks.done.length > 0;
              const hasUndone = dayTasks.undone.length > 0;

              return (
                <button
                  key={dateStr}
                  onClick={() => {
                    sound.tap();
                    setSelectedDateStr(dateStr);
                  }}
                  className={`h-10 rounded-xl flex flex-col items-center justify-center relative transition-all cursor-pointer border ${
                    isSelected
                      ? 'bg-[#4F8CFF]/20 border-[#4F8CFF] text-white font-bold ring-1 ring-[#4F8CFF]'
                      : isTodayDate
                      ? 'bg-[#1C2D45] border-[#2E4566] text-[#22E3A5] font-bold'
                      : 'bg-[#0B1220]/60 border-transparent hover:bg-[#152236] text-[#C5D2E6]'
                  }`}
                >
                  <span className="text-xs leading-none">{day}</span>
                  
                  {/* Status Indicator Dot */}
                  {totalCount > 0 && (
                    <div className="flex items-center gap-0.5 mt-1">
                      {hasDone && (
                        <span className={`w-1.5 h-1.5 rounded-full ${hasUndone ? 'bg-[#F59E0B]' : 'bg-[#22E3A5]'}`} />
                      )}
                      {!hasDone && hasUndone && (
                        <span className="w-1.5 h-1.5 rounded-full bg-[#EF4444]" />
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Selected Date Inspector */}
        <section className="p-4 rounded-3xl bg-[#121B2B] border border-[#1E2C42] space-y-4">
          <div className="flex items-center justify-between border-b border-[#1C2C40] pb-3">
            <div>
              <span className="text-[10px] font-mono font-bold text-[#4F8CFF] uppercase tracking-wider">
                {selectedDateStr === todayStr ? "Today's Task Inspector" : "Date Inspector"}
              </span>
              <h4 className="text-sm font-bold text-[#E6EDF7] mt-0.5">
                {new Date(selectedDateStr + 'T00:00:00').toLocaleDateString(undefined, {
                  weekday: 'long',
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric'
                })}
              </h4>
            </div>

            <div className="flex items-center gap-2 text-xs font-mono font-semibold">
              <span className="px-2.5 py-1 rounded-lg bg-[#22E3A5]/15 text-[#22E3A5]">
                {selectedData.done.length} Done
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-[#F59E0B]/15 text-[#F59E0B]">
                {selectedData.undone.length} Undone
              </span>
            </div>
          </div>

          {/* Focus Time Logged on Selected Date */}
          <div className="flex items-center justify-between p-3 rounded-2xl bg-[#0B1220] border border-[#1C2A3F]">
            <div className="flex items-center gap-2 text-xs text-[#7A8699]">
              <Clock className="w-4 h-4 text-[#22E3A5]" />
              <span>Total Focus Time Logged</span>
            </div>
            <span className="text-sm font-bold font-mono text-[#22E3A5]">
              {selectedData.focusMins} mins
            </span>
          </div>

          {/* Done Tasks Section */}
          <div className="space-y-2">
            <h5 className="text-xs font-semibold uppercase tracking-wider text-[#22E3A5] flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Done Tasks ({selectedData.done.length})</span>
            </h5>

            {selectedData.done.length > 0 ? (
              <div className="space-y-1.5">
                {selectedData.done.map((task) => (
                  <div
                    key={task.id}
                    className="p-3 rounded-2xl bg-[#0D1624] border border-[#1B293E] flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-5 h-5 rounded-full bg-[#22E3A5]/20 text-[#22E3A5] flex items-center justify-center shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5 stroke-[2.5]" />
                      </div>
                      <span className="text-[#E6EDF7] font-medium truncate">{task.title}</span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[11px] font-mono text-[#7A8699]">{task.durationMinutes}m</span>
                      <CategoryBadge category={task.category} showIcon={false} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-[#0D1624] border border-[#1B293E] text-center text-xs text-[#7A8699]">
                No completed tasks recorded for this date.
              </div>
            )}
          </div>

          {/* Undone Tasks Section */}
          <div className="space-y-2 pt-1">
            <h5 className="text-xs font-semibold uppercase tracking-wider text-[#F59E0B] flex items-center gap-1.5">
              <XCircle className="w-3.5 h-3.5" />
              <span>Undone / Uncompleted Tasks ({selectedData.undone.length})</span>
            </h5>

            {selectedData.undone.length > 0 ? (
              <div className="space-y-1.5">
                {selectedData.undone.map((task) => (
                  <div
                    key={task.id}
                    className="p-3 rounded-2xl bg-[#0D1624] border border-[#1B293E] flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-5 h-5 rounded-full bg-[#F59E0B]/20 text-[#F59E0B] flex items-center justify-center shrink-0">
                        <XCircle className="w-3.5 h-3.5 stroke-[2.5]" />
                      </div>
                      <span className="text-[#C5D2E6] font-medium truncate">{task.title}</span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => handleRolloverTask(task.title, task.category)}
                        className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F59E0B]/15 text-[#F59E0B] hover:bg-[#F59E0B]/25 text-[10px] font-semibold transition-all cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Rollover to Today</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-[#0D1624] border border-[#1B293E] text-center text-xs text-[#7A8699]">
                No undone tasks on this date. Clean slate!
              </div>
            )}
          </div>

          {/* Review Note / Reflection if recorded */}
          {selectedData.review && (
            <div className="pt-2 border-t border-[#1C2C40] space-y-1.5">
              <span className="text-[11px] font-semibold text-[#4F8CFF] uppercase tracking-wide flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Evening Review & Reflection</span>
              </span>
              <div className="p-3 rounded-2xl bg-[#0B1220] border border-[#1C2A3F] text-xs text-[#C5D2E6] space-y-1">
                {selectedData.review.notes && <p className="italic">"{selectedData.review.notes}"</p>}
                {selectedData.review.aiInsight && (
                  <p className="text-[#4F8CFF] text-[11px] mt-1 font-medium">{selectedData.review.aiInsight}</p>
                )}
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
};
