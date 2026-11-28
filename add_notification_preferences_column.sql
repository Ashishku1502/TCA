-- =====================================================================
-- Migration: Add notification_preferences column to store_settings table
-- =====================================================================
-- Run this in your Supabase SQL Editor (https://supabase.com) to store multi-channel Discord webhooks!

ALTER TABLE public.store_settings 
ADD COLUMN IF NOT EXISTS notification_preferences JSONB DEFAULT '{"inApp": true, "email": true, "sms": true, "discord": false, "discordWebhookUrl": "", "discordOrderWebhook": "", "discordSizingWebhook": "", "discordSupportWebhook": "", "discordFulfillmentWebhook": ""}'::jsonb;

-- Populate default values for global configuration row if missing
UPDATE public.store_settings 
SET notification_preferences = '{"inApp": true, "email": true, "sms": true, "discord": false, "discordWebhookUrl": "", "discordOrderWebhook": "", "discordSizingWebhook": "", "discordSupportWebhook": "", "discordFulfillmentWebhook": ""}'::jsonb
WHERE id = 'global_config' AND notification_preferences IS NULL;
