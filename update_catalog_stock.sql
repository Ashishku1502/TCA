-- =====================================================================
-- TCA DATABASE MIGRATION: UPDATE PRODUCTS STOCK LEVELS
-- =====================================================================
-- Enforces a default inventory pool of 500 units per garment SKU.
-- This ensures high-volume B2B wholesale orders (minimum 50 units)
-- pass checkout atomic reservation checks successfully.

UPDATE public.products 
SET stock = 500,
    public_data = jsonb_set(
        coalesce(public_data, '{}'::jsonb),
        '{stock}',
        '500'::jsonb
    );

-- Log update confirmation
SELECT id, name, stock FROM public.products;
