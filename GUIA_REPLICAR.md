# Guía técnica para replicar el portal de Nonitas Panda

Esta guía explica cómo crear otro portal igual a este: tienda pública, carta, pedido por WhatsApp y panel administrativo, con otra marca, otros colores, otros productos y otros datos. Describe el código tal como está en `main` (diciembre de 2026). Cada valor viene del proyecto; cuando cambies uno, cambia también los que dependen de él.

**Cómo usarla.** La sección 1 es la lista de trabajo. Las secciones 2 a 9 explican por qué cada pieza es como es y qué no se debe romper. La sección 10 dice cómo comprobar el resultado antes de publicar.

---

## 0. Qué se copia y qué cambia

| Se conserva tal cual | Cambia en cada portal |
|---|---|
| Estructura React, rutas, carga separada de tienda y panel | Nombre, logo, textos, dominio |
| Técnicas de accesibilidad, foco, diálogos, áreas táctiles | Paleta de colores (con las reglas de contraste de la sección 3) |
| Comportamiento en celular: zonas seguras, barras fijas, teclado | Productos, categorías, opciones y precios |
| Movimiento y su versión reducida | Fotos, burbujas de acceso, fuentes si se desea |
| Seguridad de la base: funciones `security definer`, límites, pistas | Barrios y tarifas, ubicaciones, redes, WhatsApp |
| Panel administrativo completo | Proyecto de Supabase, correo administrador |

**Pila.** React 19 + TypeScript 5.9, Vite 7, react-router-dom 7 (solo en el panel), Tailwind v4 (solo en el panel, a través de `src/index.css`), Supabase (base, autenticación y tiempo real), `lucide-react` y `react-icons` para íconos. Sin librerías de animación ni de gráficos. Publicación en GitHub Pages.

---

## 1. Lista de trabajo para un portal nuevo

Haz los pasos en orden. Marca cada uno al terminar.

### 1.1 Copia y limpieza
1. Copia el repositorio sin `node_modules`, `dist`, `.env` ni la carpeta `.git`. Crea un repositorio nuevo.
2. Renombra la carpeta `src/nonitas/` solo si quieres; si lo haces, actualiza los `import` de `src/main.tsx`. Si mueves `src/components/admin/`, actualiza `@source "./components/admin"` en `src/index.css`: Tailwind solo analiza esa carpeta y, sin ella, el panel pierde sus utilidades al compilar.
3. Cambia `name` en `package.json`.

### 1.2 Marca y contacto
Busca cada valor con `grep -rn "<valor>" src index.html scripts .github` y reemplázalo:

| Qué | Dónde está hoy |
|---|---|
| Nombre «Nonitas Panda» | `index.html`, `src/nonitas/Nonitas.tsx`, `src/nonitas/Checkout.tsx`, `src/components/AdminAuth.tsx`, `src/components/admin/AdminLayout.tsx` (títulos de pestaña), `AdminHome.tsx`, `SaleTicket.tsx`, `OrderMessages.tsx`, `CashSplit.tsx`, `src/lib/whatsappTemplates.ts`, `src/services/whatsappNotificationService.ts`, `src/data/constants.ts`, `src/pages/Resenas.tsx` |
| WhatsApp del negocio `573178088786` | `src/nonitas/Nonitas.tsx` (`whatsapp`), `index.html` (`<noscript>`), `src/data/constants.ts` (`WHATSAPP_PHONE`) |
| Instagram y TikTok | `src/nonitas/Nonitas.tsx` (`instagram`, `tiktok`), `src/data/constants.ts` |
| Ubicaciones | `locations` en `src/nonitas/Nonitas.tsx` y la ciudad en la URL de Google Maps (`…, Popayán, Cauca`) |
| Dirección del negocio | `BUSINESS_ADDRESS` en `src/data/constants.ts` |
| Textos de portada | `Home()` en `src/nonitas/Nonitas.tsx` |
| Descripción para buscadores | `<meta name="description">` y `<title>` en `index.html` |
| Color de la barra del navegador | `<meta name="theme-color">` en `index.html` (igual a `--paper`) |
| Crédito de Akora | `src/components/AkoraCredit.tsx`: mensaje de WhatsApp («Venimos desde el sitio web de Nonitas Panda…») |

### 1.3 Imágenes y fuentes (`static/`)
Vite publica la carpeta `static/` (no `public/`), por `publicDir: 'static'` en `vite.config.ts`.

| Archivo | Formato y medida | Uso |
|---|---|---|
| `static/nonitas/logo.webp` | WebP, fondo blanco o transparente, ~130×169 | Ícono, cabecera, pantalla de bienvenida (se usa `mix-blend-mode: multiply`) |
| `static/nonitas/portada-600.webp`, `portada-1200.webp` | WebP 5:4 (600×480 y 1200×960) | Foto del inicio, con `srcset` |
| `static/nonitas/accesos/{carta,pedido,redes,ubicacion,resenas}.webp` | WebP cuadrado 288×288 | Burbujas del inicio |
| `static/nonitas/carta/<sku>.webp` y `static/nonitas/<sku>.webp` | WebP proporción 20:17, fondo transparente | Foto de cada producto; el nombre del archivo es el `sku` |
| `static/nonitas/ingredientes.webp` | Sprite de 5×5 círculos | Toppings en las opciones (`background-size: 500% 500%`) |
| `static/nonitas/nunito.woff2`, `baloo-2.woff2` | Fuentes variables | Texto y títulos; conserva sus licencias |
| `static/audio/notificacion-pedido.mp3` | MP3 corto | Aviso de pedido nuevo en el panel |

