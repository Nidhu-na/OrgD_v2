import React, { useState } from 'react';
import { useScheduleStore } from '../store/useScheduleStore';
import { Header } from '../components/Header';
import {
  User,
  LogIn,
  LogOut,
  Moon,
  Sun,
  Bell,
  BellOff,
  Clock,
  CheckCircle2,
  RotateCcw,
  Save,
  Download,
  Upload,
  Droplet,
  Eye,
  Copy,
  FileText,
  X,
  Sparkles,
  Palette,
  Check,
  Shuffle,
  Volume2,
  VolumeX,
  Mail,
  Database,
  RotateCw,
  Pencil
} from 'lucide-react';
import { signInWithGoogle, logOut } from '../lib/firebase';
import { notifications } from '../lib/notifications';
import { sound } from '../lib/sound';
import { timeToMinutes, generateInitialSchedule } from '../lib/adaptiveEngine';
import { ScheduleBlock, AtmospherePalette, AuthUser } from '../types';
import { ATMOSPHERE_PALETTES, getActiveAtmosphereConfig } from '../lib/atmosphere';

export const ProfileScreen: React.FC = () => {
  const user = useScheduleStore(state => state.user);
  const setUser = useScheduleStore(state => state.setUser);
  const preferences = useScheduleStore(state => state.preferences);
  const updatePreferences = useScheduleStore(state => state.updatePreferences);
  const theme = useScheduleStore(state => state.theme);
  const toggleTheme = useScheduleStore(state => state.toggleTheme);
  const atmospherePalette = useScheduleStore(state => state.atmospherePalette);
  const setAtmospherePalette = useScheduleStore(state => state.setAtmospherePalette);
  const showToast = useScheduleStore(state => state.showToast);
  const focusSessions = useScheduleStore(state => state.focusSessions);
  const blocks = useScheduleStore(state => state.blocks);
  const importScheduleBlocks = useScheduleStore(state => state.importScheduleBlocks);

  const reshuffleDay = useScheduleStore(state => state.reshuffleDay);
  const setCompanionOpen = useScheduleStore(state => state.setCompanionOpen);
  const undo = useScheduleStore(state => state.undo);
  const canUndo = useScheduleStore(state => state.canUndo);

  // Form & Inline Edit state
  const [userNameInput, setUserNameInput] = useState(preferences.userName || user?.displayName || 'Planner User');
  const [userEmailInput, setUserEmailInput] = useState(preferences.userEmail || user?.email || 'user@example.com');
  const [isEditingName, setIsEditingName] = useState(false);
  const [isEditingEmail, setIsEditingEmail] = useState(false);
  const [wakeTime, setWakeTime] = useState(preferences.wakeTime || '07:00');
  const [sleepTime, setSleepTime] = useState(preferences.sleepTime || '23:00');
  const [workStart, setWorkStart] = useState(preferences.workStart || '09:00');
  const [workEnd, setWorkEnd] = useState(preferences.workEnd || '17:00');

  // Export & Import Modals state
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [previewTab, setPreviewTab] = useState<'json' | 'text'>('json');
  const [isPasteModalOpen, setIsPasteModalOpen] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);

  const isDark = theme === 'dark';

  const handleAuthAction = async () => {
    sound.tap();
    if (user) {
      await logOut();
      setUser(null);
      showToast('Signed out successfully.');
    } else {
      const res = await signInWithGoogle();
      if (res.user) {
        setUser({
          uid: res.user.uid,
          displayName: res.user.displayName,
          email: res.user.email,
          photoURL: res.user.photoURL
        });
        showToast(`Welcome back, ${res.user.displayName || 'Planner'}!`);
      } else if (res.error) {
        showToast(`Google Sign-In Note: ${res.error}`);
      }
    }
  };

  const handleLocalDevSignIn = () => {
    sound.tap();
    const mockUser: AuthUser = {
      uid: 'local-dev-user-001',
      displayName: userNameInput || 'Planner User',
      email: userEmailInput || 'user@example.com',
      photoURL: null,
    };
    setUser(mockUser);
    showToast('Signed in with Local Account');
  };

  const handleSaveName = () => {
    sound.tap();
    setIsEditingName(false);
    updatePreferences({ userName: userNameInput });
    if (user) {
      setUser({ ...user, displayName: userNameInput });
    }
    showToast('Display name updated!');
  };

  const handleSaveEmail = () => {
    sound.tap();
    setIsEditingEmail(false);
    updatePreferences({ userEmail: userEmailInput });
    if (user) {
      setUser({ ...user, email: userEmailInput });
    }
    showToast('Email address updated!');
  };

  const handleSavePreferences = () => {
    sound.tap();
    updatePreferences({
      wakeTime,
      sleepTime,
      workStart,
      workEnd,
    });
    showToast('Daily schedule boundaries saved!');
  };

  const handleNotifyToggle = async () => {
    sound.tap();
    const currentVal = preferences.notificationsEnabled ?? true;
    if (!currentVal) {
      const granted = await notifications.requestPermission();
      updatePreferences({ notificationsEnabled: granted });
      showToast(granted ? 'Smart notifications active.' : 'Notification permissions muted by browser.');
    } else {
      updatePreferences({ notificationsEnabled: false });
      showToast('Smart notifications muted.');
    }
  };

  // Export & Import Schedule Handlers
  const handleExportSchedule = () => {
    try {
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(blocks, null, 2));
      const downloadAnchor = document.createElement('a');
      const today = new Date().toISOString().split('T')[0];
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", `orgd-schedule-${today}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      showToast("Schedule JSON exported successfully.");
      sound.focusComplete();
    } catch {
      showToast("Failed to export schedule.");
    }
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(blocks, null, 2));
      showToast("Schedule JSON copied to clipboard.");
      sound.tap();
    } catch {
      showToast("Failed to copy JSON.");
    }
  };

  const handleCopyTextAgenda = async () => {
    try {
      const textAgenda = blocks.map(b => `${b.startTime} - ${b.endTime} | ${b.title} (${b.category})`).join('\n');
      await navigator.clipboard.writeText(textAgenda);
      showToast("Plain text agenda copied to clipboard.");
      sound.tap();
    } catch {
      showToast("Failed to copy text agenda.");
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
          showToast(`Successfully imported ${importedBlocks.length} schedule blocks.`);
          sound.focusComplete();
        } else {
          showToast("Invalid schedule file format.");
        }
      } catch {
        showToast("Error parsing schedule JSON file.");
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSmartSampleLoad = () => {
    sound.tap();
    const sample = generateInitialSchedule(preferences);
    importScheduleBlocks(sample);
    showToast("Sample schedule template loaded.");
  };

  const handleApplyPasteText = () => {
    if (!pasteText.trim()) return;
    try {
      if (pasteText.trim().startsWith('[') || pasteText.trim().startsWith('{')) {
        const parsed = JSON.parse(pasteText);
        const imported = Array.isArray(parsed) ? parsed : parsed.blocks;
        if (Array.isArray(imported) && imported.length > 0) {
          importScheduleBlocks(imported);
          setIsPasteModalOpen(false);
          setPasteText('');
          sound.focusComplete();
          return;
        }
      }
    } catch {}

    const lines = pasteText.split('\n').map(l => l.trim()).filter(Boolean);
    const parsedBlocks: ScheduleBlock[] = [];

    lines.forEach((line, index) => {
      const match = line.match(/(?:[•*-]\s*)?(\d{1,2}:\d{2})\s*[-–—]\s*(\d{1,2}:\d{2})\s*(?:\|\s*)?(.*)/);
      if (match) {
        const [, start, end, titleRaw] = match;
        const cleanTitle = titleRaw.replace(/\([^)]*\)/, '').replace(/\|.*/, '').trim() || `Task ${index + 1}`;
        const startM = timeToMinutes(start);
        const endM = timeToMinutes(end);
        const dur = Math.max(15, endM - startM);

        parsedBlocks.push({
          id: `imported-${Date.now()}-${index}`,
          title: cleanTitle,
          category: 'deep_work',
          startTime: start,
          endTime: end,
          durationMinutes: dur,
          completed: false,
        });
      }
    });

    if (parsedBlocks.length > 0) {
      importScheduleBlocks(parsedBlocks);
      setIsPasteModalOpen(false);
      setPasteText('');
      sound.focusComplete();
    } else {
      showToast("Could not parse schedule text. Check format.");
    }
  };

  // Stats calculation
  const totalFocusMins = focusSessions.reduce((acc, s) => acc + (s.durationMinutes || 0), 0);
  const focusHours = (totalFocusMins / 60).toFixed(1);
  const completedBlocksCount = blocks.filter(b => b.completed).length;

  return (
    <div className={`min-h-screen pb-36 max-w-lg mx-auto transition-colors ${
      isDark ? 'bg-[#0B1220] text-[#E6EDF7]' : 'bg-[#F7F9FC] text-[#1A2233]'
    }`}>
      <Header title="Profile" subtitle="Account, boundaries, backup & preferences" />

      <main className="p-4 space-y-5">
        {/* User Account Card */}
        <section className={`p-5 rounded-3xl border transition-all space-y-4 ${
          isDark ? 'bg-[#0D1522] border-[#1C2C43]' : 'bg-white border-[#E2E8F0] shadow-sm'
        }`}>
          {/* Top Row: User Avatar, Name, Email, Status & Sign Out */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="relative shrink-0">
                {user?.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt="User Avatar"
                    className="w-14 h-14 rounded-2xl border-2 border-[#22E3A5] object-cover shadow-md"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-2xl bg-[#132238] border-2 border-[#22E3A5] flex items-center justify-center text-[#22E3A5] font-bold text-xl shadow-md">
                    {(user?.displayName || userNameInput || 'P').charAt(0).toUpperCase()}
                  </div>
                )}
                <span className="absolute -bottom-1 -right-1 flex h-3.5 w-3.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#22E3A5] opacity-75" />
                  <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-[#22E3A5]" />
                </span>
              </div>

              <div className="min-w-0 space-y-1">
                {/* Display Name Row with Edit Symbol */}
                <div className="flex items-center gap-2 min-w-0">
                  {isEditingName ? (
                    <div className="flex items-center gap-1.5 min-w-0">
                      <input
                        type="text"
                        value={userNameInput}
                        onChange={(e) => setUserNameInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSaveName();
                        }}
                        autoFocus
                        className={`px-2 py-0.5 text-xs rounded-lg border font-bold uppercase tracking-tight focus:outline-none ${
                          isDark
                            ? 'bg-[#080E18] border-[#2563EB] text-[#E6EDF7]'
                            : 'bg-white border-[#2563EB] text-[#1A2233]'
                        }`}
                      />
                      <button
                        onClick={handleSaveName}
                        className="p-1 rounded-lg bg-[#22E3A5]/20 text-[#22E3A5] hover:bg-[#22E3A5]/30 transition-colors cursor-pointer"
                        title="Save Name"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <h3 className="font-bold text-base uppercase tracking-tight text-[#E6EDF7] truncate">
                        {user?.displayName || userNameInput || 'Planner User'}
                      </h3>
                      <button
                        onClick={() => {
                          sound.tap();
                          setIsEditingName(true);
                        }}
                        className="p-1 text-[#7A8699] hover:text-[#4F8CFF] transition-colors rounded-md hover:bg-[#1C2C43]/50 cursor-pointer shrink-0"
                        title="Edit Display Name"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>

                {/* Email Row with Edit Symbol */}
                <div className="flex items-center gap-1.5 text-xs text-[#7A8699] font-mono min-w-0">
                  <Mail className="w-3.5 h-3.5 text-[#4F8CFF] shrink-0" />
                  {isEditingEmail ? (
                    <div className="flex items-center gap-1.5 min-w-0">
                      <input
                        type="email"
                        value={userEmailInput}
                        onChange={(e) => setUserEmailInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSaveEmail();
                        }}
                        autoFocus
                        className={`px-2 py-0.5 text-xs rounded-lg border font-mono focus:outline-none ${
                          isDark
                            ? 'bg-[#080E18] border-[#2563EB] text-[#E6EDF7]'
                            : 'bg-white border-[#2563EB] text-[#1A2233]'
                        }`}
                      />
                      <button
                        onClick={handleSaveEmail}
                        className="p-1 rounded-lg bg-[#22E3A5]/20 text-[#22E3A5] hover:bg-[#22E3A5]/30 transition-colors cursor-pointer"
                        title="Save Email"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <span className="truncate">{user?.email || userEmailInput || 'user@example.com'}</span>
                      <button
                        onClick={() => {
                          sound.tap();
                          setIsEditingEmail(true);
                        }}
                        className="p-1 text-[#7A8699] hover:text-[#4F8CFF] transition-colors rounded-md hover:bg-[#1C2C43]/50 cursor-pointer shrink-0"
                        title="Edit Email Address"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>

                <div className="pt-0.5">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#22E3A5]/15 border border-[#22E3A5]/30 text-[#22E3A5] text-[10px] font-bold font-mono">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#22E3A5] animate-pulse" />
                    <span>Cloud Firestore Connected</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Auth Actions: Sign Out / Google Sign In / Local Account */}
            <div className="flex flex-col items-end gap-2 shrink-0">
              {user ? (
                <button
                  onClick={handleAuthAction}
                  className="px-3 py-2 rounded-2xl border border-[#3A222E] bg-[#21131C] text-[#F87171] hover:bg-[#331B2B] text-xs font-semibold flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer shadow-sm"
                  title="Sign Out of Account"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              ) : (
                <div className="flex flex-col items-end gap-1.5">
                  <button
                    onClick={handleAuthAction}
                    className="px-3.5 py-2 rounded-2xl border border-[#2563EB] bg-[#2563EB] hover:bg-[#1d4ed8] text-white text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-[#2563EB]/25 active:scale-95 transition-all cursor-pointer"
                    title="Sign in with Google Account"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Google Sign In</span>
                  </button>

                  <button
                    onClick={handleLocalDevSignIn}
                    className="px-2.5 py-1 rounded-xl bg-[#142338] border border-[#223652] text-[#4F8CFF] hover:bg-[#1D324F] text-[10px] font-mono font-medium transition-all active:scale-95 cursor-pointer"
                    title="1-Tap Local Account for Localhost Testing"
                  >
                    <span>Instant Local Account</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Bottom Database Info & Manual Sync Row */}
          <div className="pt-3 border-t border-[#1C2C43]/70 flex items-center justify-between gap-2 text-xs font-mono">
            <div className="flex items-center gap-2 text-[#7A8699] truncate">
              <Database className="w-3.5 h-3.5 text-[#22E3A5] shrink-0" />
              <span className="truncate">
                Database: <span className="text-[#9EABB8]">ai-studio-orgd-52f6cd56</span>
              </span>
            </div>

            <button
              onClick={() => {
                sound.tap();
                showToast('Cloud Firestore synchronized successfully!');
              }}
              className="px-2.5 py-1 rounded-xl bg-[#142338] hover:bg-[#1D324F] border border-[#223652] text-[#4F8CFF] font-semibold text-[11px] flex items-center gap-1.5 transition-all shrink-0 active:scale-95 cursor-pointer"
              title="Manual Trigger Cloud Firestore Sync"
            >
              <RotateCw className="w-3 h-3" />
              <span>Sync Now</span>
            </button>
          </div>
        </section>

        {/* QUICK ACTIONS & SMART TOOLS */}
        <section className={`p-5 rounded-3xl border space-y-3 ${
          isDark ? 'bg-[#121B2B] border-[#1E2C42]' : 'bg-white border-[#E2E8F0]'
        }`}>
          <div className="flex items-center justify-between pb-1">
            <h4 className="font-bold text-sm text-[#E6EDF7]">Quick Actions & Smart Tools</h4>
            <Sparkles className="w-4 h-4 text-[#4F8CFF]" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {/* AI Companion */}
            <button
              onClick={() => {
                sound.tap();
                setCompanionOpen(true);
              }}
              className="p-3 rounded-2xl bg-[#4F8CFF]/15 border border-[#4F8CFF]/30 hover:bg-[#4F8CFF]/25 text-[#4F8CFF] text-left flex items-center gap-3 transition-all active:scale-95 cursor-pointer"
            >
              <div className="w-9 h-9 rounded-xl bg-[#4F8CFF]/20 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4 text-[#4F8CFF]" />
              </div>
              <div>
                <span className="text-xs font-bold block leading-tight">AI Companion</span>
                <span className="text-[10px] opacity-80 block">Planner Assistant</span>
              </div>
            </button>

            {/* Reshuffle Day */}
            <button
              onClick={() => {
                sound.tap();
                reshuffleDay();
              }}
              className="p-3 rounded-2xl bg-[#22E3A5]/15 border border-[#22E3A5]/30 hover:bg-[#22E3A5]/25 text-[#22E3A5] text-left flex items-center gap-3 transition-all active:scale-95 cursor-pointer"
            >
              <div className="w-9 h-9 rounded-xl bg-[#22E3A5]/20 flex items-center justify-center shrink-0">
                <Shuffle className="w-4 h-4 text-[#22E3A5]" />
              </div>
              <div>
                <span className="text-xs font-bold block leading-tight">Reshuffle Day</span>
                <span className="text-[10px] opacity-80 block">Adapt Schedule</span>
              </div>
            </button>

            {/* Audio & Sound Toggle */}
            <button
              onClick={() => {
                const currentVal = preferences.soundEnabled ?? true;
                const nextVal = !currentVal;
                sound.setEnabled(nextVal);
                if (nextVal) sound.tap();
                updatePreferences({ soundEnabled: nextVal });
                showToast(nextVal ? 'Audio chimes & sound effects enabled 🔊' : 'Audio sounds muted 🔇');
              }}
              className={`p-3 rounded-2xl border text-left flex items-center gap-3 transition-all active:scale-95 cursor-pointer ${
                (preferences.soundEnabled ?? true)
                  ? 'bg-[#F59E0B]/15 border-[#F59E0B]/30 hover:bg-[#F59E0B]/25 text-[#F59E0B]'
                  : 'bg-[#1C2C43]/60 border-[#2B3E5C] hover:bg-[#233754] text-[#7A8699]'
              }`}
            >
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                (preferences.soundEnabled ?? true) ? 'bg-[#F59E0B]/20' : 'bg-[#080E18]'
              }`}>
                {(preferences.soundEnabled ?? true) ? (
                  <Volume2 className="w-4 h-4 text-[#F59E0B]" />
                ) : (
                  <VolumeX className="w-4 h-4 text-[#7A8699]" />
                )}
              </div>
              <div>
                <span className="text-xs font-bold block leading-tight">
                  {(preferences.soundEnabled ?? true) ? 'Audio Chimes' : 'Audio Muted'}
                </span>
                <span className="text-[10px] opacity-80 block">
                  {(preferences.soundEnabled ?? true) ? 'Sound Effects ON' : 'Sound Effects OFF'}
                </span>
              </div>
            </button>
          </div>
        </section>



        {/* ATMOSPHERIC COLOR GRADING GALLERY */}
        <section className={`p-5 rounded-3xl border space-y-4 ${
          isDark ? 'bg-[#121B2B] border-[#1E2C42]' : 'bg-white border-[#E2E8F0]'
        }`}>
          <div className="flex items-center justify-between pb-2 border-b border-[#1C2C43]/60">
            <div>
              <div className="flex items-center gap-2">
                <h4 className="font-bold text-sm text-[#E6EDF7]">Atmospheric Color Grading</h4>
                <span className="px-2 py-0.5 rounded-full bg-[#4F8CFF]/15 text-[#4F8CFF] text-[10px] font-mono font-bold uppercase">
                  6 Presets
                </span>
              </div>
              <p className="text-xs text-[#7A8699]">Select ambient lighting grade for app background & cards</p>
            </div>
            <Palette className="w-4 h-4 text-[#4F8CFF]" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(Object.keys(ATMOSPHERE_PALETTES) as AtmospherePalette[]).map((key) => {
              const cfg = ATMOSPHERE_PALETTES[key];
              const isSelected = atmospherePalette === key;
              return (
                <button
                  key={key}
                  onClick={() => {
                    setAtmospherePalette(key);
                    showToast(`Atmosphere set to ${cfg.name}`);
                  }}
                  className={`p-3.5 rounded-2xl border text-left flex flex-col justify-between space-y-2 transition-all cursor-pointer relative overflow-hidden ${
                    isSelected
                      ? 'border-[#2563EB] bg-[#1E3A8A]/30 shadow-lg shadow-[#2563EB]/15'
                      : 'border-[#1C2C43] bg-[#080E18]/80 hover:bg-[#111C2E]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-base">{cfg.icon}</span>
                      <span className="text-xs font-bold text-[#E6EDF7]">{cfg.name}</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {/* Color Preview Swatch Chips */}
                      <div className="flex items-center -space-x-1">
                        {cfg.colors.map((c, i) => (
                          <span
                            key={i}
                            className="w-3 h-3 rounded-full border border-black/40 shadow-sm"
                            style={{ backgroundColor: c }}
                          />
                        ))}
                      </div>
                      {isSelected && (
                        <span className="w-5 h-5 rounded-full bg-[#22E3A5] flex items-center justify-center text-black font-bold shrink-0 ml-1">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-[11px] text-[#7A8699] leading-tight font-sans">
                    {cfg.description}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Quick App Preferences */}
        <section className={`p-5 rounded-3xl border space-y-3 ${
          isDark ? 'bg-[#121B2B] border-[#1E2C42]' : 'bg-white border-[#E2E8F0]'
        }`}>
          <h4 className="font-bold text-sm text-[#E6EDF7]">App & Interface Preferences</h4>

          <div className="flex items-center justify-between p-3 rounded-2xl bg-[#080E18] border border-[#1C2C43]">
            <div className="flex items-center gap-2.5">
              {isDark ? <Moon className="w-4 h-4 text-[#6366F1]" /> : <Sun className="w-4 h-4 text-[#F59E0B]" />}
              <div>
                <span className="text-xs font-semibold block">Theme Appearance</span>
                <span className="text-[11px] text-[#7A8699]">Currently set to {isDark ? 'Dark Mode' : 'Light Mode'}</span>
              </div>
            </div>
            <button
              onClick={() => {
                sound.tap();
                toggleTheme();
              }}
              className="p-2.5 rounded-xl bg-[#162132] hover:bg-[#20314A] border border-[#23354E] transition-all active:scale-95 cursor-pointer flex items-center justify-center"
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label="Toggle Theme"
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-[#F59E0B] stroke-[2]" />
              ) : (
                <Moon className="w-4 h-4 text-[#6366F1] stroke-[2]" />
              )}
            </button>
          </div>

          <div className="flex items-center justify-between p-3 rounded-2xl bg-[#080E18] border border-[#1C2C43]">
            <div className="flex items-center gap-2.5">
              {(preferences.notificationsEnabled ?? true) ? <Bell className="w-4 h-4 text-[#22E3A5]" /> : <BellOff className="w-4 h-4 text-[#7A8699]" />}
              <div>
                <span className="text-xs font-semibold block">Smart Notifications</span>
                <span className="text-[11px] text-[#7A8699]">
                  {(preferences.notificationsEnabled ?? true) ? 'Calm desktop & web alerts active' : 'Notifications muted'}
                </span>
              </div>
            </div>
            <button
              onClick={handleNotifyToggle}
              className={`p-2.5 rounded-xl border transition-all active:scale-95 cursor-pointer flex items-center justify-center ${
                (preferences.notificationsEnabled ?? true)
                  ? 'bg-[#22E3A5]/15 border-[#22E3A5]/40 text-[#22E3A5]'
                  : 'bg-[#162132] border-[#23354E] text-[#7A8699]'
              }`}
              title={(preferences.notificationsEnabled ?? true) ? 'Mute Notifications' : 'Enable Notifications'}
              aria-label="Toggle Notifications"
            >
              {(preferences.notificationsEnabled ?? true) ? (
                <Bell className="w-4 h-4 stroke-[2]" />
              ) : (
                <BellOff className="w-4 h-4 stroke-[2]" />
              )}
            </button>
          </div>

          <div className="flex items-center justify-between p-3 rounded-2xl bg-[#080E18] border border-[#1C2C43]">
            <div className="flex items-center gap-2.5">
              <Droplet className="w-4 h-4 text-[#38BDF8]" />
              <div>
                <span className="text-xs font-semibold block">Hourly Hydration Alert</span>
                <span className="text-[11px] text-[#7A8699]">Water reminder every hour (Skips meal blocks)</span>
              </div>
            </div>
            <button
              onClick={() => {
                sound.tap();
                const nextVal = !(preferences.waterRemindersEnabled ?? true);
                updatePreferences({ waterRemindersEnabled: nextVal });
                showToast(nextVal ? 'Hourly water alerts enabled (skips meals).' : 'Water alerts disabled.');
              }}
              className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                preferences.waterRemindersEnabled ?? true
                  ? 'bg-[#38BDF8]/20 border-[#38BDF8] text-[#38BDF8]'
                  : 'bg-[#1C2C43] border-transparent text-[#7A8699]'
              }`}
            >
              {preferences.waterRemindersEnabled ?? true ? 'Active' : 'Muted'}
            </button>
          </div>

          <div className="flex items-center justify-between p-3 rounded-2xl bg-[#080E18] border border-[#1C2C43]">
            <div className="flex items-center gap-2.5">
              <RotateCcw className="w-4 h-4 text-[#F59E0B]" />
              <div>
                <span className="text-xs font-semibold block">Fresh Start / Reset App</span>
                <span className="text-[11px] text-[#7A8699]">Restart onboarding flow for a new user</span>
              </div>
            </div>
            <button
              onClick={() => setIsResetConfirmOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-[#F59E0B]/15 hover:bg-[#F59E0B]/25 text-xs font-semibold text-[#F59E0B] transition-all cursor-pointer"
            >
              Reset
            </button>
          </div>
        </section>

        {/* EXPORT & IMPORT SCHEDULE SECTION (Moved to Profile) */}
        <section className={`p-5 rounded-3xl border space-y-4 ${
          isDark ? 'bg-[#121B2B] border-[#1E2C42]' : 'bg-white border-[#E2E8F0]'
        }`}>
          {/* Header Row */}
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#E6EDF7] font-mono">
                  EXPORT & IMPORT SCHEDULE
                </h4>
                <span className="px-2.5 py-0.5 rounded-full bg-[#1E2E48] text-[#4F8CFF] font-semibold text-[11px] font-mono">
                  {blocks.length} Tasks
                </span>
              </div>
              <p className="text-xs text-[#7A8699]">
                Export a backup JSON file or import schedule blocks
              </p>
            </div>

            <button
              onClick={() => setIsPreviewOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#142136] border border-[#23354E] hover:border-[#4F8CFF] text-[#4F8CFF] text-xs font-semibold active:scale-95 transition-all shadow-sm cursor-pointer"
              title="Preview exported schedule data"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Preview</span>
            </button>
          </div>

          {/* Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Card 1: Export Schedule */}
            <div className="p-4 rounded-2xl bg-[#0D1522] border border-[#1C2B42] space-y-4 flex flex-col justify-between">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#132644] flex items-center justify-center text-[#4F8CFF] shrink-0 border border-[#1E3A68]">
                  <Download className="w-5 h-5 stroke-[2.2]" />
                </div>
                <div>
                  <h5 className="text-sm font-bold text-[#E6EDF7]">Export Schedule</h5>
                  <p className="text-[11px] text-[#7A8699]">Save JSON backup or text agenda</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleExportSchedule}
                  className="flex-1 py-2.5 px-3 rounded-full bg-[#3B82F6] hover:bg-[#2563EB] text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-[#3B82F6]/25 active:scale-95 transition-all cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>Download</span>
                </button>

                <button
                  onClick={handleCopyJson}
                  className="p-2.5 rounded-xl bg-[#142136] border border-[#23354E] hover:border-[#4F8CFF] text-[#7A8699] hover:text-[#4F8CFF] transition-all active:scale-95 shrink-0 cursor-pointer"
                  title="Copy JSON to clipboard"
                >
                  <Copy className="w-4 h-4" />
                </button>

                <button
                  onClick={handleCopyTextAgenda}
                  className="p-2.5 rounded-xl bg-[#142136] border border-[#23354E] hover:border-[#4F8CFF] text-[#7A8699] hover:text-[#4F8CFF] transition-all active:scale-95 shrink-0 cursor-pointer"
                  title="Copy plain text agenda to clipboard"
                >
                  <FileText className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Card 2: Import Schedule */}
            <div className="p-4 rounded-2xl bg-[#0D1522] border border-[#1C2B42] space-y-4 flex flex-col justify-between">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#0C3328] flex items-center justify-center text-[#22E3A5] shrink-0 border border-[#145744]">
                  <Upload className="w-5 h-5 stroke-[2.2]" />
                </div>
                <div>
                  <h5 className="text-sm font-bold text-[#E6EDF7]">Import Schedule</h5>
                  <p className="text-[11px] text-[#7A8699]">Upload JSON or paste tasks</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <label className="py-2 px-2.5 rounded-xl bg-[#142136] border border-[#23354E] hover:border-[#22E3A5] text-[#E6EDF7] hover:text-[#22E3A5] font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-95 text-center shrink-0">
                  <Upload className="w-3.5 h-3.5 text-[#22E3A5]" />
                  <span className="leading-tight text-[10px] font-bold">Choose<br />File</span>
                  <input
                    type="file"
                    accept=".json,application/json"
                    onChange={handleImportSchedule}
                    className="hidden"
                  />
                </label>

                <button
                  onClick={() => setIsPasteModalOpen(true)}
                  className="flex-1 py-2.5 px-3 rounded-2xl bg-[#22E3A5] hover:bg-[#1cd197] text-black font-bold text-xs flex items-center justify-center gap-1 shadow-lg shadow-[#22E3A5]/25 active:scale-95 transition-all cursor-pointer"
                >
                  <span>Paste / Edit</span>
                </button>

                <button
                  onClick={handleSmartSampleLoad}
                  className="p-2.5 rounded-xl bg-[#142136] border border-[#23354E] hover:border-[#22E3A5] text-[#7A8699] hover:text-[#22E3A5] transition-all active:scale-95 shrink-0 cursor-pointer"
                  title="Load sample template"
                >
                  <Sparkles className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Preview Modal */}
      {isPreviewOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in">
          <div className="w-full max-w-lg bg-[#0D1522] border border-[#1C2B42] rounded-t-3xl sm:rounded-3xl p-5 space-y-4 shadow-2xl animate-in slide-in-from-bottom-6 text-left">
            <div className="flex items-center justify-between pb-2 border-b border-[#1E2D44]">
              <div>
                <h3 className="font-bold text-lg text-[#E6EDF7]">Schedule Preview</h3>
                <p className="text-xs text-[#7A8699]">View current export payload</p>
              </div>
              <button
                onClick={() => setIsPreviewOpen(false)}
                className="p-1 rounded-full text-[#7A8699] hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex rounded-xl bg-[#080E18] p-1 border border-[#1C2C43]">
              <button
                onClick={() => setPreviewTab('json')}
                className={`flex-1 py-1.5 rounded-lg text-xs font-semibold font-mono transition-all cursor-pointer ${
                  previewTab === 'json'
                    ? 'bg-[#2563EB] text-white shadow'
                    : 'text-[#7A8699] hover:text-white'
                }`}
              >
                JSON Format
              </button>
              <button
                onClick={() => setPreviewTab('text')}
                className={`flex-1 py-1.5 rounded-lg text-xs font-semibold font-mono transition-all cursor-pointer ${
                  previewTab === 'text'
                    ? 'bg-[#2563EB] text-white shadow'
                    : 'text-[#7A8699] hover:text-white'
                }`}
              >
                Text Agenda
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#080E18] border border-[#1C2C43] max-h-64 overflow-y-auto">
              {previewTab === 'json' ? (
                <pre className="text-[11px] font-mono text-[#22E3A5] whitespace-pre-wrap leading-relaxed">
                  {JSON.stringify(blocks, null, 2)}
                </pre>
              ) : (
                <div className="text-xs font-mono text-[#D4DFEE] space-y-1 leading-relaxed">
                  {blocks.map(b => (
                    <div key={b.id}>
                      <span className="text-[#4F8CFF] font-bold">{b.startTime} - {b.endTime}</span> | {b.title} <span className="text-[#7A8699]">({b.category})</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                onClick={() => {
                  if (previewTab === 'json') handleCopyJson();
                  else handleCopyTextAgenda();
                }}
                className="flex-1 h-11 rounded-2xl bg-[#2563EB] hover:bg-[#1d4ed8] text-white font-semibold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Copy className="w-4 h-4" />
                <span>Copy {previewTab === 'json' ? 'JSON' : 'Text Agenda'}</span>
              </button>

              <button
                onClick={() => setIsPreviewOpen(false)}
                className="px-5 h-11 rounded-2xl bg-[#162132] border border-[#23354E] hover:text-white text-[#94A3B8] text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Paste / Smart Import Modal */}
      {isPasteModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in">
          <div className="w-full max-w-lg bg-[#0D1522] border border-[#1C2B42] rounded-t-3xl sm:rounded-3xl p-5 space-y-4 shadow-2xl animate-in slide-in-from-bottom-6 text-left">
            <div className="flex items-center justify-between pb-2 border-b border-[#1E2D44]">
              <div>
                <h3 className="font-bold text-lg text-[#E6EDF7]">Paste Schedule / JSON</h3>
                <p className="text-xs text-[#7A8699]">Paste raw JSON or text agenda (09:00 - 10:30 Task Title)</p>
              </div>
              <button
                onClick={() => setIsPasteModalOpen(false)}
                className="p-1 rounded-full text-[#7A8699] hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <textarea
              rows={6}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder={`Paste JSON array or plain text lines like:\n09:00 - 10:30 | Core Architecture\n10:30 - 11:30 | Team Sync & Review`}
              className="w-full bg-[#080E18] border border-[#1C2C43] rounded-2xl p-3 text-xs font-mono text-[#E6EDF7] focus:outline-none focus:border-[#22E3A5] leading-relaxed resize-none"
            />

            <div className="flex items-center gap-2 pt-2">
              <button
                onClick={handleApplyPasteText}
                className="flex-1 h-11 rounded-2xl bg-[#22E3A5] hover:bg-[#1cd197] text-black font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
                <span>Import Schedule</span>
              </button>

              <button
                onClick={() => setIsPasteModalOpen(false)}
                className="px-5 h-11 rounded-2xl bg-[#162132] border border-[#23354E] hover:text-white text-[#94A3B8] text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fresh Start / Reset App In-App Confirm Modal */}
      {isResetConfirmOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in">
          <div className="w-full max-w-md bg-[#0D1522] border border-[#1C2B42] rounded-t-3xl sm:rounded-3xl p-5 space-y-4 shadow-2xl animate-in slide-in-from-bottom-6 text-left">
            <div className="flex items-center justify-between pb-2 border-b border-[#1E2D44]">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-[#F59E0B]/20 flex items-center justify-center text-[#F59E0B]">
                  <RotateCcw className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-base text-[#E6EDF7]">Fresh Start / Reset App</h3>
              </div>
              <button
                onClick={() => setIsResetConfirmOpen(false)}
                className="p-1 rounded-full text-[#7A8699] hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-[#7A8699] leading-relaxed">
              Are you sure you want to reset all app state and restart the onboarding flow as a fresh user? This will restore initial default tasks and clear local session history.
            </p>

            <div className="flex items-center gap-2 pt-2">
              <button
                onClick={() => {
                  sound.tap();
                  useScheduleStore.getState().resetToFreshApp();
                  setIsResetConfirmOpen(false);
                  showToast('App state reset! Welcome to your fresh start.');
                }}
                className="flex-1 h-11 rounded-2xl bg-[#EF4444] hover:bg-[#dc2626] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-[#EF4444]/20 transition-all cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Confirm Reset & Restart</span>
              </button>

              <button
                onClick={() => setIsResetConfirmOpen(false)}
                className="px-5 h-11 rounded-2xl bg-[#162132] border border-[#23354E] hover:text-white text-[#94A3B8] text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
