-- =====================================================================
-- Migration: Add missing columns 'shipping' and 'tax' to orders table
-- =====================================================================
-- Run this in your Supabase SQL Editor to resolve the database transaction error!

ALTER TABLE public.orders 
ADD COLUMN IF NOT EXISTS shipping NUMERIC DEFAULT 0;

ALTER TABLE public.orders 
ADD COLUMN IF NOT EXISTS tax NUMERIC DEFAULT 0;
