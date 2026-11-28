-- =====================================================================
-- Migration: Add wholesale_quantity_limit column to store_settings table
-- =====================================================================
-- Run this in your Supabase SQL Editor (https://supabase.com) to provision the B2B gate!

ALTER TABLE public.store_settings 
ADD COLUMN IF NOT EXISTS wholesale_quantity_limit INTEGER DEFAULT 50;

-- Update the global config row to set the default limit if it exists
UPDATE public.store_settings 
SET wholesale_quantity_limit = 50 
WHERE id = 'global_config' AND wholesale_quantity_limit IS NULL;
