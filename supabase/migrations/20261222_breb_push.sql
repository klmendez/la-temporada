create table if not exists breb_private.push_config (
  singleton boolean primary key check (singleton),
  public_key text not null,
  private_key text not null
);
create table if not exists breb_private.push_devices (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null unique references auth.sessions(id) on delete cascade,
  endpoint text not null unique check (length(endpoint) <= 2048 and endpoint ~
    '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com)/[A-Za-z0-9_?&=%./:+~-]+$'),
  qr boolean not null,
  last_test timestamptz
);
create table if not exists breb_private.push_jobs (
  id bigint generated always as identity primary key,
  device_id uuid not null references breb_private.push_devices(id) on delete cascade,
  notice_id bigint references public.breb_notices(id) on delete cascade,
  created_at timestamptz not null default now(),
  next_try timestamptz not null default now(),
  accepted boolean not null default false,
  received boolean not null default false,
  unique (device_id, notice_id)
);
revoke all on breb_private.push_config, breb_private.push_devices, breb_private.push_jobs from public,anon,authenticated;

create or replace view breb_private.active_push_devices as
 select d.* from breb_private.push_devices d
 join auth.sessions s on s.id=d.session_id join auth.users u on u.id=s.user_id
 where (s.not_after is null or s.not_after > now()) and u.deleted_at is null
 and (u.banned_until is null or u.banned_until < now()) and u.email_confirmed_at is not null
 and (exists(select 1 from public.admin_emails a where a.email=lower(u.email))
   or exists(select 1 from public.staff_accounts a where a.email=lower(u.email) and a.role='caja' and a.active)
   or exists(select 1 from breb_private.qr_accounts a where a.user_id=u.id and a.active));
revoke all on breb_private.active_push_devices from public,anon,authenticated;

create or replace function public.breb_push_key() returns text
language sql stable security definer set search_path='' as $$
 select public_key from breb_private.push_config where
 public.is_la_tuba_admin() or public.avena_staff_role()='caja' or public.is_breb_qr_user()
$$;
create or replace function public.register_breb_push(p_endpoint text, p_qr boolean, p_test boolean default false)
returns void language plpgsql security definer set search_path='' as $$
declare sid uuid := (auth.jwt()->>'session_id')::uuid; device uuid;
begin
 if public.breb_push_key() is null or not exists(select 1 from auth.sessions where id=sid and user_id=auth.uid()) then
   raise exception 'Acceso denegado' using errcode='42501';
 end if;
 delete from breb_private.push_devices where session_id=sid and endpoint<>p_endpoint;
 insert into breb_private.push_devices(session_id,endpoint,qr) values(sid,p_endpoint,p_qr)
 on conflict(endpoint) do update set session_id=excluded.session_id,qr=excluded.qr returning id into device;
 if p_test then
   update breb_private.push_devices set last_test=now() where id=device and (last_test is null or last_test < now()-interval '30 seconds');
   if found then
     -- Da tiempo para bloquear la pantalla. La prueba se programa en el servidor.
     insert into breb_private.push_jobs(device_id,next_try) values(device,now()+interval '12 seconds');
   elsif not exists (select 1 from breb_private.push_jobs where device_id=device and notice_id is null and not received) then
     raise exception 'Espera 30 segundos entre pruebas' using errcode='PT429';
   end if;
 end if;
end $$;

create or replace function breb_private.queue_push() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 insert into breb_private.push_jobs(device_id,notice_id)
 select id,new.id from breb_private.active_push_devices on conflict do nothing;
 return new;
end $$;
drop trigger if exists breb_push_verified on public.breb_notices;
create trigger breb_push_verified after insert on public.breb_notices for each row
 when (new.bank_source in ('nequi','bancolombia') and new.rechecked_at is null
 and coalesce(new.operation_at,new.received_at) between now()-interval '10 minutes' and now()+interval '1 minute')
 execute function breb_private.queue_push();

