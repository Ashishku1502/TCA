-- =====================================================================
-- TCA SECURITY HARDENING MIGRATION  (run in Supabase SQL Editor)
-- =====================================================================
-- WHY: is_admin() currently checks profiles.tier = 'admin', and the
-- "Users can update own profile" policy only locks `role`, NOT `tier`.
-- Any logged-in user can run:  update profiles set tier='admin' where id = auth.uid()
-- and gain full admin access. This migration closes that hole.
--
-- RUN ORDER (important, to avoid locking yourself out):
--   STEP 0  Audit who is admin right now (run, read, clean up)
--   STEP 1  Give your REAL admins an explicit role   <-- EDIT THE EMAILS
--   STEP 2  Run everything below STEP 2
--   STEP 3  Deploy the frontend changes
-- =====================================================================


-- ---------------------------------------------------------------------
-- STEP 0: AUDIT  (run this alone first, look at the result)
-- ---------------------------------------------------------------------
-- select id, email, tier, role, created_at from public.profiles
-- where tier = 'admin' or role <> 'customer' order by created_at;
-- Anyone you do not recognise: they may have self-promoted. Remove them:
-- update public.profiles set tier = 'regular', role = 'customer' where email = 'unknown@example.com';


-- ---------------------------------------------------------------------
-- STEP 1: EXPLICIT ROLES  (EDIT THESE EMAILS BEFORE RUNNING)
-- ---------------------------------------------------------------------
-- The SQL editor runs without a user JWT, so it is allowed to change roles.
update public.profiles set role = 'owner'   where lower(email) = lower('OWNER_EMAIL_HERE');
-- update public.profiles set role = 'manager' where lower(email) = lower('MANAGER_EMAIL_HERE');
-- update public.profiles set role = 'staff'   where lower(email) = lower('STAFF_EMAIL_HERE');

-- Safety check: STOP here if this returns 0 rows (you would lock yourself out).
select id, email, role from public.profiles where role in ('owner','manager','staff');


-- ---------------------------------------------------------------------
-- STEP 2: HARDENING
-- ---------------------------------------------------------------------

-- 2.1 Role helpers (role-based, ignore tier, exclude anonymous sessions)
create or replace function public.current_admin_role()
returns text
language sql stable security definer
set search_path = public
as $$
  select p.role
  from public.profiles p
  where p.id = auth.uid()
    and p.role in ('owner','manager','staff')
    and coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
    -- OPTIONAL: force MFA at database level. Enable ONLY after every admin
    -- has enrolled an authenticator app, otherwise they are locked out.
    -- and (auth.jwt() ->> 'aal') = 'aal2'
$$;

create or replace function public.is_admin()    -- owner, manager or staff
returns boolean language sql stable security definer set search_path = public
as $$ select public.current_admin_role() is not null $$;

create or replace function public.is_manager()  -- owner or manager
returns boolean language sql stable security definer set search_path = public
as $$ select public.current_admin_role() in ('owner','manager') $$;

create or replace function public.is_owner()    -- owner only
returns boolean language sql stable security definer set search_path = public
as $$ select public.current_admin_role() = 'owner' $$;


-- 2.2 Protect sensitive profile columns (the actual privilege-escalation fix)
create or replace function public.protect_profile_columns()
returns trigger
language plpgsql security definer
set search_path = public
as $$
declare
  col text;
begin
  -- Allow: SQL editor / service role (no JWT user) and real admins
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.role <> 'customer' or coalesce(new.tier,'regular') = 'admin'
       or coalesce(new.wholesale_discount,0) <> 0
       or coalesce(new.wholesale_status,'none') not in ('none','pending') then
      raise exception 'Not allowed to create a privileged profile';
    end if;
    return new;
  end if;

  -- UPDATE: these columns can only be changed by an admin
  foreach col in array array[
    'role','tier','wholesale_discount','credit_limit','credit_balance',
    'total_spend','orders_count'
  ] loop
    if (to_jsonb(new) ->> col) is distinct from (to_jsonb(old) ->> col) then
      raise exception 'Column % can only be changed by an administrator', col;
    end if;
  end loop;

  -- Customers may only request wholesale (pending), never approve themselves
  if new.wholesale_status is distinct from old.wholesale_status
     and new.wholesale_status not in ('none','pending') then
    raise exception 'Wholesale approval requires an administrator';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_profile_columns on public.profiles;
