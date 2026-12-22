# La Temporada · portal de pedidos

Tienda pública, catálogo, pedido por WhatsApp y panel administrativo de La Temporada. Se armó copiando el portal de Nonitas Panda según `GUIA_REPLICAR.md`, con los colores, productos y datos de La Temporada.

## Probarlo en el equipo

```
npm run dev       # desarrollo
npm run build     # versión compilada en dist/
npx vite preview  # sirve dist/ (compruebe siempre esta versión antes de publicar)
```

La tienda usa el catálogo de respaldo (`src/nonitas/menu.ts`) y prepara el pedido por WhatsApp cuando falta `.env` o el proyecto configurado todavía no tiene el esquema inicial de la tienda.

## Conectar Supabase de La Temporada

1. Copia `.env.example` a `.env`. La URL ya apunta al proyecto `ghmjzmbgpcdztkyimhsu`. Completa `VITE_SUPABASE_PUBLISHABLE_KEY` con la clave `sb_publishable_…` y `ADMIN_EMAIL` con el correo que usará el panel.
2. Para una base vacía, copia la URI de **Connect → Session pooler** en `SUPABASE_DB_URL`, completa la contraseña en `.env` y ejecuta `npm run db:setup`. El instalador crea el esquema y carga la carta en una transacción.
3. Si vas a usar **SQL Editor**, ejecuta `node scripts/apply-supabase-schema.mjs --sql instalar-la-temporada.sql` y pega el contenido del archivo en una consulta nueva del proyecto. El SQL se genera con el `ADMIN_EMAIL` de `.env`. Elige este método o el del paso anterior para la instalación inicial.
4. En **Authentication → Users** crea o confirma el usuario de la tienda con el mismo `ADMIN_EMAIL`. Configura las redirecciones de Auth según la sección 8.1 de `GUIA_REPLICAR.md` y prueba el acceso en `/admin/`.

La carta conectada muestra los productos con precio por confirmar. Un pedido que incluye alguno de ellos se prepara por WhatsApp. Los pedidos con todos los precios definidos se guardan en Supabase antes de preparar el mensaje.

## Qué cambia respecto a Nonitas

- **Colores** (`src/nonitas/nonitas.css` y `admin.css`): crema `#fffbf0`, rojo de marca `#c1121f`, rojo de acento `#e63946`, amarillo `#f5c518`, foco azul `#1d4ed8`. Todos los pares de la sección 3.3 de la guía cumplen WCAG AA, incluido el borde de los campos (4.0:1).
- **Tipografía**: Nunito para texto y títulos. La web anterior usaba Montserrat; para usarla, agregue `montserrat.woff2` en `static/temporada/` y cambie `--display` en `src/nonitas/base.css`.
- **Productos**: Navidad (12 gorros), camisetas de Colombia con talla, trofeos y figuras, banderas, accesorios de hincha, Día de la Madre y Juguetería. Las tallas están en `src/nonitas/options.ts`.
- **Precio por confirmar**: un producto con `price: 0` se muestra como «Precio por confirmar»; el pedido avisa lo pendiente y el mensaje de WhatsApp pide confirmar precios.
- **Fotos**: las camisetas y los gorros usan fotos reales recortadas en `static/temporada/carta/`. El resto usa fotos de ejemplo de Unsplash, como la web anterior, hasta tener fotos propias.
- **Temporadas** (`src/nonitas/seasons.ts`): el inicio destaca la temporada vigente según la fecha, o la próxima si no hay ninguna, y lista las demás. Cada temporada agrupa categorías del catálogo: Navidad (1 nov – 25 dic: Navidad y Juguetería), Temporada escolar (26 dic – 28/29 feb: categoría «Temporada escolar»), Día de la Madre (1 abr – 31 may) y Hinchas de Colombia (todo el año: camisetas, banderas, accesorios y trofeos). El catálogo se filtra con `#catalogo/<temporada>` y salta a una categoría con `#catalogo/<temporada>/<categoría>`. Para ver otra fecha en desarrollo: `?fecha=2027-01-10`.
- **Contacto**: WhatsApp 313 570 7125 y horario de lunes a sábado de 9 a. m. a 7 p. m. No hay dirección, redes ni barrios publicados, así que no aparecen.

## Pendientes

1. **Precios de los 12 gorros de Navidad** (`src/nonitas/menu.ts`).
2. **Fotos propias** de los productos que hoy usan fotos de ejemplo. Nombre del archivo = `photo` del producto, en `static/temporada/carta/`.
3. **Ciudad, barrios y tarifas de domicilio** (`src/data/barrios.ts` y `supabase/migrations/20261122_barrios_domicilio.sql`). Mientras tanto, todo domicilio queda «por confirmar».
4. **Redes y dirección**, si existen (`src/data/constants.ts` y la pantalla Contacto en `src/nonitas/Nonitas.tsx`).
5. **Productos de la temporada escolar**: créalos en el panel con la categoría «Temporada escolar». Mientras no haya, el inicio la anuncia y ofrece WhatsApp. Una foto de portada propia por temporada va en `static/temporada/<nombre>-600.webp` y `-1200.webp` (campo `cover` en `seasons.ts`).
6. **Publicación** (sección 9) con un repositorio nuevo, las variables `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` en GitHub y Pages con GitHub Actions.

El panel se conserva tal cual viene de Nonitas (pedidos, caja, inventario, clientes y reseñas). Algunos nombres internos (`nonitas_*`, `la_tuba`, `avena`) vienen de proyectos anteriores y funcionan sin cambios.
