-- =====================================================================
-- Migration: Create ab_experiments table
-- =====================================================================
-- Run this in your Supabase SQL Editor (https://supabase.com) to provision the A/B testing backend!

CREATE TABLE IF NOT EXISTS public.ab_experiments (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    status TEXT NOT NULL CHECK (status IN ('running', 'paused', 'completed')) DEFAULT 'running',
    variant_a_label TEXT NOT NULL,
    variant_a_views INTEGER DEFAULT 0,
    variant_a_conversions INTEGER DEFAULT 0,
    variant_b_label TEXT NOT NULL,
    variant_b_views INTEGER DEFAULT 0,
    variant_b_conversions INTEGER DEFAULT 0,
    started_at TIMESTAMPTZ DEFAULT NOW(),
    winner TEXT CHECK (winner IN ('A', 'B')),
    traffic_split INTEGER DEFAULT 50,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.ab_experiments ENABLE ROW LEVEL SECURITY;

-- Allow public read access (so clients can read active traffic split rules if needed)
CREATE POLICY "Allow public SELECT access to ab_experiments" 
ON public.ab_experiments FOR SELECT USING (true);

-- Allow authenticated admin write access to experiments
CREATE POLICY "Allow admin all access to ab_experiments" 
ON public.ab_experiments FOR ALL 
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.profiles
        WHERE profiles.id = auth.uid() AND profiles.tier = 'admin'
    )
);
