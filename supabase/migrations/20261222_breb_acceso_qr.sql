-- Acceso limitado a la pantalla de recepción Bre-B.
create table if not exists breb_private.qr_accounts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  active boolean not null default true
);
revoke all on breb_private.qr_accounts from public, anon, authenticated;

create or replace function public.is_breb_qr_user()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from breb_private.qr_accounts q
    join auth.users u on u.id=q.user_id
    where q.user_id=auth.uid() and q.active and u.deleted_at is null and u.banned_until is null
  )
$$;
revoke all on function public.is_breb_qr_user() from public, anon;
grant execute on function public.is_breb_qr_user() to authenticated;

drop policy if exists breb_read on public.breb_notices;
create policy breb_read on public.breb_notices for select to authenticated
using (public.is_la_tuba_admin() or public.avena_staff_role()='caja' or public.is_breb_qr_user());

drop policy if exists breb_payments_receive on realtime.messages;
create policy breb_payments_receive on realtime.messages for select to authenticated
using (extension='broadcast' and realtime.topic()='breb-payments'
  and (public.is_la_tuba_admin() or public.avena_staff_role()='caja' or public.is_breb_qr_user()));

create or replace function public.claim_breb_verified_announcement()
returns table(id bigint, payer text, amount numeric) language plpgsql security definer set search_path = '' as $$
begin
  if not coalesce(public.is_la_tuba_admin() or public.avena_staff_role() = 'caja' or public.is_breb_qr_user(), false) then
    raise exception 'Acceso denegado' using errcode = '42501';
  end if;
  return query update public.breb_notices n set announced_at = clock_timestamp()
  where n.id = (
    select q.id from public.breb_notices q
    where q.bank_source is not null and q.announced_at is null
      and q.recorded_at >= now() - interval '10 minutes'
      and coalesce(q.operation_at, q.received_at) >= now() - interval '10 minutes'
    order by q.id limit 1 for update skip locked
  ) returning n.id, n.payer, n.amount;
end $$;

create or replace function public.request_breb_check()
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  destination text;
  secret text;
  issued_at bigint;
  nonce text;
begin
  if not coalesce(public.is_la_tuba_admin() or public.avena_staff_role() = 'caja' or public.is_breb_qr_user(), false) then
    raise exception 'Acceso denegado' using errcode = '42501';
  end if;

  select ingestion_key into secret from breb_private.inbox where singleton;
  if secret is null then return false; end if;

  -- Todas las cajas comparten la misma cadencia para evitar consultas simultáneas al buzón.
  update breb_private.check_connector
  set next_request_at = clock_timestamp() + interval '9 seconds'
  where singleton and next_request_at <= clock_timestamp()
  returning endpoint into destination;
  if destination is null then return false; end if;

  issued_at := floor(extract(epoch from clock_timestamp()));
  nonce := gen_random_uuid()::text;
  perform net.http_post(
    url := destination,
    body := jsonb_build_object(
      'at', issued_at, 'nonce', nonce,
      'proof', encode(extensions.hmac('breb:check:' || issued_at || ':' || nonce, secret, 'sha256'), 'hex')
    ),
    timeout_milliseconds := 25000
  );
  return true;
end $$;
notify pgrst, 'reload schema';
