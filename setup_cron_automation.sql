-- =====================================================================
-- Migration: Setup pg_cron Job Scheduling for Cart Abandonment Recovery
-- =====================================================================
-- Run this in your Supabase SQL Editor (https://supabase.com) to automate cart checks!

-- 1. Enable the pg_cron extension (Supabase supports this in default extensions list)
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- 2. Grant cron schema privileges to postgres role
GRANT USAGE ON SCHEMA cron TO postgres;

-- 3. Safely unschedule existing check job if it was already created
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'check-abandoned-sessions-job') THEN
        PERFORM cron.unschedule(jobid) FROM cron.job WHERE jobname = 'check-abandoned-sessions-job';
    END IF;
END $$;

-- 4. Re-declare the check function to include status transitions
CREATE OR REPLACE FUNCTION public.check_abandoned_sessions()
RETURNS void AS $$
BEGIN
    -- A. Reconcile checkouts: If a session email matches a placed order, mark it as completed
    UPDATE public.abandoned_checkouts ac
    SET status = 'completed', updated_at = NOW()
    FROM public.orders o
    WHERE o.customer_email = ac.email 
      AND o.created_at >= ac.created_at - INTERVAL '2 hours'
      AND ac.status = 'pending';

    -- B. Flag abandoned carts: Mark sessions as 'recovered' (indicating they are ready for email recovery alerts) 
    -- if the checkout session was initialized more than 45 minutes ago and is still in 'pending' status.
    -- (This status transition is captured by edge webhooks or transactional emails)
    -- Note: We only transition if no email has been sent yet.
    UPDATE public.abandoned_checkouts
    SET status = 'recovered', updated_at = NOW()
    WHERE status = 'pending'
      AND created_at <= NOW() - INTERVAL '45 minutes';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 5. Schedule the pg_cron job to execute check_abandoned_sessions() every 15 minutes
SELECT cron.schedule(
    'check-abandoned-sessions-job',
    '*/15 * * * *', -- Cron expression: runs at minute 0, 15, 30, 45
    'SELECT public.check_abandoned_sessions();'
);

-- 6. Output active cron scheduler registry to verify successful creation
SELECT jobid, schedule, command, nodename, nodeport, database, username, active 
FROM cron.job 
WHERE jobname = 'check-abandoned-sessions-job';
