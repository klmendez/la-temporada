begin;

-- Retira los productos de muestra del catálogo público y conserva su historial.
update public.catalog_items c
set available = false
from public.nonitas_catalog_keys k
where k.product_id = c.id
  and k.sku in ('set-arte', 'peluche-gigante', 'juego-mesa', 'kit-construccion');

-- Sustituye los fotogramas publicados por las imágenes de catálogo.
-- Una foto que ya haya cambiado desde el panel tiene prioridad.
update public.catalog_items c
set image_url = '/temporada/carta/' || fotos.archivo || '.webp'
from public.nonitas_catalog_keys k
cross join (values
  ('video-juegos-construccion', 'catalogo-bloques-construccion'),
  ('video-juguete-antiestres', 'catalogo-juguete-antiestres'),
  ('video-juguetes-hidrogel', 'catalogo-juguete-hidrogel'),
  ('video-kit-arte', 'catalogo-kit-arte'),
  ('video-kit-maquillaje', 'catalogo-kit-maquillaje'),
  ('video-peluche-perro', 'catalogo-perrito-interactivo')
) as fotos(sku, archivo)
where c.id = k.product_id and k.sku = fotos.sku
  and c.image_url = '/temporada/carta/' || fotos.sku || '.webp';

commit;