create trigger trg_protect_profile_columns
  before insert or update on public.profiles
  for each row execute function public.protect_profile_columns();


-- 2.3 Profiles RLS (replace policies)
alter table public.profiles enable row level security;

drop policy if exists "Users can read own profile"        on public.profiles;
drop policy if exists "Users can insert own profile"      on public.profiles;
drop policy if exists "Users can update own profile"      on public.profiles;
drop policy if exists "Admins can manage all profiles"    on public.profiles;
drop policy if exists "Allow admin all access to profiles" on public.profiles;

create policy "profiles_select" on public.profiles for select to authenticated
  using (auth.uid() = id or public.is_admin());

create policy "profiles_insert_own" on public.profiles for insert to authenticated
  with check (auth.uid() = id);                      -- trigger enforces safe values

create policy "profiles_update_own" on public.profiles for update to authenticated
  using (auth.uid() = id) with check (auth.uid() = id);  -- trigger locks sensitive columns

-- Managers+ may edit customers (wholesale approval, credit). Only owners may delete.
create policy "profiles_update_manager" on public.profiles for update to authenticated
  using (public.is_manager()) with check (public.is_manager());
create policy "profiles_delete_owner" on public.profiles for delete to authenticated
  using (public.is_owner());

-- Only an owner may change staff roles
create or replace function public.owner_only_role_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and new.role is distinct from old.role and not public.is_owner() then
    raise exception 'Only an owner can change roles';
  end if;
  return new;
end $$;
drop trigger if exists trg_owner_only_role_change on public.profiles;
create trigger trg_owner_only_role_change
  before update on public.profiles
  for each row execute function public.owner_only_role_change();


-- 2.4 Role-based write access on business tables
-- products / promos / media: manager+ ; store_settings: owner only
drop policy if exists "Allow admin write access to products" on public.products;
drop policy if exists "Admins can write products" on public.products;
create policy "products_write_manager" on public.products for all to authenticated
  using (public.is_manager()) with check (public.is_manager());

drop policy if exists "Allow admin all access to promos" on public.promos;
create policy "promos_write_manager" on public.promos for all to authenticated
  using (public.is_manager()) with check (public.is_manager());

drop policy if exists "Allow admin all access to media_assets" on public.media_assets;
drop policy if exists "Admins can write media_assets" on public.media_assets;
create policy "media_write_manager" on public.media_assets for all to authenticated
  using (public.is_manager()) with check (public.is_manager());

drop policy if exists "Allow admin write access to settings" on public.store_settings;
drop policy if exists "Admins can write store_settings" on public.store_settings;
create policy "settings_write_owner" on public.store_settings for all to authenticated
  using (public.is_owner()) with check (public.is_owner());

drop policy if exists "Allow admin all access to notifications" on public.notifications;
create policy "notifications_write_manager" on public.notifications for all to authenticated
  using (public.is_manager()) with check (public.is_manager());


-- 2.5 Activity log: no more forged entries from anonymous sessions
drop policy if exists "Allow authenticated insert to activity_log" on public.activity_log;
create policy "activity_log_insert_nonanon" on public.activity_log for insert to authenticated
  with check (coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
              and length(detail) <= 500);


-- 2.6 Real audit log (written ONLY by triggers, readable by owner only)
create table if not exists public.audit_log (
  id          bigint generated always as identity primary key,
  at          timestamptz not null default now(),
  user_id     uuid,
  user_role   text,
  table_name  text not null,
  operation   text not null,
  record_id   text,
  old_data    jsonb,
  new_data    jsonb
);
alter table public.audit_log enable row level security;
drop policy if exists "audit_owner_read" on public.audit_log;
drop policy if exists "Admins can read audit_log" on public.audit_log;
create policy "audit_owner_read" on public.audit_log for select to authenticated
  using (public.is_owner());

