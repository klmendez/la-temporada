function configBreb() {
  const props = PropertiesService.getScriptProperties();
  const project = (props.getProperty('SUPABASE_PROJECT_URL') || props.getProperty('SUPABASE_URL') || '').trim().replace(/\/$/, '');
  const key = props.getProperty('BREB_INGEST_KEY');
  const api = props.getProperty('SUPABASE_PUBLISHABLE_KEY');
  const central = (props.getProperty('CORREO_CENTRAL_BREB') || '').trim().toLowerCase();
  const holder = (props.getProperty('TITULAR_BANCOLOMBIA') || '').trim();
  const recipients = (props.getProperty('CORREOS_RECEPTORES') || '').toLowerCase().split(',').map(v => v.trim()).filter(Boolean);
  if (!/^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(project) || !key || !api || !central || !recipients.length) throw Error('Completa las propiedades del conector Bre-B.');
  if (Gmail.Users.getProfile('me').emailAddress.toLowerCase() !== central) throw Error('Autoriza desde el buzón central de Bre-B configurado.');
  return {props, project, key, api, recipients, holder};
}

function activarBreb() {
  const {props} = configBreb();
  if (!props.getProperty('BREB_DESDE')) props.setProperty('BREB_DESDE', String(Math.floor(Date.now()/1000)));
  if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'leerBreb'))
    ScriptApp.newTrigger('leerBreb').timeBased().everyMinutes(1).create();
}

function brebHash(value) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, value, Utilities.Charset.UTF_8)
    .map(byte => ('0' + ((byte + 256) % 256).toString(16)).slice(-2)).join('');
}

function doPost(event) {
  const reply = status => ContentService.createTextOutput(JSON.stringify({ status })).setMimeType(ContentService.MimeType.JSON);
  let request;
  try { request = JSON.parse(event.postData.contents); } catch { return reply('ignored'); }
  if (!request || !Number.isSafeInteger(request.at) || Math.abs(Math.floor(Date.now() / 1000) - request.at) > 60
    || typeof request.nonce !== 'string' || !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(request.nonce)
    || typeof request.proof !== 'string' || !/^[a-f0-9]{64}$/.test(request.proof)) return reply('ignored');
  const key = PropertiesService.getScriptProperties().getProperty('BREB_INGEST_KEY');
  if (!key || !validarConsultaBreb(request, key)) return reply('ignored');
  try {
    return reply(procesarLoteBreb(false, request.nonce) ? 'checked' : 'busy');
  } catch (error) {
    console.error('No se completó la consulta rápida Bre-B: ' + error.message);
    return reply('unavailable');
  }
}

function validarConsultaBreb(request, key) {
  const expected = Utilities.computeHmacSha256Signature('breb:check:' + request.at + ':' + request.nonce, key, Utilities.Charset.UTF_8)
    .map(byte => ('0' + ((byte + 256) % 256).toString(16)).slice(-2)).join('');
  let difference = 0;
  for (let index = 0; index < expected.length; index++) difference |= expected.charCodeAt(index) ^ request.proof.charCodeAt(index);
  return difference === 0;
}

function leerBreb() {
  procesarLoteBreb(false);
}

// Ejecutar a mano para ver en el registro el resultado del lote pendiente.
function comprobarBreb() {
  procesarLoteBreb(true);
}

// Coteja el aviso original sin mover el cursor del disparador automático.
function cotejarAvisosBreb() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) throw Error('La lectura automática está en curso. Vuelve a intentar.');
  try {
    const { props, project, key, api, recipients, holder } = configBreb();
    const today = Utilities.formatDate(new Date(), 'America/Bogota', 'yyyy-MM-dd');
    const day = props.getProperty('BREB_FECHA_COTEJO') || today;
    const start = Date.parse(day + 'T00:00:00-05:00');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(start)
      || Utilities.formatDate(new Date(start), 'America/Bogota', 'yyyy-MM-dd') !== day) throw Error('BREB_FECHA_COTEJO debe ser una fecha YYYY-MM-DD.');
    const query = '{from:notificaciones@nequi.com.co from:alertasynotificaciones@ayn.notificacionesbancolombia.com} after:'
      + Math.floor(start / 1000) + ' before:' + Math.ceil(Math.min(Date.now(), start + 86400000) / 1000);
    let token;
    do {
      const batch = Gmail.Users.Messages.list('me', { q: query, maxResults: 50, ...(token ? { pageToken: token } : {}) });
      enviarAvisos(batch, project, key, api, recipients, true, holder);
      token = batch.nextPageToken;
    } while (token);
  } finally { lock.releaseLock(); }
}