Si cambias la carpeta `nonitas/` por otra, actualiza todas las rutas (`grep -rn "nonitas/" src index.html`) y las `@font-face` de `src/nonitas/base.css`.

Las rutas de imagen siempre pasan por `sitePath()` o `imageUrl()` (`src/lib/sitePath.ts`) para que funcionen en una subcarpeta de GitHub Pages. Nunca escribas `src="/algo"` directamente en el JSX de una vista.

### 1.4 Colores
Sigue la sección 3. Resumen: cambia las variables de `:root` en `src/nonitas/nonitas.css` y de `.nonitas-admin` en `src/nonitas/admin.css`, y después reemplaza los colores fijos que la sección 3.4 enumera.

### 1.5 Productos
Sigue la sección 6. Resumen: carta de respaldo en `src/nonitas/menu.ts`, opciones por producto en `src/nonitas/options.ts`, productos reales en la tabla `catalog_items` de Supabase y lista inicial en `scripts/apply-supabase-schema.mjs`.

### 1.6 Barrios y domicilios
Reemplaza `src/data/barrios.ts` (`{ id, name, price }`, `price: null` = «por confirmar») y la carga de `delivery_zones` del script de instalación. Conserva una zona llamada «Otro barrio (por confirmar)» solo si la usas en el panel; la tienda la oculta porque ya ofrece «Es otro barrio».

### 1.7 Supabase
Sigue la sección 8. Configura la URL y la clave publicable del proyecto en `.env`, instala el esquema y configura la cuenta administradora y las direcciones de Supabase Auth.

### 1.8 Claves del almacenamiento local
Cambia el prefijo para que dos portales en el mismo dominio no compartan datos:

| Clave | Archivo |
|---|---|
| `nonitas-order-v1` (carrito) | `src/nonitas/cart.ts` |
| `nonitas-prepared-order-` | `src/nonitas/checkoutData.ts` |
| `nonitas-contact-` (solo limpieza de versiones viejas; en un portal nuevo se puede quitar `clearStoredContacts`) | `src/nonitas/checkoutData.ts` |
| `nonitas-checkout` (identidad del envío) | `src/nonitas/Checkout.tsx` |
| `nonitas-voz-pedidos`, `avena-sidebar-compact`, `avena-breb-voice` | panel |

### 1.9 Publicación
Sigue la sección 9.

---

## 2. Arquitectura

### 2.1 Una sola página, dos aplicaciones
`index.html` carga `src/main.tsx`. Este decide por la ruta:

```tsx
const isAdmin = /^admin(?:\/|$)/.test(appPath)
// Una carga por aplicación: con ambas en la misma función, Vite solo enlaza los estilos de una al compilar.
const App = isAdmin ? lazy(() => import('./nonitas/AdminApp')) : lazy(() => import('./nonitas/Tienda'))
```

**Regla obligatoria:** dos `lazy()` separados. Con un solo `lazy(() => isAdmin ? import(a) : import(b))`, la versión compilada pierde los estilos de una de las dos aplicaciones (en desarrollo se ve bien, por eso el fallo pasa inadvertido).

- `src/nonitas/Tienda.tsx` importa solo los CSS de la tienda: `nonitas.css`, `catalog.css`, `purchase.css`, `checkout.css`.
- `src/nonitas/AdminApp.tsx` importa `src/index.css` (Tailwind) y `admin.css`, y crea el enrutador.
- `src/nonitas/base.css` lo cargan las dos: fuentes, `--display`, `--safe`, `--bottom`, `--credit` y el crédito de Akora. **No pongas reglas sobre etiquetas (`button`, `h1`…) en `base.css`**: los estilos globales de la tienda arruinaban el panel cuando se compartían.

### 2.2 Navegación de la tienda
La tienda no usa enrutador: cada pantalla es un ancla (`#inicio`, `#carta`, `#pedido`, `#finalizar`, `#ubicacion`, `#redes`, `#resenas`). `currentScreen()` lee `location.hash` y un `hashchange` actualiza el estado. Ventajas: funciona en GitHub Pages sin redirecciones, el botón «atrás» del celular funciona y no hay que precargar rutas.

Al cambiar de pantalla (`useLayoutEffect` en `Nonitas.tsx`):
1. Cambia `document.title` a «Pantalla | Marca».
2. Vuelve arriba, salvo en la carta, que recuerda su posición (`menuPosition`).
3. Mueve el foco a `<main tabIndex={-1}>` con `preventScroll`, para que un lector de pantalla anuncie la vista nueva.

### 2.3 Navegación del panel
`createBrowserRouter` con `basename: import.meta.env.BASE_URL`. Rutas: `/admin` (secciones por `?seccion=`) y `/admin/pedido/:id`. Los filtros viven en la URL (`useViewParams`) para que «atrás» los conserve. `useBlocker` + `useUnsavedChanges` piden confirmación solo al cambiar de sección con cambios sin guardar.

### 2.4 Carpetas

