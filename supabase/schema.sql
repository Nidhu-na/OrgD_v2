-- ==============================================================================
-- OrgD — Supabase PostgreSQL Schema
-- Tables: user_profiles, schedules, schedule_blocks, focus_sessions, evening_reviews
-- ==============================================================================

-- 1. User Profiles & Circadian Preferences
CREATE TABLE IF NOT EXISTS public.user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  wake_time TIME NOT NULL DEFAULT '07:00:00',
  sleep_time TIME NOT NULL DEFAULT '23:00:00',
  work_start TIME NOT NULL DEFAULT '09:00:00',
  work_end TIME NOT NULL DEFAULT '17:00:00',
  top_priorities TEXT[] DEFAULT ARRAY[]::TEXT[],
  theme VARCHAR(10) DEFAULT 'dark',
  notifications_enabled BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 2. Daily Schedules
CREATE TABLE IF NOT EXISTS public.schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  schedule_date DATE NOT NULL DEFAULT CURRENT_DATE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE(user_id, schedule_date)
);

-- 3. Schedule Blocks
CREATE TYPE block_category_type AS ENUM (
  'deep_work',
  'break',
  'meal',
  'exercise',
  'personal',
  'sleep'
);

CREATE TABLE IF NOT EXISTS public.schedule_blocks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  schedule_id UUID NOT NULL REFERENCES public.schedules(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  category block_category_type NOT NULL DEFAULT 'deep_work',
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  duration_minutes INTEGER NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  actual_duration_minutes INTEGER,
  is_priority BOOLEAN DEFAULT FALSE,
  position_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 4. Focus Sessions
CREATE TABLE IF NOT EXISTS public.focus_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  block_id UUID REFERENCES public.schedule_blocks(id) ON DELETE SET NULL,
  block_title VARCHAR(255) NOT NULL,
  category block_category_type NOT NULL DEFAULT 'deep_work',
  started_at TIMESTAMPTZ NOT NULL,
  ended_at TIMESTAMPTZ,
  duration_minutes INTEGER NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 5. Evening Reviews
CREATE TABLE IF NOT EXISTS public.evening_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  review_date DATE NOT NULL DEFAULT CURRENT_DATE,
  energy_level SMALLINT CHECK (energy_level BETWEEN 1 AND 5),
  mood VARCHAR(50) NOT NULL, -- peaceful, productive, tired, stressed, energized
  completion_rate SMALLINT CHECK (completion_rate BETWEEN 0 AND 100),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE(user_id, review_date)
);

-- ==============================================================================
-- Row Level Security (RLS) Policies
-- ==============================================================================

ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schedule_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.focus_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evening_reviews ENABLE ROW LEVEL SECURITY;

-- user_profiles policy
CREATE POLICY "Users can manage own profile" ON public.user_profiles
  FOR ALL USING (auth.uid() = id);

-- schedules policy
CREATE POLICY "Users can manage own schedules" ON public.schedules
  FOR ALL USING (auth.uid() = user_id);

-- schedule_blocks policy
CREATE POLICY "Users can manage own blocks" ON public.schedule_blocks
  FOR ALL USING (auth.uid() = user_id);

-- focus_sessions policy
CREATE POLICY "Users can manage own focus sessions" ON public.focus_sessions
  FOR ALL USING (auth.uid() = user_id);

-- evening_reviews policy
CREATE POLICY "Users can manage own evening reviews" ON public.evening_reviews
  FOR ALL USING (auth.uid() = user_id);

-- ==============================================================================
-- Performance Indexes
-- ==============================================================================

CREATE INDEX IF NOT EXISTS idx_schedules_user_date ON public.schedules(user_id, schedule_date);
CREATE INDEX IF NOT EXISTS idx_schedule_blocks_schedule_pos ON public.schedule_blocks(schedule_id, position_index);
CREATE INDEX IF NOT EXISTS idx_focus_sessions_user_started ON public.focus_sessions(user_id, started_at);
CREATE INDEX IF NOT EXISTS idx_evening_reviews_user_date ON public.evening_reviews(user_id, review_date);
