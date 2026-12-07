-- =====================================================================
-- PHASE 1: SECURE THE FOUNDATION (ROLES, is_admin(), RLS LOCKDOWN, AUDIT LOG)
-- Run this script in the Supabase SQL Editor.
-- =====================================================================

-- ---------------------------------------------------------------------
-- STEP 3: ROLES ON PROFILES & is_admin()
-- ---------------------------------------------------------------------
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'customer';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'profiles_role_check'
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_role_check
      CHECK (role IN ('owner', 'manager', 'staff', 'customer'));
  END IF;
END $$;

-- Backfill existing admins to 'owner'
UPDATE public.profiles
SET role = 'owner'
WHERE tier = 'admin' AND role = 'customer';

-- Single canonical admin check function used by all RLS policies
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role IN ('owner', 'manager', 'staff')
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated, anon;

-- ---------------------------------------------------------------------
-- STEP 2: LOCK DOWN ALL TABLES (RLS ON, NO PUBLIC WRITE ACCESS)
-- ---------------------------------------------------------------------

-- 1) profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public read access to profiles" ON public.profiles;
DROP POLICY IF EXISTS "Allow users to insert their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Allow users to update their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Allow admin all access to profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can read own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admins can manage all profiles" ON public.profiles;

CREATE POLICY "Users can read own profile"
ON public.profiles FOR SELECT
TO authenticated
USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "Users can insert own profile"
ON public.profiles FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = id AND role = 'customer');

CREATE POLICY "Users can update own profile"
ON public.profiles FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (
  auth.uid() = id
  AND role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid())
);

CREATE POLICY "Admins can manage all profiles"
ON public.profiles FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- 2) orders
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow anyone to INSERT new orders" ON public.orders;
DROP POLICY IF EXISTS "Allow users to SELECT their own orders" ON public.orders;
DROP POLICY IF EXISTS "Allow admins to UPDATE orders" ON public.orders;
DROP POLICY IF EXISTS "Allow admins to DELETE orders" ON public.orders;

CREATE POLICY "Allow anyone to INSERT new orders"
ON public.orders FOR INSERT
WITH CHECK (true);

CREATE POLICY "Allow users to SELECT their own orders"
ON public.orders FOR SELECT
USING (
  public.is_admin()
  OR auth.uid() = user_id
  OR (auth.jwt() ->> 'email') = customer_email
);

CREATE POLICY "Allow admins to UPDATE orders"
ON public.orders FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

CREATE POLICY "Allow admins to DELETE orders"
ON public.orders FOR DELETE
TO authenticated
USING (public.is_admin());

-- 3) products (public read, admin-only write)
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public can read products" ON public.products;
DROP POLICY IF EXISTS "Admins can write products" ON public.products;

CREATE POLICY "Public can read products"
ON public.products FOR SELECT
USING (true);

CREATE POLICY "Admins can write products"
ON public.products FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- 4) promo_codes (public read active/validation, admin-only write)
ALTER TABLE public.promo_codes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public can read promo_codes" ON public.promo_codes;
DROP POLICY IF EXISTS "Admins can write promo_codes" ON public.promo_codes;

CREATE POLICY "Public can read promo_codes"
ON public.promo_codes FOR SELECT
USING (true);

CREATE POLICY "Admins can write promo_codes"
ON public.promo_codes FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- 5) store_settings (public read, admin-only write)
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public can read store_settings" ON public.store_settings;
DROP POLICY IF EXISTS "Admins can write store_settings" ON public.store_settings;

CREATE POLICY "Public can read store_settings"
ON public.store_settings FOR SELECT
USING (true);

CREATE POLICY "Admins can write store_settings"
ON public.store_settings FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- 6) ab_experiments & media_assets (public read, admin-only write)
ALTER TABLE public.ab_experiments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public can read ab_experiments" ON public.ab_experiments;
DROP POLICY IF EXISTS "Admins can write ab_experiments" ON public.ab_experiments;
CREATE POLICY "Public can read ab_experiments" ON public.ab_experiments FOR SELECT USING (true);
CREATE POLICY "Admins can write ab_experiments" ON public.ab_experiments FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