```
index.html              pantalla de bienvenida, fuentes precargadas, viewport
static/                 archivos públicos (imágenes, fuentes, audio)
src/main.tsx            elige tienda o panel
src/nonitas/            tienda + CSS de tienda y panel (base, nonitas, catalog, purchase, checkout, admin)
src/components/admin/   panel; ui/ tiene los controles reutilizables
src/lib/                utilidades (sitePath, supabase, formatos, WhatsApp)
src/data/barrios.ts     barrios de respaldo
supabase/               esquema y migraciones
scripts/                instalación de la base y preparación de Pages
```

---

## 3. Sistema visual y colores

### 3.1 Variables de la tienda (`src/nonitas/nonitas.css`, `:root`)

| Variable | Valor actual | Uso |
|---|---|---|
| `--paper` | `#fffaf7` | Fondo general |
| `--ink` | `#40212e` | Texto |
| `--muted` | `#73545f` | Texto secundario |
| `--berry` | `#b61853` | Color de marca: botones, enlaces, precios, foco de selección |
| `--pink` | `#d62564` | Acento decorativo y texto grande (título «para sonreír») |
| `--blush` | `#ffe5ed` | Fondos suaves: botones secundarios, selección, íconos |
| `--line` | `#f0dce2` | Separadores |
| `--gap` | `clamp(.75rem, 1.6vw, 1.25rem)` | Espacio entre bloques |
| `--pad` | `clamp(.875rem, 4vw, 2.5rem)` | Margen lateral |
| `--radius` | `1.25rem` | Esquinas de diálogos |
| `--pill` | `99rem` | Botones redondos |
| `--header` | `4.25rem` (5.25rem desde 47.5rem; 3.5rem si la altura es menor de 32rem) | Alto de la cabecera |
| `--shrink` | 0 → 1 con el desplazamiento | Encoge la cabecera (lo calcula `Header`) |

Comunes (`base.css`): `--display: Baloo, Nunito, sans-serif`, `--safe: env(safe-area-inset-top)`, `--bottom: env(safe-area-inset-bottom)`, `--credit: calc(1.75rem + var(--bottom))` (1.5rem con altura menor de 32rem).

### 3.2 Variables del panel (`src/nonitas/admin.css`, `.nonitas-admin`)

| Variable | Valor | Uso |
|---|---|---|
| `--panel-bg` / `--panel-surface` | `#fff8fa` / `#fff` | Fondo / superficies |
| `--panel-ink` / `--panel-muted` | `#4a2133` / `#72505f` | Texto |
| `--panel-accent` / `--panel-accent-strong` | `#a62454` / `#87193f` | Botón principal / su estado activo |
| `--panel-deep` | `#4b1429` | Títulos e íconos |
| `--panel-line`, `--panel-tint`, `--panel-soft` | `#f0dae2`, `#fce6ee`, `#fff1f5` | Separadores y fondos suaves |
| `--panel-control` | `#a57b8c` | Borde de campos (3.61:1 sobre blanco) |
| `--panel-ok`/`-bg`, `--panel-warn`/`-bg`, `--panel-danger`/`-bg` | verde, ámbar, rojo | Estados; **no los recolorees con la marca** |
| `--panel-radius`, `--panel-radius-lg` | `.625rem`, `.875rem` | Esquinas |
| `--panel-tap` | `44px` (40px en escritorio con ratón) | Área táctil mínima |
| `--dock-height` | 0 / `calc(3.75rem + var(--credit))` en móvil | Lo que ocupa abajo la barra inferior |
| `--text-s`, `--text-m` | `.8125rem`, `.9375rem` | Tamaños de texto |

La barra lateral usa un degradado fijo `linear-gradient(170deg, #551b34, #38111f)` con texto `#f9deea` (10.46:1).

### 3.3 Reglas de contraste para la nueva paleta
Comprueba cada par con una calculadora de contraste WCAG antes de dar la paleta por buena. Valores actuales como referencia:

| Par | Mínimo exigido | Hoy |
|---|---|---|
| `--ink` sobre `--paper` | 4.5 | 13.74 |
| `--muted` sobre `--paper` y sobre `--blush` | 4.5 | 6.41 y 5.59 |
| `--berry` sobre `--paper` y sobre `--blush` | 4.5 | 6.25 y 5.45 |
| Blanco sobre `--berry` (botones) | 4.5 | 6.47 |
| `--pink` sobre `--paper` (solo texto grande) | 3.0 | 4.71 |
| Contorno de foco sobre el fondo | 3.0 | 8.15 (`#6f318b`) |
| Borde de campos sobre su fondo | 3.0 | Panel 3.61 · **Tienda 2.38: no cumple** |
| Textos de estado del panel sobre su fondo | 4.5 | 6.28 a 6.66 |

**Corrección obligatoria en la copia:** el borde de los campos del formulario de la tienda (`#c699a5` en `checkout.css` y en la lista de barrios) no alcanza 3:1. Usa un tono con al menos 3:1 sobre `#fffaf6`, por ejemplo el equivalente de `--panel-control`.

Método práctico para una paleta nueva: elige primero `--berry` (marca) con 4.5:1 sobre el fondo y sobre `--blush`; deriva `--blush` y `--line` aclarando ese tono; `--ink` y `--muted` son el mismo matiz casi negro y gris medio. El foco debe ser de un **matiz distinto** al de la marca (aquí morado sobre una marca fucsia) para que se distinga de un elemento seleccionado.

