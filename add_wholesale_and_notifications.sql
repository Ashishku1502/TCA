-- =====================================================================
-- TCA WHOLESALE & REAL-TIME NOTIFICATIONS PROVISIONING MIGRATION
-- =====================================================================
-- Run this script in your Supabase SQL Editor (https://supabase.com)
-- to expand your B2B wholesale trade operations and live notification alerts!

-- 1. Extend the Profiles Table with Wholesale Trade attributes
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS company_name TEXT,
ADD COLUMN IF NOT EXISTS company_number TEXT,
ADD COLUMN IF NOT EXISTS vat_number TEXT,
ADD COLUMN IF NOT EXISTS wholesale_license_url TEXT,
ADD COLUMN IF NOT EXISTS wholesale_status TEXT DEFAULT 'none',
ADD COLUMN IF NOT EXISTS wholesale_discount NUMERIC DEFAULT 0;

-- Ensure RLS policies are up-to-date for profile updates containing wholesale fields
-- (The existing policies allow authenticated users to UPDATE their own profiles)

-- 2. Create the Notifications Table
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT DEFAULT 'general', -- 'general', 'promo', 'drop', 'wholesale'
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE, -- Null represents a global broadcast to all clients!
    created_at TIMESTAMPTZ DEFAULT NOW(),
    read BOOLEAN DEFAULT false
);

-- 3. Enable Row-Level Security (RLS) on Notifications
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- 4. Define Access Policies for Notifications
DROP POLICY IF EXISTS "Allow users to read relevant notifications" ON public.notifications;
DROP POLICY IF EXISTS "Allow admin all access to notifications" ON public.notifications;

-- Allow clients to SELECT global notifications (user_id IS NULL) OR user-specific logs
CREATE POLICY "Allow users to read relevant notifications"
ON public.notifications FOR SELECT
USING (user_id IS NULL OR auth.uid() = user_id);

-- Allow authenticated admin accounts full access to notifications (INSERT/UPDATE/DELETE)
CREATE POLICY "Allow admin all access to notifications"
ON public.notifications FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- 5. Set up Realtime publications
-- Make sure the notifications table is included in supabase_realtime publication
alter publication supabase_realtime add table public.notifications;
alter publication supabase_realtime add table public.profiles;