ALTER TABLE public.media_assets ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public can read media_assets" ON public.media_assets;
DROP POLICY IF EXISTS "Admins can write media_assets" ON public.media_assets;
CREATE POLICY "Public can read media_assets" ON public.media_assets FOR SELECT USING (true);
CREATE POLICY "Admins can write media_assets" ON public.media_assets FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 7) newsletter_leads & back_in_stock_subscriptions (public insert, admin-only read/manage)
ALTER TABLE public.newsletter_leads ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public can subscribe newsletter" ON public.newsletter_leads;
DROP POLICY IF EXISTS "Admins can manage newsletter_leads" ON public.newsletter_leads;
CREATE POLICY "Public can subscribe newsletter" ON public.newsletter_leads FOR INSERT WITH CHECK (true);
CREATE POLICY "Admins can manage newsletter_leads" ON public.newsletter_leads FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

ALTER TABLE public.back_in_stock_subscriptions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public can subscribe back_in_stock" ON public.back_in_stock_subscriptions;
DROP POLICY IF EXISTS "Admins can manage back_in_stock" ON public.back_in_stock_subscriptions;
CREATE POLICY "Public can subscribe back_in_stock" ON public.back_in_stock_subscriptions FOR INSERT WITH CHECK (true);
CREATE POLICY "Admins can manage back_in_stock" ON public.back_in_stock_subscriptions FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 8) activity_log (admin-only)
ALTER TABLE public.activity_log ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins can manage activity_log" ON public.activity_log;
CREATE POLICY "Admins can manage activity_log" ON public.activity_log FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ---------------------------------------------------------------------
-- STEP 5: AUDIT LOG TABLE & DATABASE TRIGGERS
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID,
  user_email TEXT,
  action TEXT NOT NULL CHECK (action IN ('INSERT', 'UPDATE', 'DELETE')),
  table_name TEXT NOT NULL,
  record_id TEXT,
  old_value JSONB,
  new_value JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_log_table_created ON public.audit_log (table_name, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_log_record ON public.audit_log (record_id);

ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins can read audit_log" ON public.audit_log;
CREATE POLICY "Admins can read audit_log"
ON public.audit_log FOR SELECT
TO authenticated
USING (public.is_admin());

-- Trigger function capturing user, action, table, record_id, old_value, new_value, timestamp
CREATE OR REPLACE FUNCTION public.audit_log_trigger()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_record_id TEXT;
  v_old JSONB;
  v_new JSONB;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_old := to_jsonb(OLD);
    v_new := NULL;
    v_record_id := COALESCE(v_old ->> 'id', NULL);
  ELSIF TG_OP = 'INSERT' THEN
    v_old := NULL;
    v_new := to_jsonb(NEW);
    v_record_id := COALESCE(v_new ->> 'id', NULL);
  ELSE
    v_old := to_jsonb(OLD);
    v_new := to_jsonb(NEW);
    v_record_id := COALESCE(v_new ->> 'id', v_old ->> 'id', NULL);
  END IF;

  INSERT INTO public.audit_log (
    user_id,
    user_email,
    action,
    table_name,
    record_id,
    old_value,
    new_value,
    created_at
  ) VALUES (
    auth.uid(),
    COALESCE(auth.jwt() ->> 'email', 'system'),
    TG_OP,
    TG_TABLE_NAME,
    v_record_id,
    v_old,
    v_new,
    NOW()
  );

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

-- Attach triggers on products (covers product & price changes), orders, and store_settings
DROP TRIGGER IF EXISTS trg_audit_products ON public.products;
CREATE TRIGGER trg_audit_products
AFTER INSERT OR UPDATE OR DELETE ON public.products
FOR EACH ROW EXECUTE FUNCTION public.audit_log_trigger();

DROP TRIGGER IF EXISTS trg_audit_orders ON public.orders;
CREATE TRIGGER trg_audit_orders
AFTER INSERT OR UPDATE OR DELETE ON public.orders
FOR EACH ROW EXECUTE FUNCTION public.audit_log_trigger();

DROP TRIGGER IF EXISTS trg_audit_store_settings ON public.store_settings;
CREATE TRIGGER trg_audit_store_settings
AFTER INSERT OR UPDATE OR DELETE ON public.store_settings
FOR EACH ROW EXECUTE FUNCTION public.audit_log_trigger();