### 3.4 Colores fijos que también hay que cambiar
Además de las variables hay colores escritos directamente. Encuéntralos con:

```
grep -noE "#[0-9a-fA-F]{3,8}\b" src/nonitas/*.css src/components/admin/*.css index.html
```

Los que dependen de la marca y deben recolorearse: fondos rosados (`#fff1e8`, `#fff1f4`, `#ffdae5`, `#facfda`, `#fbe1eb`, `#fff5f8`, `#f9d5e3`, `#ffd5e4`…), bordes (`#e8cbd0`, `#d9b4be`, `#e2bfc8`, `#c699a5`, `#d9b3c1`), estados activos de botones (`#921046`, `#961043`, `#9c1848`), sombras con matiz (`#59142b2e`, `#6716370c`, `#7a243409`, `#4b142926`, `#52213735`), el telón de diálogos (`#33132499`), el contorno de foco (`#6f318b`, `#6430a0`, `#8b1746`), el degradado de la barra lateral y los colores de `index.html` (`#fff9f6`, `#962050`, `#cb235d`). Los verdes, ámbar y rojos de estado se quedan.

Recomendación: aprovecha la copia para convertir esos fijos en variables (`--berry-hover`, `--focus`, `--shadow-tint`, `--backdrop`). Así el siguiente portal solo cambia `:root`.

### 3.5 Tipografía
- Texto: Nunito variable (200–1000), `font: 600 100%/1.45` en la tienda y 500 en el panel.
- Títulos: Baloo 2 (`--display`), `line-height: 1.08`, `letter-spacing: -.025em`, `text-wrap: balance`.
- Tamaños fluidos con `clamp()`. Ejemplo del título del inicio: `clamp(1.9rem, min(11.7vw, 6.6svh), 4rem)`, que depende del ancho **y del alto**, para que el inicio quepa en una pantalla.
- Las dos fuentes se precargan en `index.html` (`<link rel="preload" as="font" crossorigin>`) y usan `font-display: swap`.
- Montos: `font-variant-numeric: tabular-nums` en el panel.
- `-webkit-text-size-adjust: 100%` evita que el celular agrande textos por su cuenta.

### 3.6 Criterios de composición (de `CRITERIOS_DISENO.md`)
- Secciones abiertas con filas y separadores, no tarjetas con marco.
- Sin pesos extragruesos en el panel; el seminegrita queda para títulos y acciones. La tienda sí usa 800–900 en títulos y precios como rasgo de marca.
- Estados siempre visibles: foco, error, selección, carga, vacío y guardado.

---

## 4. Accesibilidad

Objetivo: WCAG 2.2 AA. Todo lo siguiente está implementado; mantenlo al copiar.

### 4.1 Estructura y anuncios
- `<html lang="es-CO">`. Un solo `<h1>` por vista; secciones con `aria-labelledby`.
- Enlace «Saltar al contenido» (`.skip`), oculto fuera de pantalla hasta recibir foco.
- `<main tabIndex={-1}>` recibe el foco al cambiar de vista; su contorno se oculta con `main:focus { outline: none }` porque el foco ahí no es interactivo.
- `aria-current="page"` en la navegación; `aria-current="location"` en la categoría activa de la carta.
- Regiones vivas, solo donde cambia algo que importa:
  - `aria-live="polite"`: resumen del pedido en la barra inferior, totales, cantidad del selector, nota de tarifa del barrio.
  - `role="status"`: «Buscando tus datos», «Cliente encontrado», cargas, avisos del panel (`popover` de mensajes breves).
  - `role="alert"`: errores de envío.
- La pantalla de bienvenida es `role="status"` y el contenido real lleva `inert` y `aria-hidden` mientras dura; `main.tsx` los quita al terminar.

### 4.2 Foco
- Contorno visible: `:focus-visible { outline: 3px solid <foco>; outline-offset: 3px }` en la tienda y 2px de separación en el panel.
- En controles dentro de filas desplazables (pestañas, chips) el contorno va hacia dentro (`outline-offset: -3px`) para que no se recorte.
- Los toppings son casillas ocultas visualmente (`opacity: 0`, ocupan toda la etiqueta) y el contorno se dibuja en la ilustración: `input:focus-visible + .ingredient { outline… }`. Así se puede usar con teclado y lector de pantalla.
- Tras una acción el foco va a un lugar útil: al título del paso siguiente, a la confirmación de «agregado», al botón que abrió un menú cuando este se cierra.

### 4.3 Diálogos
Todos usan `<dialog>` nativo con `showModal()`. El navegador aporta: capa superior, foco atrapado, contenido de fondo inerte y tecla Escape.

```tsx
<dialog ref={ref} aria-label={title}
  onCancel={event => { event.preventDefault(); if (!busy) close() }}
  onClick={event => { if (!busy && event.target === event.currentTarget) close() }}>
```

- `onCancel` con `preventDefault()` deja que React controle el cierre (y que no se cierre mientras se guarda).
- Clic en el telón cierra; clic dentro no.
- En la tienda, el menú lateral bloquea el desplazamiento del fondo (`document.documentElement.style.overflow = 'hidden'`) y devuelve el foco al botón que lo abrió.
- Los formularios del panel con cambios sin guardar piden confirmación antes de cerrar (`useUnsavedChanges`).

