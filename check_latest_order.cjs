const { createClient } = require('@supabase/supabase-js');
const supabaseUrl = 'https://qecfjauopwbtpcpyauvx.supabase.co';
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFlY2ZqYXVvcHdidHBjcHlhdXZ4Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4MDA2ODQzOSwiZXhwIjoyMDk1NjQ0NDM5fQ.VSClNpoSMPc-1FdjZ5bJspPoNKTv8lLl8_kJbQduDr4';

const supabase = createClient(supabaseUrl, supabaseServiceKey);

(async () => {
  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(5);
    
  if (error) {
    console.error("Error fetching latest orders:", error);
  } else {
    console.log("Latest 5 orders:");
    data.forEach(order => {
      console.log(`ID: ${order.id}, Email: ${order.customer_email}, Total: ${order.total}, Status: ${order.status}, CreatedAt: ${order.created_at}`);
    });
  }
})();
