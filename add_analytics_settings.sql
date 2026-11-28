-- =====================================================================
-- Migration: Add analytics_settings column to store_settings table
-- =====================================================================
-- Run this in your Supabase SQL Editor (https://supabase.com) to store tracking codes!

ALTER TABLE public.store_settings 
ADD COLUMN IF NOT EXISTS analytics_settings JSONB DEFAULT '{"ga4Id": "", "metaPixelId": "", "googleAdsId": "", "clarityId": "", "metaCapiToken": "", "enabled": {"ga4": false, "metaPixel": false, "googleAds": false, "clarity": false, "capi": false}}'::jsonb;

-- Populate default values for global configuration row if missing
UPDATE public.store_settings 
SET analytics_settings = '{"ga4Id": "", "metaPixelId": "", "googleAdsId": "", "clarityId": "", "metaCapiToken": "", "enabled": {"ga4": false, "metaPixel": false, "googleAds": false, "clarity": false, "capi": false}}'::jsonb
WHERE id = 'global_config' AND analytics_settings IS NULL;
