import { ScheduleBlock, BlockCategory, UserPreferences } from '../types';

export function timeToMinutes(timeStr: string): number {
  if (!timeStr) return 0;
  const [hours, minutes] = timeStr.split(':').map(Number);
  return (hours || 0) * 60 + (minutes || 0);
}

export function minutesToTime(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const hours = Math.floor(normalized / 60);
  const minutes = normalized % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export function formatTimeRange(start: string, end: string): string {
  const formatSingle = (t: string) => {
    const [h, m] = t.split(':').map(Number);
    const period = h >= 12 ? 'PM' : 'AM';
    const displayH = h % 12 === 0 ? 12 : h % 12;
    return m === 0 ? `${displayH} ${period}` : `${displayH}:${String(m).padStart(2, '0')} ${period}`;
  };
  return `${formatSingle(start)} – ${formatSingle(end)}`;
}

export function generateInitialSchedule(prefs: UserPreferences): ScheduleBlock[] {
  return [];
}

/**
 * Reschedules downstream blocks when a block's actual time stretches or shifts.
 */
export function shiftDownstreamBlocks(
  blocks: ScheduleBlock[],
  modifiedBlockId: string,
  newDurationMinutes: number
): ScheduleBlock[] {
  const index = blocks.findIndex(b => b.id === modifiedBlockId);
  if (index === -1) return blocks;

  const updated: ScheduleBlock[] = [...blocks];
  const target = { ...updated[index] };
  target.durationMinutes = Math.max(5, newDurationMinutes);
  
  const startMins = timeToMinutes(target.startTime);
  const endMins = startMins + target.durationMinutes;
  target.endTime = minutesToTime(endMins);
  updated[index] = target;

  let currentCursor = endMins;

  // Cascade downstream blocks
  for (let i = index + 1; i < updated.length; i++) {
    const block = { ...updated[i] };
    if (!block.completed) {
      block.startTime = minutesToTime(currentCursor);
      currentCursor += block.durationMinutes;
      block.endTime = minutesToTime(currentCursor);
      updated[i] = block;
    } else {
      currentCursor = timeToMinutes(block.endTime);
    }
  }

  return updated;
}

/**
 * "Reshuffle my day" 1-tap adaptive engine
 */
export function reshuffleSchedule(
  blocks: ScheduleBlock[],
  currentClockMinutes?: number,
  sleepTime: string = '23:00',
  activeFocusBlockId?: string | null
): {
  updatedBlocks: ScheduleBlock[];
  minutesShifted: number;
  message: string;
} {
  const now = new Date();
  const realNowMinutes = currentClockMinutes ?? (now.getHours() * 60 + now.getMinutes());
  let sleepMins = timeToMinutes(sleepTime);

  // If focus is active, preserve active focus block and start reshuffling from index AFTER active block
  let startIndex = -1;
  if (activeFocusBlockId) {
    const activeIndex = blocks.findIndex(b => b.id === activeFocusBlockId);
    if (activeIndex !== -1) {
      startIndex = activeIndex + 1;
    }
  }

  if (startIndex === -1) {
    startIndex = blocks.findIndex(b => !b.completed);
  }

  if (startIndex === -1 || startIndex >= blocks.length) {
    return {
      updatedBlocks: blocks,
      minutesShifted: 0,
      message: 'Active focus session in progress. Schedule is on track.'
    };
  }

  const updated: ScheduleBlock[] = [...blocks];

  // Calculate cursor start time: use end time of previous block (e.g. the active focus block) or realNowMinutes
  let cursor = realNowMinutes;
  if (startIndex > 0) {
    const prevBlock = updated[startIndex - 1];
    const prevEnd = timeToMinutes(prevBlock.endTime);
    cursor = Math.max(realNowMinutes, prevEnd);
  }

  const firstPending = updated[startIndex];
  const originalPlannedStart = timeToMinutes(firstPending.startTime);
  const diff = cursor - originalPlannedStart;

  if (sleepMins <= realNowMinutes) {
    sleepMins += 1440;
  }

  const isBehind = diff > 10;
  const compressionRatio = isBehind && (cursor + 360 > sleepMins) ? 0.85 : 1.0;

  for (let i = startIndex; i < updated.length; i++) {
    const block = { ...updated[i] };
    if (block.completed) continue;

    let dur = block.durationMinutes;

    if (compressionRatio < 1.0 && (block.category === 'break' || block.category === 'personal')) {
      dur = Math.max(10, Math.round(dur * compressionRatio));
    }

    block.startTime = minutesToTime(cursor);
    block.durationMinutes = dur;
    cursor += dur;
    block.endTime = minutesToTime(cursor);

    updated[i] = block;
  }

  const hadUndone = blocks.some(b => !b.completed && timeToMinutes(b.endTime) <= realNowMinutes && b.id !== activeFocusBlockId);

  let message = "Schedule adapted. You're on track.";
  if (hadUndone) {
    message = "Day Fixed: Undone tasks smoothly rescheduled starting from now.";
  } else if (activeFocusBlockId) {
    message = "Upcoming tasks adapted around your active focus session.";
  } else if (diff > 15) {
    message = `You're ${diff} mins behind — schedule adjusted.`;
  } else if (diff < -15) {
    message = `You're ${Math.abs(diff)} mins ahead of schedule.`;
  }

  return {
    updatedBlocks: updated,
    minutesShifted: diff,
    message
  };
}
