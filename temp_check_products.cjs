const { createClient } = require('@supabase/supabase-js');
const supabaseUrl = 'https://qecfjauopwbtpcpyauvx.supabase.co';
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFlY2ZqYXVvcHdidHBjcHlhdXZ4Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4MDA2ODQzOSwiZXhwIjoyMDk1NjQ0NDM5fQ.VSClNpoSMPc-1FdjZ5bJspPoNKTv8lLl8_kJbQduDr4';

const supabase = createClient(supabaseUrl, supabaseServiceKey);

(async () => {
  const { data, error } = await supabase
    .from('products')
    .update({ stock: 500 })
    .eq('id', 'tca-sku-0007');
    
  if (error) {
    console.error("Error updating product:", error);
  } else {
    console.log("Successfully reset stock of tca-sku-0007 to 500.");
  }
})();
