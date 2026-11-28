-- =====================================================================
-- TCA DATABASE SECURITY & SCHEMA PATCH MIGRATION
-- =====================================================================
-- Run this script in your Supabase SQL Editor (https://supabase.com)
-- to provision missing tables, extend schemas, and secure database access!

-- 1. Create the Promos Table
CREATE TABLE IF NOT EXISTS public.promos (
    id TEXT PRIMARY KEY,
    code TEXT UNIQUE NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('percentage', 'flat', 'free_shipping')),
    value NUMERIC NOT NULL,
    min_order NUMERIC DEFAULT 0,
    max_uses INTEGER DEFAULT 100,
    used_count INTEGER DEFAULT 0,
    expires_at TIMESTAMPTZ NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Create the Activity Log Table
CREATE TABLE IF NOT EXISTS public.activity_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    action TEXT NOT NULL,
    detail TEXT NOT NULL,
    category TEXT NOT NULL,
    timestamp TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Create the Media Assets Table
CREATE TABLE IF NOT EXISTS public.media_assets (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    url TEXT NOT NULL,
    size INTEGER NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('image', 'video')),
    used_in JSONB DEFAULT '[]'::jsonb,
    uploaded_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3.5. Create the Notifications Table (Failsafe)
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT DEFAULT 'general', -- 'general', 'promo', 'drop', 'wholesale'
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE, -- Null represents a global broadcast to all clients!
    created_at TIMESTAMPTZ DEFAULT NOW(),
    read BOOLEAN DEFAULT false
);

-- 4. Extend profiles table with shipping address
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS shipping_address TEXT;

-- 5. Enable Row-Level Security (RLS) on new tables
ALTER TABLE public.promos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- 6. Define Admin Verification Helper Function
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.profiles 
        WHERE id = auth.uid() AND tier = 'admin'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 7. Secure Row-Level Security Policies for all tables

-- A. PRODUCTS RLS Hardening
DROP POLICY IF EXISTS "Allow authenticated admin write access to products" ON public.products;
DROP POLICY IF EXISTS "Allow admin write access to products" ON public.products;
CREATE POLICY "Allow admin write access to products" 
ON public.products FOR ALL 
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- B. STORE SETTINGS RLS Hardening
DROP POLICY IF EXISTS "Allow authenticated admin write access to settings" ON public.store_settings;
DROP POLICY IF EXISTS "Allow admin write access to settings" ON public.store_settings;
CREATE POLICY "Allow admin write access to settings" 
ON public.store_settings FOR ALL 
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- C. PROFILES RLS Hardening
-- Restrict admin policy so it is not a wide-open check
DROP POLICY IF EXISTS "Allow admin all access to profiles" ON public.profiles;
CREATE POLICY "Allow admin all access to profiles" 
ON public.profiles FOR ALL 
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- D. NOTIFICATIONS RLS Hardening
DROP POLICY IF EXISTS "Allow admin all access to notifications" ON public.notifications;
CREATE POLICY "Allow admin all access to notifications" 
ON public.notifications FOR ALL 
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- E. PROMOS RLS Definition
DROP POLICY IF EXISTS "Allow public select access to promos" ON public.promos;
CREATE POLICY "Allow public select access to promos" 
ON public.promos FOR SELECT 
USING (true);

DROP POLICY IF EXISTS "Allow admin all access to promos" ON public.promos;
CREATE POLICY "Allow admin all access to promos" 
ON public.promos FOR ALL 
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- F. ACTIVITY LOG RLS Definition
DROP POLICY IF EXISTS "Allow authenticated insert to activity_log" ON public.activity_log;
CREATE POLICY "Allow authenticated insert to activity_log" 
ON public.activity_log FOR INSERT 
TO authenticated 
WITH CHECK (true);

DROP POLICY IF EXISTS "Allow admin select access to activity_log" ON public.activity_log;
CREATE POLICY "Allow admin select access to activity_log" 
ON public.activity_log FOR SELECT 
TO authenticated 
USING (public.is_admin());

DROP POLICY IF EXISTS "Allow admin all access to activity_log" ON public.activity_log;
CREATE POLICY "Allow admin all access to activity_log" 
ON public.activity_log FOR ALL 
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- G. MEDIA ASSETS RLS Definition
DROP POLICY IF EXISTS "Allow public select access to media_assets" ON public.media_assets;
CREATE POLICY "Allow public select access to media_assets" 
ON public.media_assets FOR SELECT 
USING (true);

DROP POLICY IF EXISTS "Allow admin all access to media_assets" ON public.media_assets;
CREATE POLICY "Allow admin all access to media_assets" 
ON public.media_assets FOR ALL 
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- 8. Secure RPC for Incrementing Promo Code Uses
CREATE OR REPLACE FUNCTION public.increment_promo_uses(promo_code TEXT)
RETURNS BOOLEAN AS $$
BEGIN
    UPDATE public.promos 
    SET used_count = used_count + 1 
    WHERE code = promo_code AND is_active = true AND expires_at > NOW();
    RETURN FOUND;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execution permissions to public client users
GRANT EXECUTE ON FUNCTION public.increment_promo_uses(TEXT) TO anon, authenticated;
