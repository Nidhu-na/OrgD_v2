import React from 'react';
import { useScheduleStore, getTodayWeekday } from '../store/useScheduleStore';
import { Header } from '../components/Header';
import { CategoryBadge } from '../components/CategoryBadge';
import { ProgressRing } from '../components/ProgressRing';
import { formatTimeRange, timeToMinutes } from '../lib/adaptiveEngine';
import { Play, Pause, Check, Shuffle, Clock, ChevronRight, Sparkles, CheckCircle2 } from 'lucide-react';
import { sound } from '../lib/sound';

export const HomeScreen: React.FC = () => {
  const weeklySchedules = useScheduleStore(state => state.weeklySchedules);
  const todayWeekday = getTodayWeekday();
  const blocks = weeklySchedules[todayWeekday] || [];

  const startFocus = useScheduleStore(state => state.startFocus);
  const toggleBlockCompleteStore = useScheduleStore(state => state.toggleBlockComplete);
  const reshuffleDayStore = useScheduleStore(state => state.reshuffleDay);
  const setScreen = useScheduleStore(state => state.setScreen);

  const toggleBlockComplete = (id: string) => toggleBlockCompleteStore(id, todayWeekday);
  const reshuffleDay = () => reshuffleDayStore(todayWeekday);

  const activeFocusBlockId = useScheduleStore(state => state.activeFocusBlockId);
  const isFocusRunning = useScheduleStore(state => state.isFocusRunning);
  const pauseFocus = useScheduleStore(state => state.pauseFocus);
  const resumeFocus = useScheduleStore(state => state.resumeFocus);

  // Compute Now, Next, and Undone/Overdue blocks
  const now = new Date();
  const currentClockMinutes = now.getHours() * 60 + now.getMinutes();

  // Find all uncompleted blocks whose scheduled end time has already elapsed
  const undoneBlocks = blocks.filter(b => {
    if (b.completed) return false;
    if (activeFocusBlockId === b.id) return false;
    const endMins = timeToMinutes(b.endTime);
    return currentClockMinutes >= endMins;
  });

  // Find active block occurring right now in this exact time window
  const activeCurrentIndex = blocks.findIndex(b => {
    const s = timeToMinutes(b.startTime);
    const e = timeToMinutes(b.endTime);
    return currentClockMinutes >= s && currentClockMinutes < e && !b.completed;
  });

  // Find active focus block if running
  const activeFocusIndex = activeFocusBlockId
    ? blocks.findIndex(b => b.id === activeFocusBlockId)
    : -1;

  // Find first upcoming block in future (ignoring past undone blocks)
  const upcomingIndex = blocks.findIndex(b => {
    if (b.completed) return false;
    const s = timeToMinutes(b.startTime);
    return s > currentClockMinutes;
  });

  let nowIndex = -1;
  if (activeFocusIndex !== -1) {
    nowIndex = activeFocusIndex;
  } else if (activeCurrentIndex !== -1) {
    nowIndex = activeCurrentIndex;
  } else if (upcomingIndex !== -1) {
    nowIndex = upcomingIndex;
  }

  const nowBlock = nowIndex !== -1 ? blocks[nowIndex] : null;
  const nextBlock = nowIndex !== -1 && nowIndex + 1 < blocks.length ? blocks[nowIndex + 1] : null;

  // Day Completion Metrics
  const totalBlocks = blocks.length;
  const completedBlocks = blocks.filter(b => b.completed).length;
  const percentage = totalBlocks > 0 ? Math.round((completedBlocks / totalBlocks) * 100) : 0;

  // Delay detection (Only behind if no active focus session is tracking current work)
  const isFocusActive = activeFocusBlockId !== null;
  const isNowBlockFocused = nowBlock && activeFocusBlockId === nowBlock.id;

  const isRunningBehind =
    nowBlock &&
    !nowBlock.completed &&
    !isFocusActive &&
    !isNowBlockFocused &&
    currentClockMinutes > timeToMinutes(nowBlock.startTime) + 15;

  const delayMinutes = nowBlock ? Math.max(0, currentClockMinutes - timeToMinutes(nowBlock.startTime)) : 0;

  return (
    <div className="min-h-screen bg-[#0B1220] text-[#E6EDF7] pb-36 max-w-lg mx-auto">
      <Header title="Today" subtitle="Plan less. Do more. Stay on track." />

      <main className="p-4 space-y-5">
        {/* Day Progress Ring Card */}
        <section aria-label="Day Overview" className="p-4 rounded-3xl bg-[#121B2B] border border-[#1E2C42] flex items-center justify-between shadow-sm">
          <div className="space-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#7A8699]">Day Momentum</span>
            <h2 className="text-xl font-bold tracking-tight text-[#E6EDF7]">
              {completedBlocks} of {totalBlocks} done
              {undoneBlocks.length > 0 && (
                <span className="text-xs font-semibold text-[#F87171] ml-2 font-mono">
                  ({undoneBlocks.length} undone)
                </span>
              )}
            </h2>
            <p className="text-xs text-[#7A8699]">
              {percentage === 100
                ? 'All blocks completed for today.'
                : undoneBlocks.length > 0
                ? `${undoneBlocks.length} task(s) missed — tap Fix Day to reschedule to now.`
                : `${100 - percentage}% remaining until evening wind-down.`}
            </p>
          </div>

          <ProgressRing percentage={percentage} size={64} strokeWidth={5}>
            <span className="text-xs font-bold font-mono text-[#22E3A5]">{percentage}%</span>
          </ProgressRing>
        </section>

        {/* 1. Undone Tasks Warning Alert with Direct "Fix Day" Action */}
        {undoneBlocks.length > 0 && !isFocusActive && (
          <aside aria-label="Undone Tasks Alert" className="p-4 rounded-2xl bg-[#EF4444]/10 border border-[#EF4444]/30 flex items-center justify-between animate-in fade-in">
            <div className="flex items-center gap-3">
              <div className="w-2.5 h-2.5 rounded-full bg-[#EF4444] animate-ping shrink-0" />
              <div className="text-xs">
                <span className="font-bold text-[#F87171] tracking-wide block uppercase font-mono">
                  {undoneBlocks.length} Task{undoneBlocks.length > 1 ? 's' : ''} Undone
                </span>
                <span className="text-[#9EABB8] block mt-0.5">
                  Scheduled time passed without completion. Tap Fix Day to adapt your schedule to now.
                </span>
              </div>
            </div>
            <button
              onClick={reshuffleDay}
              className="px-3.5 py-2 rounded-xl bg-[#EF4444] hover:bg-[#DC2626] text-white font-bold text-xs shrink-0 active:scale-95 transition-transform shadow-lg shadow-[#EF4444]/25 ml-2 cursor-pointer"
            >
              Fix Day
            </button>
          </aside>
        )}

        {/* 2. Live Adaptive Focus Status or Overrun Alert */}
        {isFocusActive ? (
          <aside aria-label="Focus Session Status" className="p-3.5 rounded-2xl bg-[#22E3A5]/10 border border-[#22E3A5]/30 flex items-center justify-between animate-in fade-in">
            <div className="flex items-center gap-2.5">
              <div className="w-2 h-2 rounded-full bg-[#22E3A5] animate-ping" />
              <div className="text-xs">
                <span className="font-semibold text-[#22E3A5]">Focus session active • On track</span>
                <span className="text-[#9EABB8] block">Fix Day will adapt upcoming blocks after this session.</span>
              </div>
            </div>
            <button
              onClick={reshuffleDay}
              className="px-3 py-1.5 rounded-xl bg-[#22E3A5] text-black font-semibold text-xs shrink-0 active:scale-95 transition-transform"
            >
              Fix Day
            </button>
          </aside>
        ) : isRunningBehind && undoneBlocks.length === 0 ? (
          <aside aria-label="Schedule Alert" className="p-3.5 rounded-2xl bg-[#F59E0B]/10 border border-[#F59E0B]/30 flex items-center justify-between animate-in fade-in">
            <div className="flex items-center gap-2.5">
              <div className="w-2 h-2 rounded-full bg-[#F59E0B] animate-ping" />
              <div className="text-xs">
                <span className="font-semibold text-[#F59E0B]">You’re ~{delayMinutes}m behind</span>
                <span className="text-[#9EABB8] block">Tap reshuffle to smoothly adapt upcoming blocks.</span>
              </div>
            </div>
            <button
              onClick={reshuffleDay}
              className="px-3 py-1.5 rounded-xl bg-[#F59E0B] text-black font-semibold text-xs shrink-0 active:scale-95 transition-transform"
            >
              Fix Day
            </button>
          </aside>
        ) : null}

        {/* Big "NOW" Card with Dual-Light Halo & Specular Rim Lighting */}
        {nowBlock ? (
          <section aria-label="Current Activity" className="relative p-5 rounded-3xl bg-gradient-to-b from-[#162338] to-[#121C2D] border border-[#2B3E5C] glass-card-specular overflow-hidden">
            {/* Dual-Light Ambient Halos */}
            <div className="absolute top-0 right-0 w-36 h-36 bg-[#4F8CFF]/15 rounded-full blur-2xl pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-36 h-36 bg-[#22E3A5]/12 rounded-full blur-2xl pointer-events-none" />

            <div className="flex items-center justify-between pb-3">
              <div className="flex items-center gap-2">
                <span className="flex h-2.5 w-2.5 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#22E3A5] opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#22E3A5]"></span>
                </span>
                <span className="text-xs font-bold uppercase tracking-wider text-[#22E3A5]">Now</span>
              </div>
              <CategoryBadge category={nowBlock.category} />
            </div>

            <div className="space-y-1.5 py-1">
              <h3 className="text-2xl font-bold tracking-tight text-[#E6EDF7] leading-snug">
                {nowBlock.title}
              </h3>
              <div className="flex items-center gap-2 text-xs text-[#7A8699] font-mono flex-wrap">
                <Clock className="w-3.5 h-3.5 text-[#22E3A5]" />
                <span>{formatTimeRange(nowBlock.startTime, nowBlock.endTime)}</span>
                <span>•</span>
                {currentClockMinutes >= timeToMinutes(nowBlock.startTime) ? (
                  <>
                    <span className="text-[#22E3A5] font-semibold">
                      {Math.min(nowBlock.durationMinutes, Math.max(0, currentClockMinutes - timeToMinutes(nowBlock.startTime)))}m elapsed
                    </span>
                    <span>({Math.max(0, timeToMinutes(nowBlock.endTime) - currentClockMinutes)}m left)</span>
                  </>
                ) : (
                  <span>{nowBlock.durationMinutes} mins planned</span>
                )}
              </div>
            </div>

            {/* Radiant Multi-Color Progress Track (#4F8CFF -> #38BDF8 -> #22E3A5) */}
            <div className="my-3 w-full h-2 rounded-full bg-[#080E18] border border-[#1C2C43] overflow-hidden p-0.5">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#4F8CFF] via-[#38BDF8] to-[#22E3A5] transition-all duration-500 shadow-sm"
                style={{
                  width: `${Math.min(
                    100,
                    Math.max(
                      5,
                      Math.round(
                        ((currentClockMinutes - timeToMinutes(nowBlock.startTime)) /
                          Math.max(1, nowBlock.durationMinutes)) *
                          100
                      )
                    )
                  )}%`,
                }}
              />
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2.5 pt-4">
              {activeFocusBlockId === nowBlock.id ? (
                <button
                  onClick={isFocusRunning ? pauseFocus : resumeFocus}
                  className="flex-1 h-12 rounded-2xl bg-[#22E3A5]/20 border border-[#22E3A5]/50 hover:bg-[#22E3A5]/30 text-[#22E3A5] font-bold text-sm flex items-center justify-center gap-2 shadow-md shadow-[#22E3A5]/10 active:scale-[0.98] transition-all cursor-pointer"
                >
                  <span className="relative flex h-2.5 w-2.5">
                    {isFocusRunning && (
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#22E3A5] opacity-75" />
                    )}
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#22E3A5]" />
                  </span>
                  <span>{isFocusRunning ? 'Ongoing Focus (Pause)' : 'Ongoing Focus (Resume)'}</span>
                </button>
              ) : (
                <button
                  onClick={() => startFocus(nowBlock.id)}
                  className="flex-1 h-12 rounded-2xl bg-[#4F8CFF] hover:bg-[#3d7beb] active:scale-[0.98] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-md shadow-[#4F8CFF]/20 transition-all cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current stroke-none" />
                  <span>Start Focus</span>
                </button>
              )}

              <button
                onClick={() => toggleBlockComplete(nowBlock.id)}
                title="Mark completed"
                className="w-12 h-12 rounded-2xl bg-[#1A283E] hover:bg-[#223552] border border-[#2D4364] flex items-center justify-center text-[#7A8699] hover:text-[#22E3A5] active:scale-95 transition-all"
              >
                <Check className="w-5 h-5 stroke-[2.5]" />
              </button>
            </div>
          </section>
        ) : (
          <section aria-label="Day Complete" className="p-6 rounded-3xl bg-[#121B2B] border border-[#1E2C42] text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#22E3A5]/15 border border-[#22E3A5]/30 flex items-center justify-center text-[#22E3A5] mx-auto">
              <CheckCircle2 className="w-6 h-6 stroke-[2]" />
            </div>
            <h3 className="text-xl font-bold text-[#E6EDF7]">Your day is clear</h3>
            <p className="text-xs text-[#7A8699] max-w-xs mx-auto">
              All planned blocks have concluded. Take 30 seconds to review your day before sleep.
            </p>
            <button
              onClick={() => setScreen('review')}
              className="px-4 py-2 rounded-xl bg-[#4F8CFF] text-white text-xs font-semibold"
            >
              Start Evening Review
            </button>
          </section>
        )}

        {/* Small "NEXT" Card */}
        {nextBlock && (
          <section aria-label="Up Next" className="p-4 rounded-2xl bg-[#101826] border border-[#1C293D] flex items-center justify-between hover:border-[#283C5A] transition-colors">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#7A8699]">Next</span>
                <span className="text-[11px] font-mono text-[#7A8699]">at {nextBlock.startTime}</span>
              </div>
              <h4 className="text-sm font-semibold text-[#D4DFEE]">
                {nextBlock.title}
              </h4>
            </div>
            <div className="flex items-center gap-2">
              <CategoryBadge category={nextBlock.category} showIcon={false} />
            </div>
          </section>
        )}

        {/* Timeline Preview Header */}
        <div className="flex items-center justify-between pt-2 px-1">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#7A8699]">Today’s Timeline</h3>
          <button
            onClick={() => setScreen('schedule')}
            className="text-xs font-medium text-[#4F8CFF] hover:underline flex items-center gap-1"
          >
            <span>Full Schedule</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Compact Timeline Blocks */}
        <div className="space-y-2">
          {blocks.map((block) => {
            const isNow = nowBlock?.id === block.id;
            const isFocused = activeFocusBlockId === block.id;
            const isUndone = !block.completed && currentClockMinutes >= timeToMinutes(block.endTime) && !isFocused;
            return (
              <div
                key={block.id}
                className={`p-3 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                  block.completed
                    ? 'bg-[#0D1522]/60 border-[#162132] opacity-60'
                    : isFocused
                    ? 'bg-[#0F2420] border-[#22E3A5] shadow-lg shadow-[#22E3A5]/10 ring-1 ring-[#22E3A5]'
                    : isUndone
                    ? 'bg-[#1C1016] border-[#EF4444]/40 hover:border-[#EF4444]'
                    : isNow
                    ? 'bg-[#142136] border-[#385278]'
                    : 'bg-[#101826] border-[#1C293D] hover:border-[#283C5A]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    onClick={() => toggleBlockComplete(block.id)}
                    className={`w-5 h-5 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                      block.completed
                        ? 'bg-[#22E3A5] border-[#22E3A5] text-black'
                        : isFocused
                        ? 'border-[#22E3A5] bg-[#22E3A5]/20 text-[#22E3A5]'
                        : isUndone
                        ? 'border-[#EF4444]/60 hover:border-[#EF4444] bg-[#2A151C]'
                        : 'border-[#2D3E56] hover:border-[#4F8CFF]'
                    }`}
                  >
                    {block.completed && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </button>

                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2">
                      <p className={`text-xs font-medium truncate ${
                        block.completed
                          ? 'line-through text-[#637288]'
                          : isUndone
                          ? 'text-[#FCA5A5]'
                          : 'text-[#E6EDF7]'
                      }`}>
                        {block.title}
                      </p>

                      {isUndone && (
                        <span className="px-1.5 py-0.2 rounded bg-[#EF4444]/20 border border-[#EF4444]/40 text-[#F87171] text-[9px] font-mono font-bold uppercase tracking-wider shrink-0">
                          Undone
                        </span>
                      )}

                      {/* Live Toggling Green Light Indicator */}
                      {isFocused && (
                        <span className="flex h-2.5 w-2.5 relative shrink-0" title="Ongoing Focus Task">
                          <span className={`animate-ping absolute inline-flex h-full w-full rounded-full bg-[#22E3A5] ${isFocusRunning ? 'opacity-90' : 'opacity-40'}`} />
                          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#22E3A5]" />
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 text-[10px] font-mono text-[#7A8699]">
                      <span>{block.startTime} – {block.endTime}</span>
                      {isUndone && (
                        <span className="text-[#F87171] font-semibold">
                          • Missed (ended at {block.endTime})
                        </span>
                      )}
                      {isFocused && (
                        <span className="text-[#22E3A5] font-bold uppercase font-sans tracking-wide">
                          • {isFocusRunning ? 'Ongoing Focus' : 'Focus Paused'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <CategoryBadge category={block.category} showIcon={false} />
                  {!block.completed && (
                    <button
                      onClick={() => isFocused ? (isFocusRunning ? pauseFocus() : resumeFocus()) : startFocus(block.id)}
                      className={`p-1.5 rounded-lg border transition-all cursor-pointer ${
                        isFocused
                          ? 'bg-[#22E3A5]/20 border-[#22E3A5] text-[#22E3A5]'
                          : 'bg-[#1B273C] border-transparent text-[#4F8CFF] hover:bg-[#253652]'
                      }`}
                      title={isFocused ? (isFocusRunning ? 'Pause Focus' : 'Resume Focus') : 'Start Focus'}
                    >
                      {isFocused && isFocusRunning ? (
                        <Pause className="w-3 h-3 fill-current stroke-none" />
                      ) : (
                        <Play className="w-3 h-3 fill-current stroke-none" />
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
};
