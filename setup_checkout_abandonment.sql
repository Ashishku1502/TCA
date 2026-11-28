-- =====================================================================
-- Migration: Setup Checkout Abandonment Telemetry & Recovery Engine
-- =====================================================================
-- Run this in your Supabase SQL Editor to provision abandonment trackers!

CREATE TABLE IF NOT EXISTS public.abandoned_checkouts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id TEXT NOT NULL UNIQUE,
    email TEXT,
    cart_total NUMERIC NOT NULL DEFAULT 0,
    items JSONB DEFAULT '[]'::jsonb,
    status TEXT CHECK (status IN ('pending', 'completed', 'recovered')) DEFAULT 'pending',
    recovery_email_sent BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.abandoned_checkouts ENABLE ROW LEVEL SECURITY;

-- Allow anonymous inserts and updates from the storefront checkout client
CREATE POLICY "Allow client insert/update on abandoned_checkouts" 
ON public.abandoned_checkouts FOR ALL USING (true) WITH CHECK (true);

-- Allow authenticated admin full access to review abandonment logs
CREATE POLICY "Allow admin all access to abandoned_checkouts" 
ON public.abandoned_checkouts FOR ALL 
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.profiles
        WHERE profiles.id = auth.uid() AND profiles.tier = 'admin'
    )
);

-- Automation function: Clean up completed checkouts or process abandonment
CREATE OR REPLACE FUNCTION public.check_abandoned_sessions()
RETURNS void AS $$
BEGIN
    -- If a session corresponds to a placed order, mark the abandonment record as completed
    UPDATE public.abandoned_checkouts ac
    SET status = 'completed', updated_at = NOW()
    FROM public.orders o
    WHERE o.customer_email = ac.email 
      AND o.created_at >= ac.created_at - INTERVAL '2 hours'
      AND ac.status = 'pending';

    -- Mark sessions as abandoned and ready for recovery if older than 45 minutes and still pending
    -- (This allows pg_cron or edge handlers to trigger notifications)
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