create or replace function public.audit_row_change()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  rec jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
begin
  insert into public.audit_log(user_id, user_role, table_name, operation, record_id, old_data, new_data)
  values (
    auth.uid(),
    (select role from public.profiles where id = auth.uid()),
    tg_table_name, tg_op, rec ->> 'id',
    case when tg_op in ('UPDATE','DELETE') then to_jsonb(old) end,
    case when tg_op in ('INSERT','UPDATE') then to_jsonb(new) end
  );
  return coalesce(new, old);
end $$;

do $$
declare t text;
begin
  foreach t in array array['products','orders','promos','store_settings','profiles'] loop
    execute format('drop trigger if exists trg_audit_%1$s on public.%1$s', t);
    execute format(
      'create trigger trg_audit_%1$s after insert or update or delete on public.%1$s
       for each row execute function public.audit_row_change()', t);
  end loop;
end $$;


-- 2.7 Secrets table (Discord webhooks, Meta CAPI token): owner-only, never public
create table if not exists public.store_secrets (
  id                          text primary key default 'global_config',
  discord_webhook_url         text,
  discord_order_webhook       text,
  discord_sizing_webhook      text,
  discord_support_webhook     text,
  discord_fulfillment_webhook text,
  meta_capi_token             text,
  updated_at                  timestamptz default now()
);
alter table public.store_secrets enable row level security;
drop policy if exists "secrets_owner_all" on public.store_secrets;
create policy "secrets_owner_all" on public.store_secrets for all to authenticated
  using (public.is_owner()) with check (public.is_owner());

-- Move existing secret values out of the public store_settings row
insert into public.store_secrets (id, discord_webhook_url, discord_order_webhook,
  discord_sizing_webhook, discord_support_webhook, discord_fulfillment_webhook, meta_capi_token)
select 'global_config',
  notification_preferences ->> 'discordWebhookUrl',
  notification_preferences ->> 'discordOrderWebhook',
  notification_preferences ->> 'discordSizingWebhook',
  notification_preferences ->> 'discordSupportWebhook',
  notification_preferences ->> 'discordFulfillmentWebhook',
  analytics_settings ->> 'metaCapiToken'
from public.store_settings where id = 'global_config'
on conflict (id) do update set
  discord_webhook_url         = excluded.discord_webhook_url,
  discord_order_webhook       = excluded.discord_order_webhook,
  discord_sizing_webhook      = excluded.discord_sizing_webhook,
  discord_support_webhook     = excluded.discord_support_webhook,
  discord_fulfillment_webhook = excluded.discord_fulfillment_webhook,
  meta_capi_token             = excluded.meta_capi_token;

-- Strip the secrets from the public row
update public.store_settings set
  notification_preferences = coalesce(notification_preferences,'{}'::jsonb)
    - 'discordWebhookUrl' - 'discordOrderWebhook' - 'discordSizingWebhook'
    - 'discordSupportWebhook' - 'discordFulfillmentWebhook',
  analytics_settings = coalesce(analytics_settings,'{}'::jsonb) - 'metaCapiToken'
where id = 'global_config';


-- 2.8 Order status: add a real 'cancelled' status (replaces the CANCELLED hack)
alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders add constraint orders_status_check
  check (status in ('pending_payment','pending_b2b_approval','confirmed','processing',
                    'shipped','delivered','cancelled','refunded')) not valid;

update public.orders
set status = 'cancelled', tracking_number = null
where tracking_number = 'CANCELLED';


-- 2.9 Promo counter: respect max_uses, and no longer callable by anon role
create or replace function public.increment_promo_uses(promo_code text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  update public.promos
  set used_count = used_count + 1
  where code = promo_code and is_active = true
    and expires_at > now() and used_count < max_uses;
  return found;
end $$;
revoke execute on function public.increment_promo_uses(text) from anon, public;
grant  execute on function public.increment_promo_uses(text) to authenticated;
