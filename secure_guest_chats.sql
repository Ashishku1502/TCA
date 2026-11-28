-- =====================================================================
-- TCA SECURE GUEST CHATS MIGRATION
-- =====================================================================
-- Run this script in your Supabase SQL Editor (https://supabase.com)
-- to secure guest chat history using cryptographic UUID tokens.

-- 1. Add guest_token column to conversations table
ALTER TABLE public.conversations 
ADD COLUMN IF NOT EXISTS guest_token UUID DEFAULT gen_random_uuid();

-- 2. Drop existing SELECT/ALL policies to recreate them securely
DROP POLICY IF EXISTS "Allow users to read their own conversations" ON public.conversations;
DROP POLICY IF EXISTS "Allow users to read messages in their conversations" ON public.messages;

-- 3. Secure Conversation SELECT Policy
-- Admins can read all. Customers can read their own. Guests can ONLY read if they provide the correct guest_token.
CREATE POLICY "Allow users to read their own conversations"
ON public.conversations FOR SELECT
USING (
    customer_id = auth.uid() 
    OR public.is_admin() 
    OR (customer_id IS NULL AND guest_token::text = current_setting('request.headers', true)::json->>'x-guest-token')
);

-- 4. Secure Messages SELECT Policy
-- Admins can read all. Customers can read their own. Guests can ONLY read if the conversation has the correct guest_token.
CREATE POLICY "Allow users to read messages in their conversations"
ON public.messages FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.conversations 
        WHERE id = conversation_id AND (
            customer_id = auth.uid() 
            OR public.is_admin()
            OR (customer_id IS NULL AND guest_token::text = current_setting('request.headers', true)::json->>'x-guest-token')
        )
    )
);
