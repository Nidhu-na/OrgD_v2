import React, { useState, useRef } from 'react';
import { useScheduleStore } from '../store/useScheduleStore';
import { Header } from '../components/Header';
import { CategoryBadge, CATEGORY_CONFIG } from '../components/CategoryBadge';
import { ScheduleBlock, BlockCategory, DAYS_OF_WEEK, DayOfWeek } from '../types';
import { Plus, Trash2, ArrowUp, ArrowDown, Clock, Check, X, Shuffle, Edit2, Play, Pause, Copy } from 'lucide-react';
import { formatTimeRange, timeToMinutes, minutesToTime } from '../lib/adaptiveEngine';
import { sound } from '../lib/sound';

export const ScheduleEditorScreen: React.FC = () => {
  const blocks = useScheduleStore(state => state.blocks);
  const updateBlock = useScheduleStore(state => state.updateBlock);
  const addBlock = useScheduleStore(state => state.addBlock);
  const removeBlock = useScheduleStore(state => state.removeBlock);
  const reorderBlocks = useScheduleStore(state => state.reorderBlocks);
  const toggleBlockComplete = useScheduleStore(state => state.toggleBlockComplete);
  const reshuffleDay = useScheduleStore(state => state.reshuffleDay);
  const showToast = useScheduleStore(state => state.showToast);
  const activeFocusBlockId = useScheduleStore(state => state.activeFocusBlockId);
  const isFocusRunning = useScheduleStore(state => state.isFocusRunning);
  const startFocus = useScheduleStore(state => state.startFocus);
  const pauseFocus = useScheduleStore(state => state.pauseFocus);
  const resumeFocus = useScheduleStore(state => state.resumeFocus);
  const removeAllBlocks = useScheduleStore(state => state.removeAllBlocks);
  const importScheduleBlocks = useScheduleStore(state => state.importScheduleBlocks);

  const selectedDay = useScheduleStore(state => state.selectedDay);
  const setSelectedDay = useScheduleStore(state => state.setSelectedDay);
  const weeklySchedules = useScheduleStore(state => state.weeklySchedules);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [editingBlock, setEditingBlock] = useState<ScheduleBlock | null>(null);
  const [isAddingBlock, setIsAddingBlock] = useState(false);

  // New Block temporary state
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<BlockCategory>('deep_work');
  const [newStartTime, setNewStartTime] = useState('09:00');
  const [newEndTime, setNewEndTime] = useState('09:45');
  const [newDuration, setNewDuration] = useState(45);

  const presets = [15, 30, 45, 60, 90, 120];

  const handleOpenAddModal = () => {
    const lastBlock = blocks[blocks.length - 1];
    const start = lastBlock ? lastBlock.endTime : '09:00';
    const startMins = timeToMinutes(start);
    const end = minutesToTime(startMins + 45);

    setNewStartTime(start);
    setNewEndTime(end);
    setNewDuration(45);
    setNewTitle('');
    setIsAddingBlock(true);
  };

  // Helper for updating start time in Add Modal
  const handleNewStartChange = (val: string) => {
    setNewStartTime(val);
    const startMins = timeToMinutes(val);
    setNewEndTime(minutesToTime(startMins + newDuration));
  };

  // Helper for updating end time in Add Modal
  const handleNewEndChange = (val: string) => {
    setNewEndTime(val);
    const startMins = timeToMinutes(newStartTime);
    const endMins = timeToMinutes(val);
    if (endMins > startMins) {
      setNewDuration(endMins - startMins);
    }
  };

  // Helper for preset click in Add Modal
  const handleNewPresetClick = (dur: number) => {
    sound.tap();
    setNewDuration(dur);
    const startMins = timeToMinutes(newStartTime);
    setNewEndTime(minutesToTime(startMins + dur));
  };

  const handleAddNew = () => {
    if (!newTitle.trim()) return;
    sound.tap();

    addBlock({
      title: newTitle.trim(),
      category: newCategory,
      durationMinutes: newDuration,
      startTime: newStartTime,
      endTime: newEndTime,
      completed: false,
    });

    setNewTitle('');
    setIsAddingBlock(false);
  };

  // Edit Modal helpers
  const handleEditStartChange = (val: string) => {
    if (!editingBlock) return;
    const startMins = timeToMinutes(val);
    const newEnd = minutesToTime(startMins + editingBlock.durationMinutes);
    setEditingBlock({
      ...editingBlock,
      startTime: val,
      endTime: newEnd
    });
  };

  const handleEditEndChange = (val: string) => {
    if (!editingBlock) return;
    const startMins = timeToMinutes(editingBlock.startTime);
    const endMins = timeToMinutes(val);
    let dur = editingBlock.durationMinutes;
    if (endMins > startMins) {
      dur = endMins - startMins;
    }
    setEditingBlock({
      ...editingBlock,
      endTime: val,
      durationMinutes: dur
    });
  };

  const handleEditPresetClick = (dur: number) => {
    if (!editingBlock) return;
    sound.tap();
    const startMins = timeToMinutes(editingBlock.startTime);
    const newEnd = minutesToTime(startMins + dur);
    setEditingBlock({
      ...editingBlock,
      durationMinutes: dur,
      endTime: newEnd
    });
  };

  const handleEditSave = () => {
    if (!editingBlock) return;
    sound.tap();

    updateBlock(editingBlock.id, {
      title: editingBlock.title,
      category: editingBlock.category,
      durationMinutes: editingBlock.durationMinutes,
      startTime: editingBlock.startTime,
      endTime: editingBlock.endTime
    }, true);
    setEditingBlock(null);
  };

  // Export & Import Schedule Handlers
  const handleExportSchedule = () => {
    sound.tap();
    if (blocks.length === 0) {
      showToast(`No tasks to export for ${selectedDay}.`);
      return;
    }
    try {
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(blocks, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", `orgd-schedule-${selectedDay.toLowerCase()}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      showToast(`Exported ${selectedDay} schedule (${blocks.length} tasks).`);
      sound.focusComplete();
    } catch {
      showToast("Failed to export schedule.");
    }
  };

  const handleImportSchedule = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        const importedBlocks = Array.isArray(parsed) ? parsed : parsed.blocks;

        if (Array.isArray(importedBlocks) && importedBlocks.length > 0) {
          importScheduleBlocks(importedBlocks);
          showToast(`Imported ${importedBlocks.length} tasks into ${selectedDay} schedule.`);
          sound.focusComplete();
        } else {
          showToast("Invalid schedule JSON file format.");
        }
      } catch {
        showToast("Error reading schedule JSON file.");
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const triggerImportFileInput = () => {
    sound.tap();
    fileInputRef.current?.click();
  };

  const todayStr = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date().getDay()];
  const now = new Date();
  const currentClockMinutes = now.getHours() * 60 + now.getMinutes();
  const isSelectedToday = selectedDay === todayStr;
  const undoneCount = isSelectedToday
    ? blocks.filter(b => !b.completed && currentClockMinutes >= timeToMinutes(b.endTime)).length
    : 0;

  return (
    <div className="min-h-screen bg-[#0B1220] text-[#E6EDF7] pb-36 max-w-lg mx-auto">
      <Header title="Schedule" subtitle="Select day & customize your weekly routine" />

      <main className="p-4 space-y-4">
        {/* Upside of Add Block: Weekday Selector Bar */}
        <div className="bg-[#0D1522] p-1.5 rounded-2xl border border-[#1C2C43] shadow-md flex items-center justify-between gap-1">
          {DAYS_OF_WEEK.map((day) => {
            const isSelected = selectedDay === day;
            const isToday = todayStr === day;
            const dayBlocksCount = (weeklySchedules[day] || []).length;

            return (
              <button
                key={day}
                onClick={() => setSelectedDay(day)}
                className={`flex-1 py-2 px-1 rounded-xl flex flex-col items-center justify-center transition-all cursor-pointer relative ${
                  isSelected
                    ? 'bg-[#2563EB] text-white shadow-md shadow-[#2563EB]/30 font-bold scale-[1.03]'
                    : 'bg-transparent text-[#7A8699] hover:text-[#E6EDF7] hover:bg-[#142338]'
                }`}
              >
                <span className="text-xs tracking-wide uppercase font-semibold">{day}</span>

                {/* Count Badge */}
                <span className={`text-[10px] font-mono mt-0.5 px-1.5 py-0.2 rounded-full ${
                  isSelected
                    ? 'bg-white/20 text-white font-bold'
                    : dayBlocksCount > 0
                    ? 'bg-[#22E3A5]/15 text-[#22E3A5]'
                    : 'text-[#475569]'
                }`}>
                  {dayBlocksCount}
                </span>

                {/* Today Indicator Dot */}
                {isToday && (
                  <span className={`absolute -top-1 -right-0.5 w-2 h-2 rounded-full ${
                    isSelected ? 'bg-[#22E3A5]' : 'bg-[#2563EB]'
                  } ring-2 ring-[#0D1522]`} title="Today" />
                )}
              </button>
            );
          })}
        </div>

        {/* Undone Tasks Banner if tasks ended without completion */}
        {undoneCount > 0 && (
          <aside aria-label="Undone Tasks Alert" className="p-3.5 rounded-2xl bg-[#EF4444]/10 border border-[#EF4444]/30 flex items-center justify-between animate-in fade-in">
            <div className="flex items-center gap-2.5">
              <div className="w-2.5 h-2.5 rounded-full bg-[#EF4444] animate-ping shrink-0" />
              <div className="text-xs">
                <span className="font-bold text-[#F87171] uppercase font-mono block">
                  {undoneCount} Undone Task{undoneCount > 1 ? 's' : ''} Today
                </span>
                <span className="text-[#9EABB8] text-[11px] block">
                  End time passed. Tap Fix Day to adapt schedule to now.
                </span>
              </div>
            </div>
            <button
              onClick={reshuffleDay}
              className="px-3 py-1.5 rounded-xl bg-[#EF4444] hover:bg-[#DC2626] text-white font-bold text-xs shrink-0 active:scale-95 transition-transform shadow-md shadow-[#EF4444]/25 cursor-pointer ml-2"
            >
              Fix Day
            </button>
          </aside>
        )}

        {/* Top toolbar */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {blocks.length > 0 && (
              <button
                onClick={() => {
                  sound.tap();
                  removeAllBlocks();
                  showToast(`All ${selectedDay} tasks cleared.`);
                }}
                className="p-2 rounded-xl bg-[#EF4444]/15 hover:bg-[#EF4444]/25 border border-[#EF4444]/30 text-[#EF4444] transition-all active:scale-95 cursor-pointer flex items-center justify-center"
                title={`Clear all tasks for ${selectedDay}`}
                aria-label={`Clear all tasks for ${selectedDay}`}
              >
                <Trash2 className="w-4 h-4 stroke-[2]" />
              </button>
            )}
            <span className="text-xs font-mono text-[#7A8699]">
              {selectedDay} Schedule ({blocks.length} {blocks.length === 1 ? 'block' : 'blocks'})
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Import (Down Arrow) */}
            <button
              onClick={triggerImportFileInput}
              className="p-2 rounded-full bg-[#142338] hover:bg-[#1D324F] border border-[#223652] text-[#4F8CFF] transition-all active:scale-95 cursor-pointer flex items-center justify-center"
              title={`Import tasks into ${selectedDay}`}
              aria-label="Import tasks"
            >
              <ArrowDown className="w-4 h-4 stroke-[2.5]" />
            </button>

            {/* Export (Up Arrow) */}
            <button
              onClick={handleExportSchedule}
              className="p-2 rounded-full bg-[#142338] hover:bg-[#1D324F] border border-[#223652] text-[#22E3A5] transition-all active:scale-95 cursor-pointer flex items-center justify-center"
              title={`Export tasks from ${selectedDay}`}
              aria-label="Export tasks"
            >
              <ArrowUp className="w-4 h-4 stroke-[2.5]" />
            </button>

            {/* Add Block */}
            <button
              onClick={handleOpenAddModal}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#2563EB] hover:bg-[#1d4ed8] text-white text-xs font-semibold active:scale-95 transition-all shadow-sm cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Add Block</span>
            </button>
          </div>
        </div>

        {/* Schedule List */}
        {blocks.length === 0 ? (
          <div className="p-8 text-center rounded-3xl border border-[#1E2C42] bg-[#0E1624]/60 space-y-3 my-4">
            <div className="w-12 h-12 rounded-2xl bg-[#142338] border border-[#223652] text-[#4F8CFF] flex items-center justify-center mx-auto">
              <Clock className="w-6 h-6 stroke-[1.5]" />
            </div>
            <h4 className="font-bold text-sm text-[#E6EDF7]">No tasks scheduled for {selectedDay}</h4>
            <p className="text-xs text-[#7A8699] max-w-xs mx-auto">
              Create your custom routine or schedule blocks for {selectedDay}.
            </p>
            <div className="pt-2 flex items-center justify-center">
              {/* Add Task Block */}
              <button
                onClick={handleOpenAddModal}
                className="px-4 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1d4ed8] text-white text-xs font-semibold flex items-center gap-1.5 transition-all shadow-md active:scale-95 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Add Task Block</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
          {blocks.map((block, index) => {
            const isFocused = activeFocusBlockId === block.id;
            const isUndone = isSelectedToday && !block.completed && currentClockMinutes >= timeToMinutes(block.endTime) && !isFocused;
            return (
              <div
                key={block.id}
                className={`p-3.5 rounded-2xl border transition-all ${
                  block.completed
                    ? 'bg-[#0E1624]/60 border-[#172335] opacity-60'
                    : isFocused
                    ? 'bg-[#0F2420] border-[#22E3A5] shadow-lg shadow-[#22E3A5]/10 ring-1 ring-[#22E3A5]'
                    : isUndone
                    ? 'bg-[#1C1016] border-[#EF4444]/40 hover:border-[#EF4444]'
                    : 'bg-[#121B2B] border-[#1E2C42] hover:border-[#2C405F]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    {/* Complete Checkbox */}
                    <button
                      onClick={() => toggleBlockComplete(block.id)}
                      className={`w-5 h-5 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                        block.completed
                          ? 'bg-[#22E3A5] border-[#22E3A5] text-black'
                          : isFocused
                          ? 'border-[#22E3A5] bg-[#22E3A5]/20 text-[#22E3A5]'
                          : isUndone
                          ? 'border-[#EF4444]/60 hover:border-[#EF4444] bg-[#2A151C]'
                          : 'border-[#2C3E57] hover:border-[#4F8CFF]'
                      }`}
                    >
                      {block.completed && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </button>

                    {/* Title & Timing */}
                    <div
                      onClick={() => setEditingBlock(block)}
                      className="min-w-0 cursor-pointer flex-1 group"
                    >
                      <div className="flex items-center gap-2">
                        <p className={`text-sm font-semibold truncate ${
                          block.completed
                            ? 'line-through text-[#66778F]'
                            : isUndone
                            ? 'text-[#FCA5A5]'
                            : 'text-[#E6EDF7] group-hover:text-[#4F8CFF]'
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

                        <Edit2 className="w-3 h-3 text-[#7A8699] opacity-0 group-hover:opacity-100 transition-opacity" />
                      </div>

                      <div className="flex items-center gap-2 text-xs text-[#7A8699] font-mono mt-0.5">
                        <span>{block.startTime} – {block.endTime}</span>
                        <span>•</span>
                        <span>{block.durationMinutes}m</span>
                        {isUndone && (
                          <span className="text-[#F87171] font-semibold font-sans">
                            • Missed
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

                {/* Right actions: Badge + Focus + Reorder buttons */}
                <div className="flex items-center gap-1.5 shrink-0">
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
                        <Pause className="w-3.5 h-3.5 fill-current stroke-none" />
                      ) : (
                        <Play className="w-3.5 h-3.5 fill-current stroke-none" />
                      )}
                    </button>
                  )}

                  {/* Move Up */}
                  <button
                    disabled={index === 0}
                    onClick={() => reorderBlocks(index, index - 1)}
                    className="p-1 rounded-md text-[#5E6F87] hover:text-[#E6EDF7] disabled:opacity-20 active:scale-95 transition-all"
                    title="Move earlier"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>

                  {/* Move Down */}
                  <button
                    disabled={index === blocks.length - 1}
                    onClick={() => reorderBlocks(index, index + 1)}
                    className="p-1 rounded-md text-[#5E6F87] hover:text-[#E6EDF7] disabled:opacity-20 active:scale-95 transition-all"
                    title="Move later"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
        </div>
      )}
      </main>

      {/* Edit Block Modal (Matching design mockup) */}
      {editingBlock && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-start justify-center p-4 pt-8 sm:pt-12 overflow-y-auto animate-in fade-in">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleEditSave();
            }}
            className="w-full max-w-md bg-[#0D1522] border border-[#1C2B42] rounded-3xl p-5 space-y-4 shadow-2xl animate-in slide-in-from-top-4 text-left max-h-[85vh] overflow-y-auto pb-6 mb-12"
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-2 border-b border-[#1E2D44]">
              <div>
                <h3 className="font-bold text-lg text-[#E6EDF7]">Tune Schedule Block</h3>
                <p className="text-xs text-[#7A8699]">Define exact start and end times</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingBlock(null)}
                className="p-1 rounded-full text-[#7A8699] hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Task Name */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-[#7A8699] uppercase tracking-wider font-mono">TASK NAME</label>
              <input
                type="text"
                value={editingBlock.title}
                onChange={(e) => setEditingBlock({ ...editingBlock, title: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleEditSave();
                  }
                }}
                className="w-full bg-[#080E18] border border-[#2563EB] rounded-xl px-3.5 py-2.5 text-sm text-[#E6EDF7] focus:outline-none focus:border-[#3B82F6]"
              />
            </div>

            {/* Set Start & End Time */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-bold text-[#7A8699] uppercase tracking-wider font-mono">SET START & END TIME</label>
                <span className="text-xs font-mono font-bold text-[#22E3A5]">{editingBlock.durationMinutes} minutes</span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {/* Start Time Box */}
                <div className="p-3 rounded-2xl bg-[#080E18] border border-[#1C2C43] space-y-1 focus-within:border-[#2563EB]">
                  <span className="text-[10px] font-mono font-bold text-[#7A8699] uppercase tracking-wider block">START TIME</span>
                  <div className="flex items-center justify-between">
                    <input
                      type="time"
                      value={editingBlock.startTime}
                      onChange={(e) => handleEditStartChange(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleEditSave();
                        }
                      }}
                      className="bg-transparent font-mono font-bold text-lg text-[#E6EDF7] focus:outline-none w-full"
                    />
                    <Clock className="w-4 h-4 text-[#7A8699] shrink-0" />
                  </div>
                </div>

                {/* End Time Box */}
                <div className="p-3 rounded-2xl bg-[#080E18] border border-[#1C2C43] space-y-1 focus-within:border-[#2563EB]">
                  <span className="text-[10px] font-mono font-bold text-[#7A8699] uppercase tracking-wider block">END TIME</span>
                  <div className="flex items-center justify-between">
                    <input
                      type="time"
                      value={editingBlock.endTime}
                      onChange={(e) => handleEditEndChange(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleEditSave();
                        }
                      }}
                      className="bg-transparent font-mono font-bold text-lg text-[#E6EDF7] focus:outline-none w-full"
                    />
                    <Clock className="w-4 h-4 text-[#7A8699] shrink-0" />
                  </div>
                </div>
              </div>
            </div>



            {/* Category */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-[#7A8699] uppercase tracking-wider font-mono">CATEGORY</label>
              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(CATEGORY_CONFIG) as BlockCategory[]).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setEditingBlock({ ...editingBlock, category: cat })}
                    className={`py-2.5 px-2 rounded-xl text-xs font-medium border text-center transition-all ${
                      editingBlock.category === cat
                        ? 'border-[#2563EB] bg-[#1E3A8A]/30 text-[#4F8CFF] font-semibold'
                        : 'border-[#1C2C43] bg-[#080E18] text-[#7A8699] hover:text-[#E6EDF7]'
                    }`}
                  >
                    {CATEGORY_CONFIG[cat].label}
                  </button>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-between pt-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  removeBlock(editingBlock.id);
                  setEditingBlock(null);
                }}
                className="p-3 rounded-xl bg-[#2A1820] text-[#F87171] hover:bg-[#3D1E28] transition-colors shrink-0"
                title="Delete block"
              >
                <Trash2 className="w-4 h-4 stroke-[2]" />
              </button>

              <button
                type="submit"
                className="flex-1 h-12 rounded-xl bg-[#2563EB] hover:bg-[#1d4ed8] text-white text-sm font-semibold shadow-lg shadow-[#2563EB]/25 active:scale-[0.98] transition-all"
              >
                Save & Shift Schedule
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add New Block Modal (Matching design mockup screenshot) */}
      {isAddingBlock && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-start justify-center p-4 pt-8 sm:pt-12 overflow-y-auto animate-in fade-in">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (newTitle.trim()) {
                handleAddNew();
              }
            }}
            className="w-full max-w-md bg-[#0D1522] border border-[#1C2B42] rounded-3xl p-5 space-y-4 shadow-2xl animate-in slide-in-from-top-4 text-left max-h-[85vh] overflow-y-auto pb-6 mb-12"
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-2 border-b border-[#1E2D44]">
              <div>
                <h3 className="font-bold text-lg text-[#E6EDF7]">Schedule New Task</h3>
                <p className="text-xs text-[#7A8699]">Define exact start and end times</p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddingBlock(false)}
                className="p-1 rounded-full text-[#7A8699] hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Task Name */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-[#7A8699] uppercase tracking-wider font-mono">TASK NAME</label>
              <input
                type="text"
                autoFocus
                placeholder="e.g. System Architecture, Team Standup, Run 5k"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (newTitle.trim()) {
                      handleAddNew();
                    }
                  }
                }}
                className="w-full bg-[#080E18] border border-[#2563EB] rounded-xl px-3.5 py-2.5 text-sm text-[#E6EDF7] focus:outline-none focus:border-[#3B82F6]"
              />
            </div>

            {/* Set Start & End Time */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-bold text-[#7A8699] uppercase tracking-wider font-mono">SET START & END TIME</label>
                <span className="text-xs font-mono font-bold text-[#22E3A5]">{newDuration} minutes</span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {/* Start Time Box */}
                <div className="p-3 rounded-2xl bg-[#080E18] border border-[#1C2C43] space-y-1 focus-within:border-[#2563EB]">
                  <span className="text-[10px] font-mono font-bold text-[#7A8699] uppercase tracking-wider block">START TIME</span>
                  <div className="flex items-center justify-between">
                    <input
                      type="time"
                      value={newStartTime}
                      onChange={(e) => handleNewStartChange(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          if (newTitle.trim()) {
                            handleAddNew();
                          }
                        }
                      }}
                      className="bg-transparent font-mono font-bold text-lg text-[#E6EDF7] focus:outline-none w-full"
                    />
                    <Clock className="w-4 h-4 text-[#7A8699] shrink-0" />
                  </div>
                </div>

                {/* End Time Box */}
                <div className="p-3 rounded-2xl bg-[#080E18] border border-[#1C2C43] space-y-1 focus-within:border-[#2563EB]">
                  <span className="text-[10px] font-mono font-bold text-[#7A8699] uppercase tracking-wider block">END TIME</span>
                  <div className="flex items-center justify-between">
                    <input
                      type="time"
                      value={newEndTime}
                      onChange={(e) => handleNewEndChange(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          if (newTitle.trim()) {
                            handleAddNew();
                          }
                        }
                      }}
                      className="bg-transparent font-mono font-bold text-lg text-[#E6EDF7] focus:outline-none w-full"
                    />
                    <Clock className="w-4 h-4 text-[#7A8699] shrink-0" />
                  </div>
                </div>
              </div>
            </div>



            {/* Category */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-[#7A8699] uppercase tracking-wider font-mono">CATEGORY</label>
              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(CATEGORY_CONFIG) as BlockCategory[]).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setNewCategory(cat)}
                    className={`py-2.5 px-2 rounded-xl text-xs font-medium border text-center transition-all ${
                      newCategory === cat
                        ? 'border-[#2563EB] bg-[#1E3A8A]/30 text-[#4F8CFF] font-semibold'
                        : 'border-[#1C2C43] bg-[#080E18] text-[#7A8699] hover:text-[#E6EDF7]'
                    }`}
                  >
                    {CATEGORY_CONFIG[cat].label}
                  </button>
                ))}
              </div>
            </div>

            {/* Primary Action Button */}
            <button
              type="submit"
              disabled={!newTitle.trim()}
              className="w-full h-12 rounded-xl bg-[#2563EB] hover:bg-[#1d4ed8] disabled:opacity-40 text-white font-semibold text-sm shadow-lg shadow-[#2563EB]/25 active:scale-[0.98] transition-all"
            >
              Add to Schedule
            </button>
          </form>
        </div>
      )}

      {/* Hidden File Input for Task Import */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleImportSchedule}
        accept=".json"
        className="hidden"
      />
    </div>
  );
};
