-- ────────────────────────────────────────────────────────────────
-- DATABASE INTEGRITY STATEMENT: SINGLE ADMINISTRATOR SCHEMA
-- ────────────────────────────────────────────────────────────────
-- Runs inside Supabase SQL editor to ensure only padala.rohit12@gmail.com
-- retains the 'admin' rank in the profiles table and prevents any other
-- account from obtaining it in the future.

-- 1. Demote any other accounts currently marked as admin
UPDATE public.profiles
SET tier = 'regular'
WHERE email IS NOT NULL 
  AND LOWER(email) != 'padala.rohit12@gmail.com';

-- 2. Add a constraint to permanently prevent other emails from becoming admin
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS check_only_rohit_is_admin;
ALTER TABLE public.profiles
ADD CONSTRAINT check_only_rohit_is_admin 
CHECK (tier != 'admin' OR LOWER(email) = 'padala.rohit12@gmail.com');

