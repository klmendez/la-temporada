alter table public.breb_notices add column if not exists rechecked_at timestamptz;
grant select (rechecked_at) on public.breb_notices to authenticated;

create or replace function public.ingest_verified_breb_notice(
  p_message_key text, p_transfer_key text, p_payer text, p_amount numeric,
  p_account_last4 text, p_received_at timestamptz, p_bank_source text,
  p_bank_reference text, p_operation_at timestamptz
) returns void language plpgsql security definer set search_path = '' as $$
declare inserted_id bigint;
declare rechecked_id bigint;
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
  -- El correo original debe ser el mismo y debe identificar el mismo abono.
  update public.breb_notices n
    set bank_source = p_bank_source, bank_reference = p_bank_reference,
        transfer_key = coalesce(n.transfer_key, p_transfer_key), rechecked_at = clock_timestamp(),
        account_last4 = coalesce(p_account_last4, n.account_last4), operation_at = p_operation_at,
        announced_at = coalesce(n.announced_at, n.recorded_at)
    where n.message_key = p_message_key and n.bank_source is null
      and n.amount = p_amount and lower(trim(n.payer)) = lower(trim(p_payer))
      and (n.transfer_key is null or p_transfer_key is null or n.transfer_key = p_transfer_key)
      and (p_transfer_key is null or not exists (
        select 1 from public.breb_notices other where other.transfer_key = p_transfer_key and other.id <> n.id
      ))
    returning n.id into rechecked_id;

  if rechecked_id is null then
    insert into public.breb_notices (
      message_key, transfer_key, payer, amount, account_last4, received_at,
      bank_source, bank_reference, operation_at
    ) values (
      p_message_key, p_transfer_key, trim(p_payer), p_amount, p_account_last4, p_received_at,
      p_bank_source, p_bank_reference, p_operation_at
    ) on conflict do nothing returning id into inserted_id;
  end if;

  if inserted_id is not null or rechecked_id is not null then
    begin
      perform realtime.send('{}'::jsonb, case when inserted_id is not null then 'payment' else 'history' end, 'breb-payments', true);
    exception when others then
      raise warning 'Bre-B: el aviso queda disponible por consulta (SQLSTATE %)', sqlstate;
    end;
  end if;
end $$;
revoke all on function public.ingest_verified_breb_notice(text,text,text,numeric,text,timestamptz,text,text,timestamptz) from public, anon, authenticated;
grant execute on function public.ingest_verified_breb_notice(text,text,text,numeric,text,timestamptz,text,text,timestamptz) to anon;

notify pgrst, 'reload schema';
