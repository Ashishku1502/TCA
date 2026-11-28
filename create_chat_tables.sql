-- =====================================================================
-- TCA UNIFIED CHAT & MESSAGING SCHEMAS MIGRATION (UPDATED FOR GUESTS)
-- =====================================================================
-- Run this script in your Supabase SQL Editor (https://supabase.com)
-- to provision the chat infrastructure and enable real-time guest & user chat!

-- Drop existing tables to recreate with guest and admin classification support
DROP TABLE IF EXISTS public.messages CASCADE;
DROP TABLE IF EXISTS public.conversations CASCADE;

-- 1. Create the Conversations Table
CREATE TABLE public.conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE, -- Null indicates an anonymous visitor/guest
    guest_name TEXT, -- Used to store name details for guests
    guest_email TEXT, -- Used to store email details for guests
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'resolved', 'archived')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    last_message_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Create the Messages Table
CREATE TABLE public.messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
    sender_id UUID REFERENCES auth.users(id) ON DELETE SET NULL, -- Null indicates administrator OR guest sender
    message_text TEXT NOT NULL,
    channel TEXT DEFAULT 'web' CHECK (channel IN ('web', 'sms', 'email')),
    is_read BOOLEAN DEFAULT false,
    is_from_admin BOOLEAN DEFAULT false, -- Set to true for admin dashboard outbound replies
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Enable Row-Level Security (RLS)
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- 4. Define Access Policies for Conversations
DROP POLICY IF EXISTS "Allow users to read their own conversations" ON public.conversations;
DROP POLICY IF EXISTS "Allow users to insert their own conversations" ON public.conversations;
DROP POLICY IF EXISTS "Allow admin all access to conversations" ON public.conversations;

-- User accesses their own threads (including guest threads), Admin can access everything
CREATE POLICY "Allow users to read their own conversations"
ON public.conversations FOR SELECT
USING (customer_id = auth.uid() OR customer_id IS NULL OR public.is_admin());

CREATE POLICY "Allow users to insert their own conversations"
ON public.conversations FOR INSERT
WITH CHECK (customer_id = auth.uid() OR customer_id IS NULL OR public.is_admin());

CREATE POLICY "Allow admin all access to conversations"
ON public.conversations FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- 5. Define Access Policies for Messages
DROP POLICY IF EXISTS "Allow users to read messages in their conversations" ON public.messages;
DROP POLICY IF EXISTS "Allow users to insert messages in their conversations" ON public.messages;
DROP POLICY IF EXISTS "Allow admin all access to messages" ON public.messages;

-- User reads messages belonging to their thread, Admin has full control
CREATE POLICY "Allow users to read messages in their conversations"
ON public.messages FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.conversations 
        WHERE id = conversation_id AND (customer_id = auth.uid() OR customer_id IS NULL OR public.is_admin())
    )
);

CREATE POLICY "Allow users to insert messages in their conversations"
ON public.messages FOR INSERT
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.conversations 
        WHERE id = conversation_id AND (customer_id = auth.uid() OR customer_id IS NULL OR public.is_admin())
    )
);

CREATE POLICY "Allow admin all access to messages"
ON public.messages FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- 6. Trigger to automatically update `last_message_at` in public.conversations
CREATE OR REPLACE FUNCTION public.update_conversation_last_message()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE public.conversations
    SET last_message_at = NEW.created_at
    WHERE id = NEW.conversation_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS tr_update_conversation_last_message ON public.messages;
CREATE TRIGGER tr_update_conversation_last_message
AFTER INSERT ON public.messages
FOR EACH ROW
EXECUTE FUNCTION public.update_conversation_last_message();

-- 7. Add tables to Supabase Realtime publication channel
ALTER PUBLICATION supabase_realtime ADD TABLE public.conversations;
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