### 4.4 Formularios
- Cada campo tiene `<label htmlFor>`; las ayudas y errores se enlazan con `aria-describedby`; el campo con error lleva `aria-invalid`.
- `autoComplete` correcto: `tel`, `name`, `street-address`, `username`, `current-password`, `new-password`. `inputMode="email"`, `type="tel"`, `enterKeyHint="search"` en buscadores.
- Validación nativa (`required`, `minLength`) más mensajes propios. Los errores de borde usan `:user-invalid`, que solo se marca después de que la persona interactúa.
- **Buscador de barrios** (`NeighborhoodField.tsx`), patrón combobox de ARIA:
  - Campo `role="combobox"` con `aria-expanded`, `aria-controls`, `aria-autocomplete="list"` y `aria-activedescendant`.
  - Lista `role="listbox"` con opciones `role="option"` y `aria-selected`.
  - Teclas: flechas para moverse (con `scrollIntoView({ block: 'nearest' })`), Enter elige sin enviar el formulario, Escape cierra.
  - `onMouseDown={e => e.preventDefault()}` en la lista mantiene el foco en el campo al tocar una opción.
  - La opción «Es otro barrio» es `position: sticky; bottom: 0`: siempre visible. Si nada coincide, es la única opción.
  - La búsqueda ignora tildes y mayúsculas (`normalize('NFD')` + quitar diacríticos) y exige todas las palabras escritas.
- Cumpleaños con dos listas (día y mes); el día se ajusta a los días del mes y, si se elige solo uno, el otro se vuelve obligatorio.

### 4.5 Áreas táctiles y legibilidad
- Mínimo 44×44 px en todo control (`min-height: 44px`, `--panel-tap`). En escritorio con ratón el panel baja a 40px (`@media (min-width: 1024px) and (pointer: fine)`).
- `touch-action: manipulation` en botones y enlaces: elimina la espera del doble toque.
- `-webkit-tap-highlight-color: transparent` solo donde hay un estado propio de pulsación.
- Los campos del panel usan 16px (`1rem`) en celular: con menos, iOS acerca la pantalla al escribir.
- Efectos de `:hover` solo dentro de `@media (hover: hover)`; en táctil no quedan «pegados».

### 4.6 Imágenes e íconos
- Fotos con `alt` descriptivo; decorativas con `alt=""`.
- Íconos decorativos con `aria-hidden="true"`; botones de solo ícono con `aria-label` («Elegir Donitas sencillas», «Abrir menú»).
- `width` y `height` en todas las imágenes para no mover el diseño al cargar.

### 4.7 Preferencias del sistema
- `prefers-reduced-motion: reduce`: ver sección 7.
- Movimiento por JavaScript también la respeta: `behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'`.
- Pendiente recomendado para la copia: probar `forced-colors: active` (modo de alto contraste de Windows); hoy no tiene reglas propias.

---

## 5. Celular

### 5.1 Pantalla y zonas seguras
- `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`. `viewport-fit=cover` permite usar `env(safe-area-inset-*)`.
- Arriba: `--safe` desplaza la cabecera bajo la muesca. Abajo: `--bottom` separa las barras fijas del indicador de inicio de iOS.
- A los lados: `padding-left: max(var(--pad), env(safe-area-inset-left))` en `.wrap`, para el celular horizontal.
- Alturas: `100svh` para lo que debe caber en la pantalla pequeña (con barras del navegador visibles) y `100dvh` para diálogos que deben seguir el alto real. Siempre con respaldo: `min-height: 100vh; min-height: 100svh;`.

### 5.2 Barras fijas apiladas
De abajo hacia arriba:
1. **Crédito de Akora** (`.akora-bar`): `position: fixed; inset: auto 0 0; height: var(--credit); padding-bottom: var(--bottom); z-index: 33`.
2. **Resumen del pedido** de la tienda (`.order-dock`, solo en inicio y carta): `inset: auto 0 var(--credit)`.
3. **Barra de navegación** del panel en celular (`.panel-dock`): `inset: auto 0 var(--credit)`. `--dock-height = alto propio + --credit`.

Todo lo que flota en el panel (avisos, barra de venta, menús) se calcula con `--dock-height`, así nunca queda tapado. El contenido reserva el espacio con relleno inferior (`#root { padding-bottom: var(--credit) }`, `.admin-content { padding-bottom: calc(… + var(--dock-height)) }`) y con `scroll-padding-block-end`.

### 5.3 Cabecera que se encoge
`Header` escucha `scroll` con `{ passive: true }` y actualiza una sola variable por cuadro con `requestAnimationFrame`:

```ts
document.documentElement.style.setProperty('--shrink', Math.min(1, Math.max(0, scrollY / 110)).toString())
```

El CSS hace el resto: `--compact: calc(var(--header) - .75rem * var(--shrink))`. La cabecera es `position: sticky` y mantiene su alto en el documento (solo se encoge su fondo, `.top::before`) para que nada salte.

### 5.4 Teclado
- La barra inferior del panel se oculta mientras se escribe: `.panel-main:has(:is(input:not([type=radio], [type=checkbox], [type=date]), textarea):focus) .panel-dock { display: none }`.
- El buscador de barrios sube el campo al abrirse en pantallas pequeñas (`scrollIntoView({ block: 'start' })` si coincide `(max-width: 47.49rem), (max-height: 32rem)`), para que la lista quede sobre el teclado. Respeta el `scroll-padding-block-start` de la página: no le sumes otro `scroll-margin`, o queda demasiado abajo.
- `scroll-padding-block-start` en `:root` (`calc(var(--header) + var(--safe) + 5rem)`) evita que la cabecera tape el campo enfocado.

