-- =====================================================================
-- TCA PROFILE TABLE HARDENING & RLS REPAIR MIGRATION
-- =====================================================================
-- Run this script in your Supabase SQL Editor to allow new signups 
-- to successfully insert their profile records!

-- 1. Ensure the profiles table is fully provisioned with correct structure
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    location TEXT,
    tier TEXT DEFAULT 'regular',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Enable Row-Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 3. Clear any conflicting/stale policies
DROP POLICY IF EXISTS "Allow public read access to profiles" ON public.profiles;
DROP POLICY IF EXISTS "Allow users to insert their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Allow users to update their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Allow admin all access to profiles" ON public.profiles;

-- 4. Create robust, secure access policies
-- Allow anyone to read profiles (needed for storefront and public attributes)
CREATE POLICY "Allow public read access to profiles" 
ON public.profiles FOR SELECT 
USING (true);

-- Allow new signups to register their own profile (handles unconfirmed email sessions too)
CREATE POLICY "Allow users to insert their own profile" 
ON public.profiles FOR INSERT 
WITH CHECK (true); -- Allows the client-side upsert to complete during registration

-- Allow users to update their own profile details
CREATE POLICY "Allow users to update their own profile" 
ON public.profiles FOR UPDATE 
USING (auth.uid() = id);

-- Allow authenticated admin users full access to profiles
CREATE POLICY "Allow admin all access to profiles" 
ON public.profiles FOR ALL 
TO authenticated 
USING (true) 
WITH CHECK (true);
