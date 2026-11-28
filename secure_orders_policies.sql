-- 1. Enable Row Level Security
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

-- 2. Drop existing policies on orders table
DROP POLICY IF EXISTS "Allow anyone to INSERT new orders" ON public.orders;
DROP POLICY IF EXISTS "Allow users to SELECT their own orders" ON public.orders;
DROP POLICY IF EXISTS "Allow authenticated admin update access to orders" ON public.orders;
DROP POLICY IF EXISTS "Allow authenticated admin SELECT to orders" ON public.orders;

-- 3. Create secure INSERT policy (anyone can place an order)
CREATE POLICY "Allow anyone to INSERT new orders"
ON public.orders FOR INSERT
WITH CHECK (true);

-- 4. Create secure SELECT policy (only admins, the order owner by user_id, or the customer by email can read)
CREATE POLICY "Allow users to SELECT their own orders"
ON public.orders FOR SELECT
USING (
    public.is_admin()
    OR
    auth.uid() = user_id
    OR
    auth.jwt() ->> 'email' = customer_email
);

-- 5. Create secure UPDATE policy (only admins can modify order statuses/logistics)
CREATE POLICY "Allow admins to UPDATE orders"
ON public.orders FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());