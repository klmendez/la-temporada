-- Los productos de la carta inicial con precio pendiente se cotizan por WhatsApp.
create or replace function public.nonitas_catalog()
returns table(id uuid, sku text, name text, description text, category text, price integer, image_url text)
language sql stable security definer set search_path = '' as $$
  select c.id, coalesce(k.sku, c.id::text), c.name, c.description, c.category, c.price, c.image_url
  from public.public_catalog_items() c
  left join public.nonitas_catalog_keys k on k.product_id = c.id
  where c.available and (c.price > 0 or k.product_id is not null)
  order by k.position nulls last, c.category, c.name, c.id;
$$;
