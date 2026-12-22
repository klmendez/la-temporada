import fs from 'node:fs';
import process from 'node:process';
import pg from 'pg';
import { products } from '../src/nonitas/menu.ts';

const localEnv = new URL('../.env', import.meta.url);
if (fs.existsSync(localEnv)) process.loadEnvFile(localEnv);

const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase() ?? '';
if (adminEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail)) {
  console.error('ADMIN_EMAIL debe ser un correo válido.');
  process.exit(1);
}

// El orden incluye dependencias que no coinciden con las fechas de los archivos.
const files = [
  '../supabase/schema.sql',
  '../supabase/operations.sql',
  '../supabase/migrations/20261111_pay_later.sql',
  '../supabase/migrations/20261111_order_total_guard.sql',
  '../supabase/migrations/20261114_catalog_images.sql',
  '../supabase/migrations/20261114_admin_statistics.sql',
  '../supabase/migrations/20261114_realtime_notifications.sql',
  '../supabase/migrations/20261121_unificar_productos.sql',
  '../supabase/migrations/20261121_crear_producto.sql',
  '../supabase/migrations/20261121_cinco_mesas.sql',
  '../supabase/migrations/20261121_buscar_contactos.sql',
  '../supabase/migrations/20261122_personal_historial.sql',
  '../supabase/migrations/20261122_crear_acceso.sql',
  '../supabase/migrations/20261122_turnos_mesas.sql',
  '../supabase/migrations/20261122_gestion_usuarios.sql',
  '../supabase/migrations/20261122_saludo_personal.sql',
  '../supabase/migrations/20261122_agregar_cuenta_mesa.sql',
  '../supabase/migrations/20261122_barrios_domicilio.sql',
  '../supabase/migrations/20261123_breb.sql',
  '../supabase/migrations/20261125_inventario_barras.sql',
  '../supabase/migrations/20261125_numeros_pedido.sql',
  '../supabase/migrations/20261125_configurar_presentaciones.sql',
  '../supabase/migrations/20261121_editar_inventario.sql',
  '../supabase/migrations/20261125_productos_unificados.sql',
  '../supabase/migrations/20261125_sabores_presentaciones.sql',
  '../supabase/migrations/20261218_nonitas.sql',
  '../supabase/migrations/20261218_admin_operations.sql',
  '../supabase/migrations/20261218_table_layout.sql',
  '../supabase/migrations/20261219_mejoras_operacion.sql',
  '../supabase/migrations/20261219_reconocer_cliente.sql',
  '../supabase/migrations/20261221_catalogo_precios_pendientes.sql',
  '../supabase/migrations/20261221_breb_pagos.sql',
  '../supabase/migrations/20261221_breb_cotejar_avisos.sql',
  '../supabase/migrations/20261221_breb_consulta_rapida.sql',
  '../supabase/migrations/20261222_breb_acceso_qr.sql',
  '../supabase/migrations/20261222_breb_push.sql',
];
const schema = files.map((file) => {
  const source = fs.readFileSync(new URL(file, import.meta.url), 'utf8');
  return `-- ${file.slice(3)}\n${source.replace(/^(?:begin|commit);[ \t]*$/gim, '').trim()}`;
}).join('\n\n');

function sqlString(value) {
  return `'${value.replaceAll("'", "''")}'`;
}

