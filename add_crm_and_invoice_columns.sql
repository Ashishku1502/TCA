-- Migration: Add crm and invoice columns and storage bucket
-- Run this in your Supabase SQL Editor (https://supabase.com)

-- 1. Add invoice_url column to orders table
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS invoice_url TEXT;

-- 2. Create invoices storage bucket
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types) 
VALUES ('invoices', 'invoices', true, 10485760, ARRAY['application/pdf']) 
ON CONFLICT (id) DO NOTHING;

-- 3. Enable Storage RLS policies for invoices bucket
DROP POLICY IF EXISTS "Allow public SELECT on invoices" ON storage.objects;
CREATE POLICY "Allow public SELECT on invoices"
ON storage.objects FOR SELECT
USING (bucket_id = 'invoices');

DROP POLICY IF EXISTS "Allow authenticated admin WRITE on invoices" ON storage.objects;
CREATE POLICY "Allow authenticated admin WRITE on invoices"
ON storage.objects FOR ALL
TO authenticated
USING (bucket_id = 'invoices')
WITH CHECK (bucket_id = 'invoices');