### 5.5 Inicio en una sola pantalla
`.home` es una rejilla de dos filas: `minmax(6rem, 1fr)` para la foto y `auto` para el texto. La foto no aporta alto propio (está en `position: absolute` dentro de `.portrait` con `aspect-ratio: 5/4` y `height: 100%`), así ocupa solo lo que sobra. Topes: `max-height: min(30rem, 72vw)` y `max-width: 92%`. Las cinco burbujas van siempre en una fila. En celular se oculta el pie en el inicio (sus enlaces están en el menú) y se reserva el alto de la barra del pedido. Comprobado sin desplazamiento desde 320×500 hasta 1920×1080, incluido el celular horizontal.

### 5.6 Rendimiento percibido
- La pantalla de bienvenida dura hasta 2 s en la tienda mientras se cargan carta e imágenes; en el panel se quita al instante.
- La foto del inicio usa `fetchPriority="high"` y `srcset`; las de la carta, carga normal en la primera categoría y diferida en las demás.
- El panel carga cada sección bajo demanda.

---

## 6. Tienda: pantallas y datos

### 6.1 Productos
Tipo `Product` en `src/nonitas/menu.ts`: `{ id?, imageUrl?, photo (sku), name, category, price, description }`. Con Supabase configurado, la carta real viene de la función `nonitas_catalog()`; `menu.ts` es el respaldo sin conexión y la fuente del `sku`.

- Categorías: se agrupan en el orden en que llegan los productos.
- Las opciones de cada producto están en `groupsFor(sku, choices)` de `src/nonitas/options.ts`: grupos `{ id, label, options, count }`, donde `count` es cuántas se eligen. Un grupo puede depender de otra elección (ejemplo: «Fruta» agrega el grupo «Frutas»).
- Precio por unidad: `unitPrice(product, choices)`; los costos extra de una opción se suman ahí.
- Un producto sin opciones devuelve `[]` y se agrega directo.

Para un portal nuevo: reescribe `menu.ts` y `options.ts`, pon una foto por `sku` y carga los mismos productos en `catalog_items` (columna de imagen `image_url` con la ruta `/carpeta/carta/<sku>.webp`).

### 6.2 Carta (`Catalog.tsx`)
- Barra de categorías fija bajo la cabecera; la activa se calcula con el desplazamiento (en un `requestAnimationFrame`) y se centra en su fila.
- Tocar una categoría desplaza hasta ella descontando cabecera y barra.
- Productos alternan foto a la izquierda y a la derecha (`.flipped`) y entran con movimiento (sección 7).
- El botón «+» abre `ProductOptions` (diálogo de pantalla completa en celular: cabecera, zona desplazable con `overscroll-behavior: contain` y pie con total y botón).
- El carrito se guarda en `localStorage` con versión (`nonitas-order-v1`). Al cargar se revalidan precio y opciones; si cambiaron se muestra un aviso en «Mi pedido».

