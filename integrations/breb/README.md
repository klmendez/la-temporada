# Conectar los avisos Bre-B de La Temporada

El conector admite los avisos de Nequi con asunto **¡Recibiste plata por Bre-B!** o **Detalle de tu venta por Bre-B** y remitente **notificaciones@nequi.com.co**. Para ventas por QR Negocios registra las operaciones aprobadas y el número de transacción. Si Nequi proporciona una cuenta receptora, el historial conserva únicamente sus últimos cuatro dígitos. Los avisos y el registro de cobros de pedidos se consultan por separado.

También admite pagos QR de Bancolombia enviados por **alertasynotificaciones@ayn.notificacionesbancolombia.com** con asunto **Alertas y Notificaciones**. El lector busca «recibiste un pago de … por $… en tu cuenta» y conserva el nombre, valor y los últimos cuatro dígitos. Para el filtro de Gmail, añade **recibiste un pago de** en **Contiene las palabras**.

### Activación por la persona que administra el buzón

1. Aplica la [migración de pagos Bre-B](../../supabase/migrations/20261221_breb_pagos.sql) en Supabase. Entra en [Google Apps Script](https://script.google.com/home) con el correo que recibirá los avisos de La Temporada y crea o actualiza su proyecto privado. Copia [Correo.gs](./Correo.gs) y [Nequi.gs](./Nequi.gs) y configura el [manifiesto](./appsscript.json) para habilitar el servicio avanzado de Gmail.
2. En **Propiedades de la secuencia de comandos**, añade estas propiedades.

   | Propiedad | Valor |
   | --- | --- |
   | `CORREO_CENTRAL_BREB` | El correo autorizado que recibe los avisos de La Temporada. |
   | `TITULAR_BANCOLOMBIA` | Para activar avisos de Bancolombia, escribe el nombre del titular tal como aparece en la notificación. |
   | `CORREOS_RECEPTORES` | Direcciones personales autorizadas que figuran en el campo **Para** del correo original del banco, separadas por comas. Incluye el correo central si también recibe avisos directos. |
   | `SUPABASE_PROJECT_URL` | `https://ghmjzmbgpcdztkyimhsu.supabase.co`. |
   | `SUPABASE_PUBLISHABLE_KEY` | La clave pública del proyecto de La Temporada. |
   | `BREB_INGEST_KEY` | Desde el editor SQL del proyecto, ejecuta `select ingestion_key from breb_private.inbox;` y copia el resultado directamente aquí. Esta clave privada solo autoriza el ingreso de avisos. |

3. Ejecuta **activarBreb** y acepta la autorización de Google. Se crea un disparador cada minuto. Puedes ver los resultados en **Ejecuciones**. El conector procesa los avisos nuevos, con dos minutos de solapamiento. Los reintentos usan el identificador original del mensaje y, si existe, la referencia de la transacción. Dos pagos diferentes del mismo valor y persona se conservan por separado.
4. En cada Gmail receptor, añade el buzón central configurado como dirección de reenvío y confirma la solicitud en el buzón central. Crea un filtro con el remitente y el asunto indicados arriba y elige **Reenviarlo a**. Usa el reenvío automático que conserva el mensaje bancario original. [Guía de Gmail](https://support.google.com/mail/answer/10957?hl=es)
5. Inicia sesión en cada equipo con el acceso QR, de caja o de administración. Pulsa **Activar avisos en este equipo** y acepta el permiso. En iPhone, añade primero la página a inicio desde Safari. El panel abierto reproduce la voz por equipo. El sistema gestiona el sonido en la pantalla bloqueada. Para probar la entrega, abre **Avisos de sonido y voz → Avisos con pantalla bloqueada → Probar sonido al bloquear**. Bloquea el celular en los siguientes 12 segundos. Si el aviso llega en silencio en Android, mantenlo pulsado, elige **Alertas** o **Predeterminada** y selecciona un tono.
6. Comprueba la primera notificación real comparándola con los movimientos del banco. Si falta un aviso, revisa el buzón central, el filtro, el destinatario original y las ejecuciones del script. Una firma que no se pueda verificar o un formato distinto a los admitidos se descarta. Si otro banco también enviará avisos, se necesita una muestra de su formato y remitente.

Para detener la lectura del buzón, elimina el disparador **leerBreb** en Apps Script. Para retirar una cuenta personal, quítala de **CORREOS_RECEPTORES** y desactiva su filtro de reenvío.

### Despliegue de las notificaciones de sistema

Aplica `20261222_breb_push.sql`. Genera una única pareja VAPID P-256 en el servidor y guarda en `breb_private.push_config` la clave pública sin comprimir y el escalar privado codificados en base64url sin relleno. Conserva la pareja para las suscripciones existentes. Ejecuta `npm ci` y `npm run build` en `integrations/breb/signer`. Sube el archivo generado `dist/Vapid.js` y `Push.gs` al mismo proyecto privado de Apps Script junto a `Correo.gs` y actualiza su despliegue.

El conector despierta cada suscripción mediante Web Push. El dispositivo consulta los identificadores pendientes y confirma la entrega al mostrar el aviso. La cola caduca a los diez minutos. Cerrar sesión en un equipo elimina su registro de envío. Los avisos de prueba tienen un texto propio y no crean movimientos en el historial.

## Recibir y verificar

- El QR se sirve desde `static/temporada/breb/qr.png` con los bytes del archivo original. Para mostrar y copiar la llave publicada por la entidad, configura `VITE_TEMPORADA_BREB_KEY` con ese valor exacto en `.env` y en el entorno de compilación del sitio.
- «Transacción verificada» identifica un abono informado por un correo autenticado y aceptado por el conector. El historial muestra la hora de operación si el mensaje contiene una hora que puede interpretar. Para los demás casos usa la hora del aviso con su propia etiqueta.
- Los avisos históricos aparecen como «Aviso recibido» hasta cotejar el correo original. Para cotejar un día, actualiza `Correo.gs`, define `BREB_FECHA_COTEJO` con la fecha `YYYY-MM-DD` y ejecuta `cotejarAvisosBreb`. Si omites la propiedad, revisa el día actual en Colombia. Cuando el correo autenticado coincide con el identificador original y los datos del abono, se confirma el registro existente sin volver a anunciarlo.
- El disparador de correo revisa el buzón cada minuto. Al mostrar el QR, el panel queda esperando un aviso del banco. El audio automático funciona en las secciones del panel con la sesión abierta y una vez que el navegador permite reproducirlo.
- La consulta rápida pide una revisión del buzón cada diez segundos mientras el panel de administración o caja está visible en una pestaña activa. Supabase limita las solicitudes de todas las cajas y firma cada una para el conector. Para replicar el despliegue, aplica `20261221_breb_consulta_rapida.sql`, publica el conector como aplicación web y guarda su URL de ejecución en `breb_private.check_connector`. El disparador de un minuto sigue cubriendo las llegadas cuando el panel está cerrado.
