alter table public.breb_notices
  add column if not exists bank_source text check (bank_source in ('nequi', 'bancolombia')),
  add column if not exists bank_reference text check (bank_reference ~ '^[a-zA-Z0-9-]{6,64}$'),
  add column if not exists operation_at timestamptz;

grant select (bank_source, bank_reference, operation_at) on public.breb_notices to authenticated;

create index if not exists breb_history_date_idx
  on public.breb_notices ((coalesce(operation_at, received_at)) desc, id desc);
create index if not exists breb_recent_verified_idx
  on public.breb_notices (recorded_at desc, id desc) where bank_source is not null;

-- Los avisos antiguos conservan su estado. Solo el conector autenticado aporta evidencia nueva.
create or replace function public.ingest_verified_breb_notice(
  p_message_key text, p_transfer_key text, p_payer text, p_amount numeric,
  p_account_last4 text, p_received_at timestamptz, p_bank_source text,
  p_bank_reference text, p_operation_at timestamptz
) returns void language plpgsql security definer set search_path = '' as $$
declare inserted_id bigint;
begin
  if not exists (
    select 1 from breb_private.inbox
    where ingestion_key = (current_setting('request.headers', true)::jsonb ->> 'x-breb-key')
  ) then
    raise exception 'Acceso denegado' using errcode = '42501';
  end if;
  if p_bank_source is null or p_bank_source not in ('nequi', 'bancolombia') then
    raise exception 'Entidad no admitida' using errcode = '22023';
  end if;
  insert into public.breb_notices (
    message_key, transfer_key, payer, amount, account_last4, received_at,
    bank_source, bank_reference, operation_at
  ) values (
    p_message_key, p_transfer_key, trim(p_payer), p_amount, p_account_last4, p_received_at,
    p_bank_source, p_bank_reference, p_operation_at
  ) on conflict do nothing returning id into inserted_id;

  if inserted_id is not null then
    -- El canal despierta a la caja. Los detalles llegan por la API protegida por RLS.
    begin
      perform realtime.send('{}'::jsonb, 'payment', 'breb-payments', true);
    exception when others then
      raise warning 'Bre-B: el aviso queda disponible por consulta (SQLSTATE %)', sqlstate;
    end;
  end if;
end $$;
revoke all on function public.ingest_verified_breb_notice(text,text,text,numeric,text,timestamptz,text,text,timestamptz) from public, anon, authenticated;
grant execute on function public.ingest_verified_breb_notice(text,text,text,numeric,text,timestamptz,text,text,timestamptz) to anon;

drop policy if exists breb_payments_receive on realtime.messages;
create policy breb_payments_receive on realtime.messages for select to authenticated
using (extension = 'broadcast' and realtime.topic() = 'breb-payments'
  and (public.is_la_tuba_admin() or public.avena_staff_role() = 'caja'));

create or replace function public.list_breb_payments(p_from timestamptz, p_until timestamptz, p_offset integer)
returns jsonb language sql stable set search_path = '' as $$
  with totals as (
    select count(*) as count, coalesce(sum(n.amount) filter (where n.bank_source is not null), 0) as total_verified
    from public.breb_notices n
    where (p_from is null or coalesce(n.operation_at, n.received_at) >= p_from)
      and (p_until is null or coalesce(n.operation_at, n.received_at) < p_until)
  ), page as (
    select n.id, n.payer, n.amount, n.account_last4, n.received_at,
      n.bank_source, n.bank_reference, n.operation_at, coalesce(n.operation_at, n.received_at) as payment_at
    from public.breb_notices n
    where (p_from is null or coalesce(n.operation_at, n.received_at) >= p_from)
      and (p_until is null or coalesce(n.operation_at, n.received_at) < p_until)
    order by payment_at desc, n.id desc offset greatest(p_offset, 0) limit 20
  )
  select jsonb_build_object('count', totals.count, 'totalVerified', totals.total_verified, 'rows',
    coalesce((select jsonb_agg(to_jsonb(page) order by page.payment_at desc, page.id desc) from page), '[]'::jsonb))
  from totals;
$$;
revoke all on function public.list_breb_payments(timestamptz,timestamptz,integer) from public, anon, authenticated;
grant execute on function public.list_breb_payments(timestamptz,timestamptz,integer) to authenticated;

-- La voz y el sonido automáticos se emiten una sola vez entre las cajas activas.
create or replace function public.claim_breb_verified_announcement()
returns table(id bigint, payer text, amount numeric) language plpgsql security definer set search_path = '' as $$
begin
  if not coalesce(public.is_la_tuba_admin() or public.avena_staff_role() = 'caja', false) then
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
revoke all on function public.claim_breb_verified_announcement() from public, anon, authenticated;
grant execute on function public.claim_breb_verified_announcement() to authenticated;

-- Una terminal antigua puede seguir leyendo sus avisos, sin reclamar los del nuevo canal.
create or replace function public.claim_breb_announcement(p_since timestamptz)
returns table(id bigint, payer text, amount numeric) language plpgsql security definer set search_path = '' as $$
begin
  if not coalesce(public.is_la_tuba_admin() or public.avena_staff_role() = 'caja', false) then
    raise exception 'Acceso denegado' using errcode = '42501';
  end if;
  return query update public.breb_notices n set announced_at = clock_timestamp()
  where n.id = (
    select q.id from public.breb_notices q
    where q.bank_source is null and q.announced_at is null
      and q.recorded_at >= greatest(p_since, now() - interval '10 minutes')
      and q.received_at >= now() - interval '10 minutes'
    order by q.id limit 1 for update skip locked
  ) returning n.id, n.payer, n.amount;
end $$;
revoke all on function public.claim_breb_announcement(timestamptz) from public, anon, authenticated;
grant execute on function public.claim_breb_announcement(timestamptz) to authenticated;

notify pgrst, 'reload schema';
