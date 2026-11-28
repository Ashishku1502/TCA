-- =====================================================================
-- TCA DATABASE ADDITIONS: MULTIPLE IMAGES, SIZE CHARTS & PUBLISHING
-- =====================================================================
-- Run this in your Supabase SQL Editor (https://supabase.com)
-- to add support for draft publishing and dynamic layouts!

ALTER TABLE public.products 
ADD COLUMN IF NOT EXISTS images JSONB DEFAULT '[]'::jsonb;

ALTER TABLE public.products 
ADD COLUMN IF NOT EXISTS size_chart JSONB DEFAULT NULL;

ALTER TABLE public.products 
ADD COLUMN IF NOT EXISTS has_changes BOOLEAN DEFAULT false;

ALTER TABLE public.products 
ADD COLUMN IF NOT EXISTS public_data JSONB DEFAULT NULL;

-- Initialize all existing products as drafts (hidden from storefront, showing as drafts in admin)
UPDATE public.products 
SET public_data = NULL,
    has_changes = true;