function correoGmail(ruta) {
  const respuesta = UrlFetchApp.fetch(
    'https://gmail.googleapis.com/gmail/v1/users/me/messages/' + ruta,
    {headers: {Authorization: 'Bearer ' + ScriptApp.getOAuthToken()}, muteHttpExceptions: true}
  );
  if (respuesta.getResponseCode() !== 200) {
    throw Error('Gmail no pudo leer el mensaje. HTTP ' + respuesta.getResponseCode());
  }
  return JSON.parse(respuesta.getContentText());
}

function procesarLoteBreb(diagnostico, nonce) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(diagnostico ? 15000 : 1000)) {
    if (diagnostico) console.log('Hay otra lectura en curso. Ejecuta comprobarBreb otra vez en un minuto.');
    return false;
  }
  try {
    if (nonce) {
      const cache = CacheService.getScriptCache();
      const claim = 'breb:check:' + nonce;
      if (cache.get(claim)) return false;
      cache.put(claim, '1', 120);
    }
    const {props, project, key, api, recipients, holder} = configBreb();
    const start = Number(props.getProperty('BREB_DESDE'));
    if (!start) throw Error('Ejecuta activarBreb primero.');
    // Fixed upper bound across pages. Overlap catches mail indexed shortly after delivery.
    const end = Number(props.getProperty('BREB_HASTA')) || Math.floor(Date.now()/1000);
    props.setProperty('BREB_HASTA', String(end));
    const query = '{from:notificaciones@nequi.com.co from:alertasynotificaciones@ayn.notificacionesbancolombia.com} after:' + (start-120) + ' before:' + end;
    const token = props.getProperty('BREB_PAGINA');
    let batch;
    try {
      batch = Gmail.Users.Messages.list('me', {q: query, maxResults: 50, ...(token ? {pageToken: token} : {})});
    } catch (error) {
      props.deleteProperty('BREB_PAGINA');
      throw error;
    }
    enviarAvisos(batch, project, key, api, recipients, diagnostico, holder, CacheService.getScriptCache());
    if (batch.nextPageToken) props.setProperty('BREB_PAGINA',batch.nextPageToken);
    else { props.setProperty('BREB_DESDE',String(end)); props.deleteProperty('BREB_HASTA'); props.deleteProperty('BREB_PAGINA'); }
    // El disparador de un minuto también reintenta envíos cuando todas las cajas están cerradas.
    if (!nonce || batch.messages?.length) {
      try { enviarPushBreb(project, key, api); }
      catch { console.error('No se completó el envío push. La cola se reintentará.'); }
    }
    return true;
  } finally { lock.releaseLock(); }
}

function enviarAvisos(batch, project, key, api, recipients, diagnostico, holder, recent) {
  let enviados = 0;
  const mensajes = batch.messages || [];
  for (const row of mensajes) {
    const cached = 'breb:message:' + row.id;
    if (recent?.get(cached)) continue;
    const message = correoGmail(encodeURIComponent(row.id) + '?format=full');
    if ((message.labelIds || []).some(label => ['SPAM','TRASH','SENT','DRAFT'].includes(label))) continue;
    const reportar = motivo => { if (diagnostico) console.log('Omitido: ' + motivo); };
    const notice = parseBankNotice(message.payload.headers, noticeBody(message.payload, row.id), recipients, reportar, holder);
    if (!notice) {
      continue;
    }
    const dedupReference = notice.dedupReference || notice.reference;
    const payload = {p_message_key: brebHash(notice.messageId), p_transfer_key: dedupReference ? brebHash(notice.source + ':' + dedupReference) : null,
      p_payer: notice.payer, p_amount: notice.amount, p_account_last4: notice.account, p_received_at: new Date(Number(message.internalDate)).toISOString(),
      p_bank_source: notice.source, p_bank_reference: notice.reference, p_operation_at: notice.operationAt};
    const response = UrlFetchApp.fetch(project+'/rest/v1/rpc/ingest_verified_breb_notice', {method:'post', contentType:'application/json',
      headers:{apikey:api, 'x-breb-key':key}, payload:JSON.stringify(payload), muteHttpExceptions:true});
    if (response.getResponseCode() !== 204 && response.getResponseCode() !== 200) throw Error('Error de ingreso Bre-B: HTTP '+response.getResponseCode());
    recent?.put(cached, '1', 180);
    enviados++;
  }
  if (diagnostico || mensajes.length) {
    console.log('Correos encontrados: ' + mensajes.length + '. Avisos aceptados por el portal (incluye repetidos): ' + enviados + '.');
  }
}
