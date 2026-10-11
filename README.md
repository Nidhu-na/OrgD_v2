# OrgD — Organize Your Day

> An AI-powered adaptive day planner.  
> **"Plan less. Do more. Stay on track."**

---

## Overview

OrgD is a calm, mobile-first day companion built for students, remote workers, and self-improvers. Unlike rigid calendar apps, OrgD dynamically recalculates and reshuffles your schedule when tasks run over, preserving circadian balance and evening wind-down with zero guilt.

### Key Features
1. **3-Step Onboarding**: Wake/sleep time, work hours, and top 3 priorities auto-generate your circadian schedule instantly.
2. **"Now / Next" Home Card**: Instant clarity on current and upcoming blocks with a day momentum ring.
3. **Live Adaptive Rescheduling**:
   - If a task runs over, all downstream blocks cascade automatically.
   - 1-tap **"Reshuffle my day"** recalculates time buffers with a gentle feedback toast: *"You're 20 mins behind — I fixed it."*
4. **Focus Mode**: Full-screen distraction-free timer with Web Audio cues, notification muting, and actual focus logging.
5. **Interactive Schedule Editor**: Reorder blocks, tune durations (15m–120m), adjust categories, and add custom tasks.
6. **Evening Review (30s)**: 3-tap closure (energy, mood, completion score) that prepares tomorrow's schedule.
7. **Insights & Rhythm**: Minimalist weekly planned vs. actual focus visualization and peak productivity hours detection.

---

## Design System

- **Background**: `#0B1220` (Dark) / `#F7F9FC` (Light)
- **Primary**: `#4F8CFF` (Calm Blue)
- **Accent**: `#22E3A5` (Focus Green)
- **Text**: `#E6EDF7` / `#1A2233`
- **Muted**: `#7A8699`
- **Typography**: Inter / Plus Jakarta Sans / JetBrains Mono

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, TailwindCSS v4, Lucide Icons
- **State Management**: Zustand with persistent storage
- **Backend Schema**: Supabase PostgreSQL (`/supabase/schema.sql`) with Row Level Security (RLS)
- **Audio Feedback**: Web Audio API synthesizer for zero-latency ambient focus bells and chimes

---

## Local Development

```bash
# 1. Install dependencies
npm install

# 2. Start local dev server (port 3000)
npm run dev
```

Visit `http://localhost:3000` in your mobile device or browser.

---

## Deployment (Vercel / Cloud)

```bash
# Production build
npm run build

# Preview build locally
npm run preview
```

To deploy to Vercel:
1. Connect your GitHub repository to Vercel.
2. Set Build Command: `npm run build`
3. Set Output Directory: `dist`
4. Deploy!