create or replace function breb_private.check_push_connector() returns void
language plpgsql stable security definer set search_path='' as $$
begin
 if not exists(select 1 from breb_private.inbox where ingestion_key=current_setting('request.headers',true)::jsonb->>'x-breb-key') then
   raise exception 'Acceso denegado' using errcode='42501';
 end if;
end $$;
create or replace function public.claim_breb_push() returns jsonb
language plpgsql security definer set search_path='' as $$
declare deliveries jsonb;
begin
 perform breb_private.check_push_connector();
 delete from breb_private.push_jobs where created_at < now()-interval '10 minutes';
 with batch as (
   select j.id,d.endpoint from breb_private.push_jobs j join breb_private.active_push_devices d on d.id=j.device_id
   where j.next_try<=now() and not j.received order by j.id limit 64 for update of j skip locked
 ), leased as (
   update breb_private.push_jobs j set next_try=now()+interval '55 seconds' from batch b where j.id=b.id returning j.id,b.endpoint
 ), grouped as (
   select endpoint,array_agg(id) as ids from leased group by endpoint
 ) select jsonb_agg(to_jsonb(g)) into deliveries from grouped g;
 if deliveries is null then return '{}'::jsonb; end if;
 return (select jsonb_build_object('deliveries',deliveries,'publicKey',public_key,'privateKey',private_key) from breb_private.push_config);
end $$;
create or replace function public.finish_breb_push(p_results jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare item jsonb;
begin
 perform breb_private.check_push_connector();
 for item in select value from jsonb_array_elements(p_results) loop
   if (item->>'status')::int in (404,410) then
     delete from breb_private.push_devices where endpoint=item->>'endpoint';
   elsif (item->>'status')::int between 200 and 299 then
     update breb_private.push_jobs set accepted=true,next_try=now()+interval '2 minutes' where id in (select value::bigint from jsonb_array_elements_text(item->'ids'));
   end if;
 end loop;
end $$;

-- El endpoint es una capacidad privada del navegador. Solo devuelve identificadores y el tipo de aviso.
drop function if exists public.read_breb_push(text);
create function public.read_breb_push(p_endpoint text)
returns table(ticket text, payment boolean, qr boolean, notice text)
language sql stable security definer set search_path='' as $$
 select j.id::text,j.notice_id is not null,d.qr,j.notice_id::text
 from breb_private.push_jobs j join breb_private.active_push_devices d on j.device_id=d.id
 where d.endpoint=p_endpoint and not j.received and j.created_at>=now()-interval '10 minutes'
 and (j.notice_id is not null or j.created_at<=now()-interval '12 seconds') order by j.id
$$;
create or replace function public.ack_breb_push(p_endpoint text,p_tickets bigint[]) returns void
language sql security definer set search_path='' as $$
 update breb_private.push_jobs j set received=true from breb_private.push_devices d
 where j.device_id=d.id and d.endpoint=p_endpoint and j.id=any(p_tickets)
$$;
create or replace function public.renew_breb_push(p_old text,p_new text) returns void
language sql security definer set search_path='' as $$
 update breb_private.push_devices d set endpoint=p_new where d.endpoint=p_old
 and exists(select 1 from breb_private.active_push_devices a where a.id=d.id)
$$;
revoke all on function public.renew_breb_push(text,text) from public,anon,authenticated;
grant execute on function public.renew_breb_push(text,text) to anon;
revoke all on function public.breb_push_key(),public.register_breb_push(text,boolean,boolean),public.claim_breb_push(),public.finish_breb_push(jsonb),public.read_breb_push(text),public.ack_breb_push(text,bigint[]) from public,anon,authenticated;
grant execute on function public.breb_push_key(),public.register_breb_push(text,boolean,boolean) to authenticated;
grant execute on function public.claim_breb_push(),public.finish_breb_push(jsonb),public.read_breb_push(text),public.ack_breb_push(text,bigint[]) to anon;
notify pgrst,'reload schema';
