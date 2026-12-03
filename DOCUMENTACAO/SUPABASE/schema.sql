-- =========================================
-- 1. TABELA: profiles
-- =========================================

CREATE TABLE public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    display_name TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);


-- =========================================
-- 2. TABELA: scores
-- =========================================

CREATE TABLE public.scores (
    user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
    best_score INT4 NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ
);


-- =========================================
-- 3. TABELA: game_progress
-- =========================================

CREATE TABLE public.game_progress (
    user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    hearts INT4 NOT NULL DEFAULT 5,
    coins INT4 NOT NULL DEFAULT 0,
    inventory JSONB NOT NULL DEFAULT '{}'::JSONB,
    plots JSONB NOT NULL DEFAULT '[]'::JSONB,
    updated_at TIMESTAMPTZ,
    dream_garden_unlocked BOOLEAN NOT NULL DEFAULT FALSE,
    dream_plots JSONB NOT NULL DEFAULT '[]'::JSONB,
    dead_plants INT4
);