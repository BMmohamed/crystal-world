-- 004_backup.sql — support for admin Backup & Restore.
-- After restoring orders, move the CRY- invoice sequence past the highest restored number so
-- new orders never collide. Callable only by the service role (the admin restore endpoint).
create or replace function public.sync_invoice_sequence()
returns bigint
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  top bigint;
begin
  select coalesce(max(substring(invoice_code from 5)::bigint), 1000) into top
  from public.orders where invoice_code ~ '^CRY-[0-9]+$';
  -- Never move the sequence backwards.
  select greatest(top, (select last_value from public.crystal_invoice_seq)) into top;
  perform setval('public.crystal_invoice_seq', top, true);
  return top;
end;
$$;

revoke execute on function public.sync_invoice_sequence() from public, anon, authenticated;
grant execute on function public.sync_invoice_sequence() to service_role;
