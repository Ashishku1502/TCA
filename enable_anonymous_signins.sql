-- =====================================================================
-- TCA ANONYMOUS SIGN-INS & SECURE CHATS MIGRATION (OPTION 1)
-- =====================================================================
-- Run this script in your Supabase SQL Editor (https://supabase.com)
-- to configure your database schema and RLS policies for native,
-- secure guest support chats!
--
-- IMPORTANT: Make sure to toggle "Allow Anonymous Sign-ins" to ON
-- in your Supabase Dashboard under Authentication -> Providers -> Email.

-- 1. Allow nullable emails in public.profiles (guests do not have emails)
ALTER TABLE public.profiles ALTER COLUMN email DROP NOT NULL;

-- 2. Create or update the user signup trigger to handle anonymous guests gracefully
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
    INSERT INTO public.profiles (id, name, email, location, tier)
    VALUES (
        new.id,
        coalesce(new.raw_user_meta_data->>'name', 'Guest Client'),
        new.email, -- Will be NULL for anonymous guest users
        coalesce(new.raw_user_meta_data->>'location', 'Berlin, Germany'),
        'regular'
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Bind the trigger to auth.users if not already bound
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 4. Harden Row-Level Security (RLS) on Conversations table
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow users to read their own conversations" ON public.conversations;
DROP POLICY IF EXISTS "Allow users to insert their own conversations" ON public.conversations;
DROP POLICY IF EXISTS "Allow admin all access to conversations" ON public.conversations;

-- Users can only read and write conversations that match their own auth ID (covers both guests and registered users)
CREATE POLICY "Allow users to read their own conversations"
ON public.conversations FOR SELECT
USING (customer_id = auth.uid() OR public.is_admin());

CREATE POLICY "Allow users to insert their own conversations"
ON public.conversations FOR INSERT
WITH CHECK (customer_id = auth.uid() OR public.is_admin());

CREATE POLICY "Allow admin all access to conversations"
ON public.conversations FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- 5. Harden Row-Level Security (RLS) on Messages table
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow users to read messages in their conversations" ON public.messages;
DROP POLICY IF EXISTS "Allow users to insert messages in their conversations" ON public.messages;
DROP POLICY IF EXISTS "Allow admin all access to messages" ON public.messages;

-- Users can read and insert messages belonging to their own conversations only
CREATE POLICY "Allow users to read messages in their conversations"
ON public.messages FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.conversations 
        WHERE id = conversation_id AND (customer_id = auth.uid() OR public.is_admin())
    )
);

CREATE POLICY "Allow users to insert messages in their conversations"
ON public.messages FOR INSERT
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.conversations 
        WHERE id = conversation_id AND (customer_id = auth.uid() OR public.is_admin())
    )
);

CREATE POLICY "Allow admin all access to messages"
ON public.messages FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());
