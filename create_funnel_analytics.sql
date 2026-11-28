-- =====================================================================
-- Migration: Create funnel_analytics table
-- =====================================================================
-- Run this in your Supabase SQL Editor (https://supabase.com) to provision the analytics tracker!

CREATE TABLE IF NOT EXISTS public.funnel_analytics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id TEXT NOT NULL,
    step_name TEXT CHECK (step_name IN ('view_catalog', 'view_item', 'add_to_cart', 'init_checkout', 'purchase_complete')),
    timestamp TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.funnel_analytics ENABLE ROW LEVEL SECURITY;

-- Allow anonymous inserts (anyone visiting the store contributes to analytics)
CREATE POLICY "Allow anonymous inserts" ON public.funnel_analytics
    FOR INSERT WITH CHECK (true);

-- Allow authenticated admins to view analytics
CREATE POLICY "Allow admins to read analytics" ON public.funnel_analytics
    FOR SELECT TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE profiles.id = auth.uid() AND profiles.tier = 'admin'
        )
    );
