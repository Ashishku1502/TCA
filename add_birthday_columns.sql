-- Migration: Add birthday column to profiles and birthday_discount to store_settings
-- Run this in your Supabase SQL Editor (https://supabase.com)

-- 1. Add columns
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS birthday DATE;
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS birthday_discount NUMERIC DEFAULT 15;

-- 2. Update user creation trigger function to automatically copy birthday from auth metadata
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
    INSERT INTO public.profiles (id, name, email, location, tier, birthday)
    VALUES (
        new.id,
        coalesce(new.raw_user_meta_data->>'name', 'Guest Client'),
        new.email,
        coalesce(new.raw_user_meta_data->>'location', 'Berlin, Germany'),
        'regular',
        (new.raw_user_meta_data->>'birthday')::date
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
