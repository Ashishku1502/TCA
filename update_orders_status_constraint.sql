-- =====================================================================
-- TCA DATABASE SCHEMAS PATCH: UPDATE ORDER STATUS CHECK CONSTRAINT
-- =====================================================================
-- Run this script in your Supabase SQL Editor (https://supabase.com)
-- to allow the 'cancelled' order status in the database.

-- 1. Drop the existing check constraint on orders
ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_status_check;

-- 2. Add the updated check constraint to allow 'cancelled'
ALTER TABLE public.orders ADD CONSTRAINT orders_status_check 
    CHECK (status IN ('pending_payment', 'confirmed', 'shipped', 'delivered', 'cancelled'));

-- 3. Verify the constraint by checking its definition
SELECT conname, pg_get_constraintdef(oid) 
FROM pg_constraint 
WHERE conname = 'orders_status_check';
