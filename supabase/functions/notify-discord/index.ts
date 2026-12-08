import { createClient } from 'jsr:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });

  const url = Deno.env.get('SUPABASE_URL')!;
  const userClient = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  });
  const { data: { user } } = await userClient.auth.getUser();
  if (!user) return json({ error: 'unauthorized' }, 401);

  const { type, content } = await req.json().catch(() => ({}));
  if (!['order', 'sizing', 'support', 'fulfillment'].includes(type) || typeof content !== 'string') {
    return json({ error: 'bad request' }, 400);
  }

  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

  // Fulfillment alerts may only come from staff
  if (type === 'fulfillment') {
    const { data: p } = await admin.from('profiles').select('role').eq('id', user.id).maybeSingle();
    if (!p || !['owner', 'manager', 'staff'].includes(p.role)) return json({ error: 'forbidden' }, 403);
  }

  const [{ data: s }, { data: st }] = await Promise.all([
    admin.from('store_secrets').select('*').eq('id', 'global_config').maybeSingle(),
    admin.from('store_settings').select('notification_preferences').eq('id', 'global_config').maybeSingle(),
  ]);
  if (!st?.notification_preferences?.discord) return json({ skipped: 'discord disabled' });

  const hook =
    (type === 'order' && s?.discord_order_webhook) ||
    (type === 'sizing' && s?.discord_sizing_webhook) ||
    (type === 'support' && s?.discord_support_webhook) ||
    (type === 'fulfillment' && s?.discord_fulfillment_webhook) ||
    s?.discord_webhook_url;
  if (!hook) return json({ skipped: 'no webhook configured' });

  const res = await fetch(hook, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    // allowed_mentions stops customer text from pinging @everyone
    body: JSON.stringify({ content: content.slice(0, 1500), allowed_mentions: { parse: [] } }),
  });
  return json({ ok: res.ok });
});