const seed = products.map(({ name, description, category, price, imageUrl, photo }, position) => ({
  name, description, category, price, imageUrl: imageUrl ?? `/temporada/carta/${photo}.webp`, photo, position,
}));
const sql = `begin;
set local standard_conforming_strings = on;

-- Evita dos instalaciones a la vez y protege una instalación existente.
select pg_advisory_xact_lock(hashtextextended('la-temporada:db:setup', 0));
do $install$
begin
  if exists (
    select 1 from pg_catalog.pg_tables
    where schemaname = 'public'
    and tablename in ('app_settings', 'catalog_items', 'inventory_items', 'orders', 'contacts', 'admin_emails', 'reviews', 'nonitas_catalog_keys')
  ) then
    raise exception 'Esta base ya tiene tablas de la aplicación. Usa una migración para actualizarla.';
  end if;
end
$install$;

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

${schema}

do $catalog$
declare
  product jsonb;
  catalog_id uuid;
begin
  for product in select value from jsonb_array_elements(${sqlString(JSON.stringify(seed))}::jsonb)
  loop
    insert into public.catalog_items (name, description, category, item_type, price, image_url, available)
    values (product->>'name', product->>'description', product->>'category', 'carta',
            (product->>'price')::integer, product->>'imageUrl', true)
    returning id into catalog_id;

    insert into public.nonitas_catalog_keys (product_id, sku, position)
    values (catalog_id, product->>'photo', (product->>'position')::integer);

    update public.inventory_items set stock_tracked = false
    where id in (select inventory_item_id from public.catalog_inventory_requirements where catalog_item_id = catalog_id);
  end loop;

  if (select count(*) from public.nonitas_catalog()) <> ${seed.length} then
    raise exception 'No se pudo publicar toda la carta inicial.';
  end if;
end
$catalog$;

${adminEmail ? `insert into public.admin_emails (email) values (${sqlString(adminEmail)});` : ''}

notify pgrst, 'reload schema';
commit;
`;

if (process.argv[2] === '--sql') {
  if (!process.argv[3]) {
    console.error('Indica el archivo de salida después de --sql.');
    process.exit(1);
  }
  fs.writeFileSync(process.argv[3], sql, { flag: 'wx' });
  console.log(`SQL de instalación guardado en ${process.argv[3]}.`);
  process.exit(0);
}

const project = /^https:\/\/([a-z0-9]{20})\.supabase\.co$/.exec(process.env.VITE_SUPABASE_URL?.trim() ?? '')?.[1];
if (!project) {
  console.error('Configura VITE_SUPABASE_URL en .env con la URL del proyecto Supabase de La Temporada.');
  process.exit(1);
}
const connectionString = process.env.SUPABASE_DB_URL?.trim();
let connection;
try { connection = new URL(connectionString); } catch { /* Validate without printing secrets. */ }
const pooler = /^aws-\d+-[a-z0-9-]+\.pooler\.supabase\.com$/.test(connection?.hostname ?? '')
  && connection.username === `postgres.${project}`;
const direct = connection?.hostname === `db.${project}.supabase.co`
  && connection.username === 'postgres';
if (connection?.protocol !== 'postgresql:' || !(pooler || direct)
    || (connection.port && connection.port !== '5432') || connection.pathname !== '/postgres' || !connection.password
    || /YOUR-DATABASE-PASSWORD/i.test(connection.password)) {
  console.error('Configura SUPABASE_DB_URL para el proyecto Supabase de La Temporada.');
  process.exit(1);
}
for (const key of [...connection.searchParams.keys()]) {
  if (key.startsWith('ssl')) connection.searchParams.delete(key);
}

const client = new pg.Client({
  connectionString: connection.toString(),
  ssl: {
    ca: fs.readFileSync(new URL('../supabase/prod-ca-2021.crt', import.meta.url), 'utf8'),
    rejectUnauthorized: true,
  },
  connectionTimeoutMillis: 15000,
});

try {
  await client.connect();
  await client.query(sql);
  console.log(`Esquema aplicado. Productos publicados: ${seed.length}.`);
  if (adminEmail) {
    const { rows: [{ ready }] } = await client.query(`
      select exists (
        select 1 from auth.users where lower(email) = $1
        and email_confirmed_at is not null
      ) as ready
    `, [adminEmail]);
    console.log(`Cuenta administradora verificada en Supabase Auth: ${ready ? 'sí' : 'pendiente'}.`);
  } else {
    console.warn('Sin ADMIN_EMAIL en .env. Falta registrar el correo administrador en admin_emails.');
  }
} catch (error) {
  await client.query('rollback').catch(() => {});
  console.error(`Error de Supabase: ${error.message}`);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}
