-- =====================================================================
-- TCA DATABASE MIGRATION: STANDARDIZE SIZE CHARTS TO S-XXL TEMPLATE
-- =====================================================================
-- Run this in your Supabase SQL Editor (https://supabase.com)
-- to update all active product records with the standardized template.

UPDATE public.products 
SET size_chart = '{
  "headers": ["SIZE", "LENGTH (cm)", "BUST (cm)", "SHOULDER (cm)", "SLEEVE (cm)", "RECOMMENDED WEIGHT (kg)", "RECOMMENDED HEIGHT (cm)"],
  "rows": [
    ["S", "62", "70", "64", "52", "45-55", "160-170"],
    ["M", "64", "72", "66", "53", "55-65", "165-175"],
    ["L", "66", "74", "68", "54", "60-75", "170-180"],
    ["XL", "68", "76", "70", "55", "70-85", "175-185"],
    ["XXL", "70", "78", "72", "56", "75-90", "180-195"]
  ]
}'::jsonb,
sizes = '["S", "M", "L", "XL", "XXL"]'::jsonb,
public_data = CASE 
  WHEN public_data IS NOT NULL THEN 
    jsonb_set(
      jsonb_set(public_data, '{size_chart}', '{
        "headers": ["SIZE", "LENGTH (cm)", "BUST (cm)", "SHOULDER (cm)", "SLEEVE (cm)", "RECOMMENDED WEIGHT (kg)", "RECOMMENDED HEIGHT (cm)"],
        "rows": [
          ["S", "62", "70", "64", "52", "45-55", "160-170"],
          ["M", "64", "72", "66", "53", "55-65", "165-175"],
          ["L", "66", "74", "68", "54", "60-75", "170-180"],
          ["XL", "68", "76", "70", "55", "70-85", "175-185"],
          ["XXL", "70", "78", "72", "56", "75-90", "180-195"]
        ]
      }'::jsonb),
      '{sizes}',
      '["S", "M", "L", "XL", "XXL"]'::jsonb
    )
  ELSE NULL 
END;
