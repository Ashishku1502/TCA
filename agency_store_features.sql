-- =====================================================================
-- PHASE 14: AGENCY / HIGH-END STORE FEATURES SCHEMA MIGRATIONS
-- =====================================================================

-- 1. Alter public.profiles to add loyalty, referral, and affiliate columns
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS loyalty_points INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS referral_code TEXT UNIQUE DEFAULT substring(md5(random()::text) from 1 for 8),
ADD COLUMN IF NOT EXISTS referred_by TEXT,
ADD COLUMN IF NOT EXISTS affiliate_status TEXT DEFAULT 'inactive' CHECK (affiliate_status IN ('inactive', 'pending', 'active')),
ADD COLUMN IF NOT EXISTS affiliate_balance NUMERIC DEFAULT 0.00;

-- 2. Create public.back_in_stock_subscriptions table
CREATE TABLE IF NOT EXISTS public.back_in_stock_subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT NOT NULL,
    product_id TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS for back-in-stock subscriptions
ALTER TABLE public.back_in_stock_subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow anyone to insert back_in_stock_subscriptions" ON public.back_in_stock_subscriptions;
CREATE POLICY "Allow anyone to insert back_in_stock_subscriptions"
ON public.back_in_stock_subscriptions FOR INSERT
WITH CHECK (true);

DROP POLICY IF EXISTS "Allow admins full access to back_in_stock_subscriptions" ON public.back_in_stock_subscriptions;
CREATE POLICY "Allow admins full access to back_in_stock_subscriptions"
ON public.back_in_stock_subscriptions FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- 3. Create public.affiliate_commissions table
CREATE TABLE IF NOT EXISTS public.affiliate_commissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    affiliate_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    order_id TEXT NOT NULL,
    amount NUMERIC NOT NULL,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'paid')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS for affiliate commissions
ALTER TABLE public.affiliate_commissions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow users to read their own commissions" ON public.affiliate_commissions;
CREATE POLICY "Allow users to read their own commissions"
ON public.affiliate_commissions FOR SELECT
USING (affiliate_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Allow admins full access to affiliate_commissions" ON public.affiliate_commissions;
CREATE POLICY "Allow admins full access to affiliate_commissions"
ON public.affiliate_commissions FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- 4. Add tables to Supabase Realtime publication
ALTER PUBLICATION supabase_realtime ADD TABLE public.back_in_stock_subscriptions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.affiliate_commissions;