### 6.3 Datos del pedido (`Checkout.tsx`)
1. Celular colombiano: `normalizeMobile` acepta `+57`, espacios y guiones; válido si es `3` + 9 dígitos.
2. Al completarlo se llama `find_nonitas_customer` (una vez por número; se guarda en memoria). Mientras busca, el botón de enviar está desactivado.
3. **Encontrado:** dice «Cliente encontrado», no pide nombre y ofrece las direcciones como pistas («Berlín, Cra 5 # ••»). Se marca la más reciente. Se envía solo el identificador (`direccionGuardada`); el servidor pone la dirección real.
4. **No encontrado o sin conexión:** pide nombre y cumpleaños opcional (`MM-DD`).
5. Domicilio: buscador de barrios con tarifa en vivo; «Es otro barrio» deja la tarifa «por confirmar».
6. `submit_nonitas_order` guarda el pedido y devuelve número y totales del servidor. La identidad del envío (`submissionIdentity`) hace que un reintento no duplique el pedido.
7. Se arma el mensaje de WhatsApp. Para un cliente encontrado solo lleva celular y pista; el negocio ve todo en el panel.

### 6.4 Otras vistas
- **Redes:** Instagram, TikTok y WhatsApp como filas de 3.8rem con ícono.
- **Ubicación:** tarjetas por lugar con «Cómo llegar» (Google Maps `dir/?api=1&destination=`), sin foto.
- **Reseñas:** `src/pages/Resenas.tsx`, cargada bajo demanda.

---

## 7. Movimiento y transiciones

Regla general: el movimiento acompaña un cambio (algo aparece, se abre o se agrega), dura entre 0.12 s y 0.25 s, y desaparece con `prefers-reduced-motion: reduce`. La única excepción larga es la entrada de productos en la carta, que es decorativa y solo existe con `no-preference`.

| Elemento | Definición | Archivo |
|---|---|---|
| Botones y enlaces | `transition: background-color .18s, color .18s, transform .18s, box-shadow .18s` | `nonitas.css` |
| Pulsación | `button:active:not(:disabled), .primary:active { transform: scale(.97) }` | `nonitas.css` |
| Diálogos de la tienda | `dialog[open] { animation: appear .18s ease-out }` con `from { opacity: 0; transform: translateY(8px) }` | `nonitas.css` |
| Menú lateral | `animation: drawer-enter 220ms ease-out`, `from { transform: translateX(-100%) }` | `catalog.css` |
| Ícono del resumen | Se vuelve a montar con `key={count}` y repite `appear .24s` al agregar | `purchase.css` |
| Burbujas del inicio | `transition: transform .25s ease`; con `hover` sube y gira `translateY(-4px) rotate(-5deg)` | `nonitas.css` |
| Selección de toppings | `transition: box-shadow .15s` (anillo de 3px) | `nonitas.css` |
| Entrada de productos | `IntersectionObserver` (umbral 0.08) añade `.in-view`; animación `dessert-enter 2.4s cubic-bezier(.22,.55,.3,1)` desde `opacity .3` y desplazamiento lateral `clamp(1.25rem, 10vw, 4.5rem)` o superior `-2rem`; no se aplica si el producto tiene el foco (`:not(:focus-within)`) | `catalog.css` |
| Cabecera | Encoge con `--shrink` (sin transición: sigue al dedo) | `nonitas.css` |
| Bienvenida | Barra de carga `scaleX(0 → 1)` en 2 s | `index.html` |
| Panel: botones | `background-color, color, border-color .15s` | `admin.css` |
| Panel: hoja lateral | `panel-side .2s ease-out`, `from { translateX(2rem); opacity: 0 }` | `admin.css` |
| Panel: hoja inferior (celular) | `panel-up .2s ease-out`, `from { translateY(2.5rem); opacity: 0 }` | `admin.css` |
| Panel: menús | `panel-fade .12s ease-out` | `admin.css` |
| Panel: esqueletos de carga | `panel-pulse .9s ease-in-out infinite alternate` hasta `opacity .45` | `admin.css` |
| Panel: barra lateral plegable | `transition: width .18s` y `padding-left .18s` en el contenido | `admin.css` |

Movimiento reducido:

```css
/* Tienda */
@media (prefers-reduced-motion: reduce) {
  *, *::after, *::before { transition: none !important; animation: none !important; }
}
/* Panel */
@media (prefers-reduced-motion: reduce) {
  .nonitas-admin *, .nonitas-admin *::before, .nonitas-admin *::after {
    scroll-behavior: auto !important; animation: none !important; transition: none !important;
  }
}
```

Al agregar una animación nueva: anima solo `transform` y `opacity`, define el estado final como el normal (la animación solo describe `from`), y comprueba que la vista se entiende igual sin ella.

---

## 8. Supabase

### 8.1 Proyecto
1. Configura `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` en `.env` con la URL y la clave publicable (`sb_publishable_…`) del proyecto. Usa `ADMIN_EMAIL` para indicar qué correo tendrá acceso administrativo.
2. Para instalar una base vacía desde la terminal, configura `SUPABASE_DB_URL` con la URI del *Session pooler* y ejecuta `npm run db:setup`. Conserva `.env` en el equipo. El instalador compara la URI con el proyecto de `VITE_SUPABASE_URL` antes de conectarse.
3. También puedes generar el SQL con `node scripts/apply-supabase-schema.mjs --sql instalar-la-temporada.sql` y ejecutarlo en **SQL Editor** del proyecto. Ambos métodos aplican el esquema y las migraciones listadas en el instalador, cargan la carta y guardan `ADMIN_EMAIL` en `admin_emails` en una transacción.
4. Crea o confirma la cuenta administradora en Supabase Auth con el correo de `ADMIN_EMAIL`.
5. En **Authentication → URL Configuration** configura *Site URL* con la dirección publicada del panel, por ejemplo `https://<usuario>.github.io/<repo>/admin/`. Añade la misma dirección a *Redirect URLs* y añade `http://localhost:5173/admin/` si vas a probar enlaces de acceso en el equipo.
6. En **Settings → Secrets and variables → Actions → Variables** del repositorio de GitHub configura `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` para la publicación.

Algunos nombres internos vienen de proyectos anteriores (`la_tuba`, `avena`). Funcionan; puedes renombrarlos, pero cambia también cada llamada `rpc()` del código.

### 8.2 Tablas principales
`catalog_items`, `inventory_items`, `catalog_inventory_requirements`, `inventory_movements`, `orders`, `order_activity`, `contacts`, `delivery_zones`, `promotions`, `reviews`, `admin_emails`, `staff_accounts`, `app_settings`, `breb_notices`, `submission_requests`, `customer_lookups`.

### 8.3 Reglas de seguridad que no deben perderse
- El público **no** lee ni escribe tablas de clientes o pedidos. Todo pasa por funciones `security definer` con `set search_path = ''` y validación propia:
  - `nonitas_catalog()`: carta pública.
  - `submit_nonitas_order(payload)`: valida celular, servicio y forma de pago; recalcula precios en el servidor (`quote_order`) y rechaza si el subtotal esperado no coincide; usa `requestId` para no duplicar.
  - `find_nonitas_customer(p_phone)`: devuelve solo `{ found, addresses: [{ id, barrio, hint }] }`. Nunca nombre, dirección completa, referencia ni cumpleaños. Límite de 30 búsquedas por hora por conexión y 300 en total (tabla `customer_lookups`, conexión tomada de `cf-connecting-ip` y guardada como `md5`). El `id` de cada dirección es un `sha256` que incluye el id interno del contacto, así no se puede adivinar.
  - `address_hint()` y `saved_address_id()` no son públicas.
- Supabase da permiso de ejecución al público en cada función nueva. **Toda función nueva** debe llevar `revoke all on function … from public, anon, authenticated;` y luego `grant` solo a quien corresponda.
- `get_contact_by_phone` existe por compatibilidad y está cerrada al público a propósito; no la vuelvas a abrir.
- Acceso al panel: `is_la_tuba_admin()` (correo en `admin_emails` y verificado) y `is_avena_staff()` / `avena_staff_role()` para caja y turnos.
- El cumpleaños desde la tienda solo se guarda si el contacto aún no tiene uno; el nombre de un contacto existente no se cambia desde la tienda (disparador `keep_contact_name`).

### 8.4 Tiempo real y avisos del panel
El panel se suscribe a cambios de `orders`. Un pedido nuevo muestra un aviso flotante, reproduce `static/audio/notificacion-pedido.mp3` y, si está activado, dice «Nuevo pedido» con `speechSynthesis` (preferencia `nonitas-voz-pedidos`). Los navegadores exigen un toque previo para el sonido; por eso existe el botón «Activar sonido».

---

## 9. Publicación en GitHub Pages

- `.github/workflows/deploy-pages.yml` compila al hacer *push* a `main` con Node 24, `npm ci` y `npm run build`, pasando `PAGES_BASE_PATH` (la subcarpeta del repositorio) y las variables de Supabase.
- `vite.config.ts` usa `PAGES_BASE_PATH` como `base`; por eso todas las rutas pasan por `sitePath()`.
- `scripts/prepare-pages.mjs` copia `index.html` a `admin/index.html` y a `404.html`, para que `/admin` y cualquier ruta del panel abran la aplicación.
- En el repositorio: Settings → Pages → Source = GitHub Actions.

Trampas conocidas:
- En Git Bash, `PAGES_BASE_PATH=/repo` se convierte en ruta de Windows. Para compilar localmente como en Pages, pásalo desde Node (`env: { ...process.env, PAGES_BASE_PATH: '/repo' }`).
- Si la terminal abre el proyecto con la letra de unidad en minúscula (`d:`), Vite puede fallar con «No matching HTML proxy module». Ejecuta Vite con `cwd` en mayúscula (`D:/…`).
- Comprueba siempre la versión **compilada**: el modo de desarrollo oculta errores de estilos y de rutas.

---

## 10. Comprobación antes de publicar

### 10.1 Automática
1. `npx tsc -b` y `npx eslint src` sin errores.
2. `npm run build` correcto.
3. Servir `dist/` bajo la misma subcarpeta que Pages y abrir inicio, carta, pedido, datos del pedido, `/admin` y una sección del panel: sin errores de consola, sin imágenes rotas y con estilos en el panel.

### 10.2 Medidas que deben cumplirse
Prueba al menos en 320×500, 360×640, 390×664, 390×844, 768×1024, 1366×650, 1440×900 y celular horizontal 780×360:

| Comprobación | Criterio |
|---|---|
| Desborde horizontal | `document.documentElement.scrollWidth <= innerWidth` |
| Inicio | Sin desplazamiento vertical; título, texto y burbujas visibles entre cabecera y barra del pedido |
| Crédito fijo | Visible sin desplazarse y sin tapar ninguna barra ni el último botón de la página |
| Áreas táctiles | ≥ 44px en celular |
| Barrio en celular | Al tocar el campo, la lista queda en la mitad superior de la pantalla |
| Foco | Recorre la página con Tab: el contorno se ve siempre y el orden tiene sentido |
| Diálogos | Escape cierra, el foco queda dentro y vuelve a su origen |
| Movimiento reducido | Con la preferencia activada no hay animaciones |
| Contraste | Todos los pares de la sección 3.3 |

### 10.3 Flujos
- Agregar productos con y sin opciones; editar y quitar en «Mi pedido».
- Cliente nuevo: nombre obligatorio, cumpleaños opcional (si eliges solo el día, pide el mes).
- Cliente existente desde otro dispositivo: «Cliente encontrado», pistas, pedido con dirección guardada.
- Barrio conocido (tarifa), «Es otro barrio» (por confirmar), recoger.
- Reintentar un envío: no se duplica el pedido.
- Panel: entrar, ver el pedido nuevo con aviso y sonido, cobrarlo, buscar y filtrar, volver con «atrás» y conservar filtros.

### 10.4 En un celular real
El teclado, el sonido del aviso, el inicio de sesión por enlace de correo y las zonas seguras solo se comprueban de verdad en un equipo físico (iPhone y Android).

---

## 11. Orden recomendado de trabajo

1. Copiar, cambiar marca y contacto, compilar.
2. Paleta nueva y comprobación de contraste.
3. Imágenes y fuentes.
4. Productos y opciones, con la carta de respaldo funcionando sin Supabase.
5. Proyecto de Supabase, instalación, cuenta administradora, direcciones de Auth.
6. Barrios y tarifas.
7. Comprobaciones de la sección 10 sobre la versión compilada.
8. Publicar y repetir las comprobaciones en el sitio en línea.
