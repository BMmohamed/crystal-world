-- 002_order_rpcs.sql — verified WhatsApp checkout + customer self-service.
-- Every price comes from public.products; the client only sends ids, option labels and quantities.
-- Errors are raised with stable codes the API maps: invalid_item, out_of_stock, not_found, invalid_token, locked.

-- Prices a client item list against the live catalog. Returns the immutable snapshot array.
create or replace function public.price_order_items(p_items jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  it jsonb;
  prod public.products%rowtype;
  col jsonb;
  var jsonb;
  qty int;
  unit numeric;
  out jsonb := '[]'::jsonb;
  pid uuid;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0
     or jsonb_array_length(p_items) > 50 then
    raise exception 'invalid_item';
  end if;

  for it in select * from jsonb_array_elements(p_items) loop
    begin
      pid := (it->>'product_id')::uuid;
    exception when others then
      raise exception 'invalid_item';
    end;
    qty := coalesce((it->>'quantity')::int, 0);
    if qty < 1 or qty > 99 then raise exception 'invalid_item'; end if;

    select * into prod from public.products where id = pid and is_active;
    if not found then raise exception 'invalid_item'; end if;
    if not prod.in_stock then raise exception 'out_of_stock: %', prod.name_ar; end if;

    col := null;
    if nullif(it->>'color_name_ar', '') is not null then
      select c.value into col from jsonb_array_elements(prod.colors) as c(value) where c.value->>'name_ar' = it->>'color_name_ar' limit 1;
      if col is null then raise exception 'invalid_item'; end if;
      if coalesce((col->>'in_stock')::boolean, true) = false then raise exception 'out_of_stock: %', prod.name_ar; end if;
    elsif jsonb_array_length(prod.colors) > 0 then
      raise exception 'invalid_item';
    end if;

    var := null;
    if nullif(it->>'variant_label_ar', '') is not null then
      select v.value into var from jsonb_array_elements(prod.variants) as v(value) where v.value->>'label_ar' = it->>'variant_label_ar' limit 1;
      if var is null then raise exception 'invalid_item'; end if;
      if coalesce((var->>'in_stock')::boolean, true) = false then raise exception 'out_of_stock: %', prod.name_ar; end if;
    elsif jsonb_array_length(prod.variants) > 0 then
      raise exception 'invalid_item';
    end if;

    unit := coalesce((var->>'price_usd')::numeric, prod.base_price_usd);

    out := out || jsonb_build_array(jsonb_build_object(
      'product_id', prod.id,
      'slug', prod.slug,
      'sku', prod.sku,
      'name_ar', prod.name_ar,
      'name_en', prod.name_en,
      'image', prod.images[1],
      'color_name_ar', col->>'name_ar',
      'color_name_en', col->>'name_en',
      'variant_label_ar', var->>'label_ar',
      'variant_label_en', var->>'label_en',
      'unit_price_usd', unit,
      'quantity', qty,
      'line_total_usd', round(unit * qty, 2)
    ));
  end loop;
  return out;
end;
$$;

-- USD → SYP with a rate-adaptive step (≥5000 → 1,000 · ≥500 → 100 · else 10).
-- MUST stay identical to usdToSyp() / sypStep() in src/lib/currency.ts.
create or replace function public.syp_round(usd numeric, rate numeric)
returns numeric
language sql
immutable
set search_path = ''
as $$
  select round(usd * rate / s) * s
  from (select case when rate >= 5000 then 1000 when rate >= 500 then 100 else 10 end as s) step;
$$;

-- Public order shape: never the edit token, and once an order is delivered or cancelled
-- the street address and notes are blanked (governorate, items and status stay visible).
create or replace function public.order_public_json(o public.orders)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select case
    when o.status in ('delivered', 'cancelled')
      then (to_jsonb(o) - 'edit_token') || jsonb_build_object('address', '', 'notes', null, 'address_masked', true)
    else to_jsonb(o) - 'edit_token'
  end;
$$;

-- create_verified_order(payload) → { order, edit_token }
create or replace function public.create_verified_order(payload jsonb)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  snapshot jsonb;
  rate numeric;
  t_usd numeric;
  o public.orders%rowtype;
begin
  if length(trim(coalesce(payload->>'customer_name', ''))) < 2
     or length(trim(coalesce(payload->>'address', ''))) < 5
     or length(trim(coalesce(payload->>'governorate', ''))) < 2 then
    raise exception 'invalid_item';
  end if;

  snapshot := public.price_order_items(payload->'items');
  select usd_to_syp_rate into rate from public.store_settings where id = 1;
  select round(sum((x->>'line_total_usd')::numeric), 2) into t_usd from jsonb_array_elements(snapshot) x;

  insert into public.orders (customer_name, governorate, address, notes, items, display_currency, locale,
                             exchange_rate_snapshot, total_usd, total_syp)
  values (
    left(trim(payload->>'customer_name'), 80),
    left(trim(payload->>'governorate'), 40),
    left(trim(payload->>'address'), 300),
    nullif(left(trim(coalesce(payload->>'notes', '')), 500), ''),
    snapshot,
    case when payload->>'display_currency' = 'SYP' then 'SYP' else 'USD' end,
    case when payload->>'locale' = 'en' then 'en' else 'ar' end,
    rate,
    t_usd,
    public.syp_round(t_usd, rate)
  )
  returning * into o;

  return jsonb_build_object('order', public.order_public_json(o), 'edit_token', o.edit_token);
end;
$$;

create or replace function public.get_order_by_token(p_code text, p_token uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  o public.orders%rowtype;
begin
  select * into o from public.orders where invoice_code = p_code;
  if not found then raise exception 'not_found'; end if;
  if o.edit_token <> p_token then raise exception 'invalid_token'; end if;
  return public.order_public_json(o);
end;
$$;

-- Customer edit of a PENDING order (token-checked, row-locked). Re-prices the whole new item list
-- at the ORIGINAL locked exchange rate.
create or replace function public.update_pending_order(payload jsonb)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  o public.orders%rowtype;
  snapshot jsonb;
  t_usd numeric;
begin
  select * into o from public.orders where invoice_code = payload->>'invoice_code' for update;
  if not found then raise exception 'not_found'; end if;
  if o.edit_token::text <> coalesce(payload->>'edit_token', '') then raise exception 'invalid_token'; end if;
  if o.status <> 'pending' then raise exception 'locked'; end if;
  if length(trim(coalesce(payload->>'customer_name', ''))) < 2
     or length(trim(coalesce(payload->>'address', ''))) < 5
     or length(trim(coalesce(payload->>'governorate', ''))) < 2 then
    raise exception 'invalid_item';
  end if;

  -- Every line (kept or newly added) is re-priced from public.products; the rate stays the one
  -- locked at creation (o.exchange_rate_snapshot) and SYP uses the shared adaptive rounding.
  snapshot := public.price_order_items(payload->'items');
  select round(sum((x->>'line_total_usd')::numeric), 2) into t_usd from jsonb_array_elements(snapshot) x;

  update public.orders set
    customer_name = left(trim(payload->>'customer_name'), 80),
    governorate = left(trim(payload->>'governorate'), 40),
    address = left(trim(payload->>'address'), 300),
    notes = nullif(left(trim(coalesce(payload->>'notes', '')), 500), ''),
    items = snapshot,
    total_usd = t_usd,
    total_syp = public.syp_round(t_usd, o.exchange_rate_snapshot),
    updated_at = now(),
    customer_edited_at = now()
  where id = o.id and status = 'pending'
  returning * into o;

  return public.order_public_json(o);
end;
$$;

create or replace function public.cancel_pending_order(p_code text, p_token uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  o public.orders%rowtype;
begin
  select * into o from public.orders where invoice_code = p_code for update;
  if not found then raise exception 'not_found'; end if;
  if o.edit_token <> p_token then raise exception 'invalid_token'; end if;
  if o.status <> 'pending' then raise exception 'locked'; end if;
  update public.orders set status = 'cancelled' where id = o.id returning * into o;
  return public.order_public_json(o);
end;
$$;

-- Admin helper: cancel pending orders older than N days. Returns the number cancelled.
create or replace function public.cleanup_stale_pending_orders(p_days int default 7)
returns int
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  n int;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  update public.orders set status = 'cancelled'
  where status = 'pending' and created_at < now() - make_interval(days => greatest(p_days, 1));
  get diagnostics n = row_count;
  return n;
end;
$$;

-- Only these entry points are callable by anon/authenticated clients.
revoke all on function public.price_order_items(jsonb) from public, anon, authenticated;
grant execute on function public.create_verified_order(jsonb) to anon, authenticated;
grant execute on function public.get_order_by_token(text, uuid) to anon, authenticated;
grant execute on function public.update_pending_order(jsonb) to anon, authenticated;
grant execute on function public.cancel_pending_order(text, uuid) to anon, authenticated;
-- Functions are executable by PUBLIC by default: lock down the ones that are not public entry points.
revoke execute on function public.cleanup_stale_pending_orders(int) from public, anon;
revoke execute on function public.order_public_json(public.orders) from public, anon, authenticated;
revoke execute on function public.syp_round(numeric, numeric) from public, anon, authenticated;
grant execute on function public.cleanup_stale_pending_orders(int) to authenticated;
