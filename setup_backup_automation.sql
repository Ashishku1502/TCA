-- ═══════════════════════════════════════════════════════════════
-- TCA Garment Services — Automated Database Backup Script
-- Requires the pg_cron extension enabled in Supabase Dashboard
-- (Database > Extensions > pg_cron > Enable)
-- ═══════════════════════════════════════════════════════════════

-- 1. Create backup snapshots table to store nightly logical backups
CREATE TABLE IF NOT EXISTS public.backup_snapshots (
  id BIGSERIAL PRIMARY KEY,
  table_name TEXT NOT NULL,
  row_count INTEGER NOT NULL,
  snapshot_data JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Add RLS but allow service role full access
ALTER TABLE public.backup_snapshots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role can manage backup snapshots"
  ON public.backup_snapshots
  FOR ALL
  USING (auth.role() = 'service_role');

-- 2. Create the backup function
CREATE OR REPLACE FUNCTION public.perform_nightly_backup()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  _table_name TEXT;
  _row_count INTEGER;
  _snapshot JSONB;
BEGIN
  -- Backup orders table
  SELECT COUNT(*) INTO _row_count FROM public.orders;
  SELECT COALESCE(jsonb_agg(row_to_json(t)), '[]'::jsonb) INTO _snapshot FROM public.orders t;
  INSERT INTO public.backup_snapshots (table_name, row_count, snapshot_data)
  VALUES ('orders', _row_count, _snapshot);

  -- Backup profiles table
  SELECT COUNT(*) INTO _row_count FROM public.profiles;
  SELECT COALESCE(jsonb_agg(row_to_json(t)), '[]'::jsonb) INTO _snapshot FROM public.profiles t;
  INSERT INTO public.backup_snapshots (table_name, row_count, snapshot_data)
  VALUES ('profiles', _row_count, _snapshot);

  -- Backup store_settings table
  SELECT COUNT(*) INTO _row_count FROM public.store_settings;
  SELECT COALESCE(jsonb_agg(row_to_json(t)), '[]'::jsonb) INTO _snapshot FROM public.store_settings t;
  INSERT INTO public.backup_snapshots (table_name, row_count, snapshot_data)
  VALUES ('store_settings', _row_count, _snapshot);

  -- Backup products table (if exists)
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'products') THEN
    SELECT COUNT(*) INTO _row_count FROM public.products;
    SELECT COALESCE(jsonb_agg(row_to_json(t)), '[]'::jsonb) INTO _snapshot FROM public.products t;
    INSERT INTO public.backup_snapshots (table_name, row_count, snapshot_data)
    VALUES ('products', _row_count, _snapshot);
  END IF;

  -- Cleanup: Keep only last 30 days of backups
  DELETE FROM public.backup_snapshots
  WHERE created_at < NOW() - INTERVAL '30 days';

  RAISE NOTICE 'TCA nightly backup completed successfully at %', NOW();
END;
$$;

-- 3. Schedule nightly backup at 2:00 AM UTC using pg_cron
-- (Uncomment after enabling pg_cron extension)
-- SELECT cron.schedule(
--   'tca-nightly-backup',
--   '0 2 * * *',
--   $$SELECT public.perform_nightly_backup()$$
-- );

-- 4. Manual trigger for testing:
-- SELECT public.perform_nightly_backup();
