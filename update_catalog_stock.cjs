const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// 1. Load environment configuration from e:\Projects\TCA\.env
const envPath = path.join(__dirname, '.env');
const env = {};
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  envContent.split('\n').forEach(line => {
    const parts = line.split('=');
    if (parts.length >= 2) {
      const key = parts[0].trim();
      const val = parts.slice(1).join('=').trim();
      env[key] = val;
    }
  });
}

const supabaseUrl = env['VITE_SUPABASE_URL'] || process.env.VITE_SUPABASE_URL;
// Use the bypass Service Role key for database insertion
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFlY2ZqYXVvcHdidHBjcHlhdXZ4Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4MDA2ODQzOSwiZXhwIjoyMDk1NjQ0NDM5fQ.VSClNpoSMPc-1FdjZ5bJspPoNKTv8lLl8_kJbQduDr4';

if (!supabaseUrl) {
  console.error("❌ Error: Supabase URL is not configured in your .env file.");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

(async () => {
  console.log("🚀 Querying all products to update stock pools to 500...");
  
  const { data: products, error: queryError } = await supabase.from('products').select('*');
  if (queryError) {
    console.error("❌ Failed to query products:", queryError.message);
    process.exit(1);
  }

  console.log(`📋 Found ${products.length} products in database.`);

  for (const prod of products) {
    const updatedPublicData = prod.public_data ? { ...prod.public_data, stock: 500 } : null;

    const { error: updateError } = await supabase
      .from('products')
      .update({
        stock: 500,
        public_data: updatedPublicData
      })
      .eq('id', prod.id);

    if (updateError) {
      console.error(`❌ Failed to update product ${prod.id}:`, updateError.message);
    } else {
      console.log(`   ✅ Updated product ${prod.id} stock to 500.`);
    }
  }

  console.log("\n🎉 Stock updates completed successfully!");
})();
