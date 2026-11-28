-- =====================================================================
-- TCA DATABASE SCHEMAS EXTENSION & REAL-TIME REPLICATION PROVISIONING
-- =====================================================================
-- Run this script in your Supabase SQL Editor (https://supabase.com)
-- to add the customer phone number support and enable real-time dashboard updates!

-- 1. Add customer_phone to public.orders table if it doesn't already exist
ALTER TABLE public.orders 
ADD COLUMN IF NOT EXISTS customer_phone TEXT;

-- 2. Enable Supabase Real-time updates for public.orders
-- This allows status changes, new orders, and tracking number edits to sync
-- instantly to both the Admin Page and Client Profile Page in real-time.
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' 
        AND schemaname = 'public' 
        AND tablename = 'orders'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
    END IF;
END $$;
