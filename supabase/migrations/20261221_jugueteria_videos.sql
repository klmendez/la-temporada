-- Juguetería de Navidad tomada de los videos de la tienda.
-- Retira los ejemplos con foto de stock que ahora tienen producto real y publica los nuevos.
-- Es idempotente: no duplica un sku que ya exista. Una instalación nueva ya los trae desde menu.ts.
begin;

update public.catalog_items c set available = false
from public.nonitas_catalog_keys k
where k.product_id = c.id and k.sku in ('set-arte', 'peluche-gigante', 'kit-construccion', 'juego-mesa');

do $jugueteria$
declare
  product jsonb;
  catalog_id uuid;
begin
  for product in select value from jsonb_array_elements('[{"sku":"peluche-gato-interactivo","name":"Gato de peluche interactivo","description":"Al prenderlo camina, canta y baila. Pelaje blanco y capa rosada de encaje.","category":"Juguetería","price":100000,"position":37,"imageUrl":"/temporada/carta/peluche-gato-interactivo.webp"},{"sku":"peluche-capibara-gigante","name":"Capibara de peluche gigante","description":"Grande y suave, para llevar a la cama o decorar el cuarto.","category":"Juguetería","price":80000,"position":38,"imageUrl":"/temporada/carta/peluche-capibara-gigante.webp"},{"sku":"peluche-vaca-rosada","name":"Vaquita de peluche rosada","description":"Suavecita para abrazar. También la tenemos en café.","category":"Juguetería","price":60000,"position":39,"imageUrl":"/temporada/carta/peluche-vaca-rosada.webp"},{"sku":"peluche-vaca-cafe","name":"Vaquita de peluche café","description":"Suavecita para abrazar. También la tenemos en rosado.","category":"Juguetería","price":60000,"position":40,"imageUrl":"/temporada/carta/peluche-vaca-cafe.webp"},{"sku":"peluche-stitch","name":"Peluche Stitch que respira","description":"Peluche que simula la respiración. Lo tenemos azul (Stitch) y rosado (Ángel).","category":"Juguetería","price":0,"position":41,"imageUrl":"/temporada/carta/peluche-stitch.webp"},{"sku":"perrito-paw-paw","name":"Perrito Paw Paw Puppy","description":"Perrito de peluche que camina, mueve la cola y hace sonidos.","category":"Juguetería","price":0,"position":42,"imageUrl":"/temporada/carta/perrito-paw-paw.webp"},{"sku":"kit-arte-maletin","name":"Kit de arte en maletín","description":"Trae colores, marcadores, pinceles, acuarelas y más.","category":"Juguetería","price":70000,"position":43,"imageUrl":"/temporada/carta/kit-arte-maletin.webp"},{"sku":"kit-maquillaje","name":"Kit de maquillaje infantil","description":"Desde $50.000.","category":"Juguetería","price":0,"position":44,"imageUrl":"/temporada/carta/kit-maquillaje.webp"},{"sku":"squishy-antiestres","name":"Squishy antiestrés","description":"Pequeños y grandes, desde $10.000 hasta $50.000 según el tamaño.","category":"Juguetería","price":0,"position":45,"imageUrl":"/temporada/carta/squishy-antiestres.webp"},{"sku":"bloques-construccion","name":"Bloques de construcción","description":"En tamaño pequeño, mediano y grande, desde $10.000.","category":"Juguetería","price":0,"position":46,"imageUrl":"/temporada/carta/bloques-construccion.webp"},{"sku":"pistola-hidrogel","name":"Pistola de hidrogel M416","description":"En tamaño pequeño, mediano y grande, desde $60.000 hasta $120.000.","category":"Juguetería","price":0,"position":47,"imageUrl":"/temporada/carta/pistola-hidrogel.webp"}]'::jsonb)
  loop
    continue when exists (select 1 from public.nonitas_catalog_keys where sku = product->>'sku');

    insert into public.catalog_items (name, description, category, item_type, price, image_url, available)
    values (product->>'name', product->>'description', product->>'category', 'carta',
            (product->>'price')::integer, product->>'imageUrl', true)
    returning id into catalog_id;

    insert into public.nonitas_catalog_keys (product_id, sku, position)
    values (catalog_id, product->>'sku', (product->>'position')::integer);

    update public.inventory_items set stock_tracked = false
    where id in (select inventory_item_id from public.catalog_inventory_requirements where catalog_item_id = catalog_id);
  end loop;
end
$jugueteria$;

notify pgrst, 'reload schema';
commit;
