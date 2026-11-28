-- =====================================================================
-- TCA DATABASE TRIGGER & CONSTRAINT REPAIR MIGRATION
-- =====================================================================
-- Run this complete script in your Supabase SQL Editor (https://supabase.com)
-- to optimize real-time chat updates and ensure multiple administrators are permitted!

-- 1. Recreate the trigger function with SECURITY DEFINER to auto-activate conversations
CREATE OR REPLACE FUNCTION public.update_conversation_last_message()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE public.conversations
    SET last_message_at = NEW.created_at,
        status = 'active'
    WHERE id = NEW.conversation_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Ensure the trigger is properly registered on the messages table
DROP TRIGGER IF EXISTS tr_update_conversation_last_message ON public.messages;
CREATE TRIGGER tr_update_conversation_last_message
AFTER INSERT ON public.messages
FOR EACH ROW
EXECUTE FUNCTION public.update_conversation_last_message();

-- 3. Drop any outdated single-admin constraints to fully permit the two admin accounts
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS check_only_rohit_is_admin;
ALTER TABLE public.profiles
ADD CONSTRAINT check_only_rohit_is_admin 
CHECK (
    tier != 'admin' 
    OR LOWER(email) = 'padala.rohit12@gmail.com' 
    OR LOWER(email) = 'teamaccelry@gmail.com'
);

-- 4. Update both accounts to admin in public.profiles to be absolutely sure
UPDATE public.profiles
SET tier = 'admin'
WHERE email IS NOT NULL AND (
    LOWER(email) = 'padala.rohit12@gmail.com' 
    OR LOWER(email) = 'teamaccelry@gmail.com'
);
