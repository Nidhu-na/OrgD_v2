import React, { useState, useEffect, useRef } from 'react';
import { useScheduleStore } from '../store/useScheduleStore';
import { Play, Pause, Check, X, Shield, Clock, Maximize2, Minimize2, GripHorizontal } from 'lucide-react';
import { CategoryBadge } from '../components/CategoryBadge';
import { formatTimeRange } from '../lib/adaptiveEngine';

export const FocusModeScreen: React.FC = () => {
  const blocks = useScheduleStore(state => state.blocks);
  const activeFocusBlockId = useScheduleStore(state => state.activeFocusBlockId);
  const focusSecondsRemaining = useScheduleStore(state => state.focusSecondsRemaining);
  const focusInitialSeconds = useScheduleStore(state => state.focusInitialSeconds);
  const focusElapsedSeconds = useScheduleStore(state => state.focusElapsedSeconds);
  const isFocusRunning = useScheduleStore(state => state.isFocusRunning);
  const theme = useScheduleStore(state => state.theme);

  const pauseFocus = useScheduleStore(state => state.pauseFocus);
  const resumeFocus = useScheduleStore(state => state.resumeFocus);
  const tickFocus = useScheduleStore(state => state.tickFocus);
  const finishFocus = useScheduleStore(state => state.finishFocus);
  const exitFocus = useScheduleStore(state => state.exitFocus);
  const syncFocusToRealTime = useScheduleStore(state => state.syncFocusToRealTime);

  const [isExpanded, setIsExpanded] = useState(false);

  // Draggable widget position state
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<{ startX: number; startY: number; posX: number; posY: number }>({
    startX: 0,
    startY: 0,
    posX: 0,
    posY: 0,
  });

  // Handle Drag Start (mouse or touch)
  const handleDragStart = (e: React.MouseEvent | React.TouchEvent) => {
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    const currentX = position?.x ?? Math.max(16, (window.innerWidth - 340) / 2);
    const currentY = position?.y ?? Math.max(16, window.innerHeight - 240);

    dragRef.current = {
      startX: clientX,
      startY: clientY,
      posX: currentX,
      posY: currentY,
    };
    setIsDragging(true);
  };

  useEffect(() => {
    if (!isDragging) return;

    const handleMove = (e: MouseEvent | TouchEvent) => {
      const clientX = 'touches' in e ? (e as TouchEvent).touches[0].clientX : (e as MouseEvent).clientX;
      const clientY = 'touches' in e ? (e as TouchEvent).touches[0].clientY : (e as MouseEvent).clientY;

      const deltaX = clientX - dragRef.current.startX;
      const deltaY = clientY - dragRef.current.startY;

      const newX = Math.max(8, Math.min(window.innerWidth - 340, dragRef.current.posX + deltaX));
      const newY = Math.max(8, Math.min(window.innerHeight - 160, dragRef.current.posY + deltaY));

      setPosition({ x: newX, y: newY });
    };

    const handleEnd = () => {
      setIsDragging(false);
    };

    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleEnd);
    window.addEventListener('touchmove', handleMove);
    window.addEventListener('touchend', handleEnd);

    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleEnd);
      window.removeEventListener('touchmove', handleMove);
      window.removeEventListener('touchend', handleEnd);
    };
  }, [isDragging]);

  // Timer interval hook
  useEffect(() => {
    let interval: any = null;
    if (isFocusRunning) {
      interval = setInterval(() => {
        tickFocus();
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isFocusRunning, tickFocus]);

  if (!activeFocusBlockId) return null;

  const activeBlock = blocks.find(b => b.id === activeFocusBlockId) || {
    id: 'unknown',
    title: 'Deep Focus Session',
    category: 'deep_work' as const,
    startTime: '09:00',
    endTime: '10:00',
    durationMinutes: 60,
  };

  // Format seconds into MM:SS
  const mins = Math.floor(focusSecondsRemaining / 60);
  const secs = focusSecondsRemaining % 60;
  const timeDisplay = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const elapsedMins = Math.floor(focusElapsedSeconds / 60);
  const progressRatio = focusInitialSeconds > 0
    ? Math.min(1, Math.max(0, (focusInitialSeconds - focusSecondsRemaining) / focusInitialSeconds))
    : 0;

  const isDark = theme === 'dark';

  // EXPANDED FULL-SCREEN OVERLAY VIEW
  if (isExpanded) {
    return (
      <div className={`fixed inset-0 z-50 flex flex-col justify-between p-6 select-none max-w-lg mx-auto ${
        isDark ? 'bg-[#0B1220] text-[#E6EDF7]' : 'bg-[#F7F9FC] text-[#1A2233]'
      }`}>
        {/* Top Header */}
        <div className="pt-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CategoryBadge category={activeBlock.category} />
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#142136] text-[10px] text-[#22E3A5] font-mono">
              <Shield className="w-3 h-3 stroke-[2]" />
              <span>Notifications Muted</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsExpanded(false)}
              className="p-2 rounded-full text-[#7A8699] hover:text-[#E6EDF7] hover:bg-[#162032] transition-colors"
              title="Minimize to card widget"
            >
              <Minimize2 className="w-5 h-5 stroke-[2]" />
            </button>

            <button
              onClick={exitFocus}
              className="p-2 rounded-full text-[#7A8699] hover:text-[#E6EDF7] hover:bg-[#162032] transition-colors"
              title="Close focus mode"
            >
              <X className="w-5 h-5 stroke-[2]" />
            </button>
          </div>
        </div>

        {/* Center Timer Display */}
        <div className="my-auto text-center space-y-6">
          <div className="space-y-2">
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight px-4 line-clamp-2">
              {activeBlock.title}
            </h2>
            <div className="flex items-center justify-center gap-2 text-xs text-[#7A8699] font-mono">
              <Clock className="w-3.5 h-3.5 text-[#4F8CFF]" />
              <span>Scheduled {formatTimeRange(activeBlock.startTime, activeBlock.endTime)}</span>
              <span>•</span>
              <span className="text-[#22E3A5] font-bold">{elapsedMins}m elapsed</span>
            </div>
          </div>

          {/* Radial Dial */}
          <div className="relative w-64 h-64 mx-auto flex items-center justify-center">
            <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 256 256">
              <circle cx="128" cy="128" r="110" stroke="#152134" strokeWidth="6" fill="transparent" />
              <circle
                cx="128"
                cy="128"
                r="110"
                stroke="#4F8CFF"
                strokeWidth="6"
                strokeDasharray={2 * Math.PI * 110}
                strokeDashoffset={2 * Math.PI * 110 * (1 - progressRatio)}
                strokeLinecap="round"
                className="transition-all duration-1000 ease-linear"
                fill="transparent"
              />
            </svg>

            {isFocusRunning && (
              <div className="absolute inset-4 rounded-full border border-[#4F8CFF]/20 animate-pulse pointer-events-none" />
            )}

            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-5xl sm:text-6xl font-mono font-bold tracking-tight">
                {timeDisplay}
              </span>
              <span className="text-xs text-[#7A8699] font-mono mt-1">
                {isFocusRunning ? 'focusing' : 'paused'}
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Controls */}
        <div className="pb-8 space-y-3">
          <div className="flex items-center justify-center gap-3">
            {isFocusRunning ? (
              <button
                onClick={pauseFocus}
                className="w-14 h-14 rounded-full bg-[#18263D] border border-[#273B5B] flex items-center justify-center text-white hover:bg-[#203350] active:scale-95 transition-all shadow-md"
                title="Pause"
              >
                <Pause className="w-5 h-5 stroke-[2]" />
              </button>
            ) : (
              <button
                onClick={resumeFocus}
                className="w-14 h-14 rounded-full bg-[#4F8CFF] flex items-center justify-center text-white hover:bg-[#3d7beb] active:scale-95 transition-all shadow-lg shadow-[#4F8CFF]/25"
                title="Resume"
              >
                <Play className="w-5 h-5 fill-current stroke-none ml-0.5" />
              </button>
            )}

            <button
              onClick={syncFocusToRealTime}
              className="w-14 h-14 rounded-full bg-[#18263D] border border-[#273B5B] hover:border-[#4F8CFF] flex flex-col items-center justify-center text-[#4F8CFF] active:scale-95 transition-all shadow-md"
              title="Auto-adjust timer to current real-world clock time"
            >
              <Clock className="w-4 h-4 stroke-[2]" />
              <span className="text-[8px] font-mono font-bold mt-0.5 uppercase">Sync</span>
            </button>

            <button
              onClick={() => finishFocus(true)}
              className="h-14 px-5 rounded-full bg-[#1A2638] border border-[#2E4261] hover:border-[#22E3A5] flex items-center gap-2 text-[#22E3A5] font-semibold text-xs active:scale-95 transition-all"
            >
              <Check className="w-4 h-4 stroke-[2.5]" />
              <span>Finish Block</span>
            </button>
          </div>

          <p className="text-center text-[11px] text-[#7A8699]">
            Overruns automatically shift downstream blocks
          </p>
        </div>
      </div>
    );
  }

  // FLOATING SQUARE / COMPACT CARD WIDGET VIEW (Draggable anywhere on screen)
  const widgetStyle: React.CSSProperties = position
    ? { left: `${position.x}px`, top: `${position.y}px`, bottom: 'auto' }
    : { bottom: '80px', left: '50%', transform: 'translateX(-50%)' };

  return (
    <div
      style={widgetStyle}
      className={`fixed w-[92%] max-w-[340px] z-50 p-3.5 rounded-3xl border backdrop-blur-2xl shadow-2xl space-y-2.5 transition-shadow select-none ${
        isDark ? 'bg-[#121B2B]/95 border-[#23354E] text-[#E6EDF7]' : 'bg-white/95 border-[#E2E8F0] text-[#1A2233]'
      } ${isDragging ? 'shadow-[#4F8CFF]/30 ring-2 ring-[#4F8CFF]/50 scale-[1.02]' : ''}`}
    >
      {/* Top Drag Handle Bar */}
      <div
        onMouseDown={handleDragStart}
        onTouchStart={handleDragStart}
        className="flex items-center justify-between cursor-grab active:cursor-grabbing pb-1 border-b border-[#1E2D44]/40 hover:bg-white/5 rounded-t-xl px-1 transition-colors group"
        title="Click or touch and drag to move widget anywhere on screen"
      >
        <div className="flex items-center gap-1.5">
          <GripHorizontal className="w-4 h-4 text-[#7A8699] group-hover:text-[#4F8CFF] transition-colors" />
          <span className="text-[10px] uppercase tracking-wider text-[#7A8699] font-mono font-semibold">
            Focus Widget
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex h-2 w-2 shrink-0 items-center justify-center">
            {isFocusRunning && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#22E3A5] opacity-75" />
            )}
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#22E3A5]" />
          </div>
          <CategoryBadge category={activeBlock.category} showIcon={false} />

          <div
            className="flex items-center gap-0.5 ml-1"
            onMouseDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setIsExpanded(true)}
              className="p-1 rounded-lg text-[#7A8699] hover:text-[#E6EDF7] transition-colors"
              title="Expand fullscreen"
            >
              <Maximize2 className="w-3.5 h-3.5 stroke-[2]" />
            </button>
            <button
              onClick={exitFocus}
              className="p-1 rounded-lg text-[#7A8699] hover:text-[#E6EDF7] transition-colors"
              title="Close focus mode"
            >
              <X className="w-3.5 h-3.5 stroke-[2]" />
            </button>
          </div>
        </div>
      </div>

      {/* Middle Row: Title & Big Countdown Timer */}
      <div className="flex items-center justify-between gap-3 px-1">
        <div className="min-w-0 flex-1 space-y-0.5 cursor-pointer" onClick={() => setIsExpanded(true)}>
          <h4 className="text-xs font-bold truncate hover:text-[#4F8CFF] transition-colors">
            {activeBlock.title}
          </h4>
          <div className="flex items-center gap-1.5 text-[10px] text-[#7A8699] font-mono">
            <span>{activeBlock.startTime} – {activeBlock.endTime}</span>
            <span>•</span>
            <span className="text-[#22E3A5] font-semibold">{elapsedMins}m done</span>
          </div>
        </div>

        {/* Countdown Big Time */}
        <div className="text-right font-mono font-bold text-2xl tracking-tight text-[#E6EDF7] dark:text-[#E6EDF7]">
          {timeDisplay}
        </div>
      </div>

      {/* Bottom Controls: Play/Pause, Sync, Done */}
      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#1E2D44]/60">
        <button
          onClick={isFocusRunning ? pauseFocus : resumeFocus}
          className="flex-1 py-1.5 rounded-xl bg-[#1A283E] text-white hover:bg-[#233653] font-semibold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-all"
        >
          {isFocusRunning ? <Pause className="w-3.5 h-3.5 stroke-[2.5]" /> : <Play className="w-3.5 h-3.5 fill-current stroke-none" />}
          <span>{isFocusRunning ? 'Pause' : 'Resume'}</span>
        </button>

        <button
          onClick={syncFocusToRealTime}
          className="px-2.5 py-1.5 rounded-xl bg-[#1A283E] text-[#4F8CFF] hover:bg-[#233653] font-semibold text-xs flex items-center gap-1 active:scale-95 transition-all"
          title="Sync timer to current real time"
        >
          <Clock className="w-3.5 h-3.5" />
          <span className="text-[10px] font-mono font-bold">Sync</span>
        </button>

        <button
          onClick={() => finishFocus(true)}
          className="px-3 py-1.5 rounded-xl bg-[#22E3A5]/20 text-[#22E3A5] border border-[#22E3A5]/40 hover:bg-[#22E3A5]/30 font-semibold text-xs flex items-center gap-1 active:scale-95 transition-all"
        >
          <Check className="w-3.5 h-3.5 stroke-[3]" />
          <span className="text-[10px] font-bold">Done</span>
        </button>
      </div>
    </div>
  );
};

