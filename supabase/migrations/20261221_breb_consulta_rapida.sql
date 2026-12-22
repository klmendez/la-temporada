create extension if not exists pg_net with schema extensions;

create table if not exists breb_private.check_connector (
  singleton boolean primary key check (singleton),
  endpoint text not null check (endpoint ~ '^https://script\.google\.com/macros/s/[A-Za-z0-9_-]+/exec$'),
  next_request_at timestamptz not null default '-infinity'
);
revoke all on breb_private.check_connector from public, anon, authenticated;

create or replace function public.request_breb_check()
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  destination text;
  secret text;
  issued_at bigint;
  nonce text;
begin
  if not coalesce(public.is_la_tuba_admin() or public.avena_staff_role() = 'caja', false) then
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
revoke all on function public.request_breb_check() from public, anon, authenticated;
grant execute on function public.request_breb_check() to authenticated;

notify pgrst, 'reload schema';
