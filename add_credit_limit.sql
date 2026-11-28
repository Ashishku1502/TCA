-- =====================================================================
-- Migration: Add credit_limit and credit_balance columns to profiles table
-- =====================================================================
-- Run this in your Supabase SQL Editor (https://supabase.com) to provision the B2B Net-30 gate!

ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS credit_limit NUMERIC DEFAULT 5000,
ADD COLUMN IF NOT EXISTS credit_balance NUMERIC DEFAULT 0;
