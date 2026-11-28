-- =====================================================================
-- TCA CHAT TRIGGER SECURITY DEFINER FIX
-- =====================================================================
-- Run this script in your Supabase SQL Editor (https://supabase.com)
-- to allow guest users to successfully trigger conversation updates
-- when they send a message.

-- Recreate the trigger function with SECURITY DEFINER
CREATE OR REPLACE FUNCTION public.update_conversation_last_message()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE public.conversations
    SET last_message_at = NEW.created_at
    WHERE id = NEW.conversation_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Re-enable the trigger on the messages table
DROP TRIGGER IF EXISTS tr_update_conversation_last_message ON public.messages;
CREATE TRIGGER tr_update_conversation_last_message
AFTER INSERT ON public.messages
FOR EACH ROW
EXECUTE FUNCTION public.update_conversation_last_message();
