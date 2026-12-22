// Gmail may return an RFC 2047 encoded subject in the full MIME payload.
function noticeSubject(value) {
  return value.replace(/=\?([\w-]+)\?([bq])\?([^?]*)\?=/gi, (_, charset, encoding, content) => {
    if (!/^(utf-8|iso-8859-1|us-ascii)$/i.test(charset)) return '';
    const bytes = encoding.toLowerCase() === 'b' ? Utilities.base64Decode(content)
      : (content.replace(/_/g, ' ').match(/=[a-f0-9]{2}|./gi) || []).map(c => c.length === 3 ? parseInt(c.slice(1),16) : c.charCodeAt(0)).map(b => b > 127 ? b-256 : b);
    return Utilities.newBlob(bytes).getDataAsString(charset);
  });
}
function nequiOperationTime(text) {
  const match = text.match(/\bel (\d{1,2}) de ([a-z]+) de (\d{4}) a las (\d{1,2}):(\d{2})\s*([ap])\s*\.?\s*m\b/i);
  if (!match) return null;
  const [, day, month, year, hour, minute, period] = match;
  const months = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' ');
  const index = months.indexOf(month.toLowerCase());
  if (index < 0 || +day < 1 || +day > new Date(Date.UTC(+year, index + 1, 0)).getUTCDate()
      || +hour < 1 || +hour > 12 || +minute > 59) return null;
  const colombiaHour = +hour % 12 + (period.toLowerCase() === 'p' ? 12 : 0);
  return new Date(Date.UTC(+year, index, +day, colombiaHour + 5, +minute)).toISOString();
}

// Automatic forwarding preserves the bank's From, To and original Message-ID.
function parseBankNotice(headers, body, trustedRecipients, reportar = () => {}, bankHolder = '') {
  const omitir = motivo => { reportar(motivo); return null; };
  const values = name => headers.filter(h => h.name.toLowerCase() === name).map(h => h.value.replace(/\r?\n[ \t]+/g, ' ').trim());
  const mailbox = value => (value.match(/^[^<>,;]*<([^<>,;\s]+)>$/)?.[1] || value).trim().toLowerCase();
  const senders = values('from');
  if (senders.length !== 1) return omitir('Remitente ambiguo.');
  const sender = mailbox(senders[0]);
  const bancolombia = sender === 'alertasynotificaciones@ayn.notificacionesbancolombia.com';
  if (!bancolombia && sender !== 'notificaciones@nequi.com.co') return omitir('Remitente desconocido.');
  if (!values('to').some(value => value.split(',').some(to => trustedRecipients.includes(mailbox(to))))) return omitir('El destinatario original no está en CORREOS_RECEPTORES.');

  // Only interpret the authentication results from Gmail's outer inbound SMTP hop.
  const hop = headers.findIndex(h => h.name.toLowerCase() === 'received' && /\bby\s+mx\.google\.com\b/i.test(h.value));
  if (hop < 0) return omitir('Falta la cabecera de recepción de Gmail.');
  const hopHeaders = [];
  for (const h of headers.slice(hop + 1)) {
    if (h.name.toLowerCase() === 'received') break;
    if (h.name.toLowerCase() === 'authentication-results') hopHeaders.push(h.value.replace(/\s+/g, ' '));
  }
  if (hopHeaders.length !== 1 || !/^mx\.google\.com\s*;/i.test(hopHeaders[0])) return omitir('Falta el resultado de autenticación de Gmail.');
  const results = hopHeaders[0].split(';').map(part => part.trim());
  const fromDomain = sender.split('@')[1];
  const signingDomain = bancolombia ? 'notificacionesbancolombia.com' : 'nequi.com.co';
  const dmarc = results.some(r => /^dmarc=pass\b/i.test(r) &&
    r.match(/\bheader\.from=([a-z0-9.-]+)(?:\s|$)/i)?.[1].toLowerCase() === fromDomain);
  const dkim = results.some(r => {
    if (!/^dkim=pass\b/i.test(r)) return false;
    const domain = r.match(/\bheader\.(?:d=|i=[^@\s]*@)([a-z0-9.-]+)(?:\s|$)/i)?.[1].toLowerCase();
    return domain === signingDomain || domain?.endsWith('.' + signingDomain);
  });
  if (!dmarc || !dkim) return omitir('Gmail no confirmó DMARC y DKIM del banco.');
  const subject = noticeSubject(values('subject')[0] || '').trim();
  const ventaQr = !bancolombia && /^Detalle de tu venta por Bre[-‑]B$/i.test(subject);
  if (!ventaQr && !(bancolombia ? /^Alertas y Notificaciones$/i : /^¡?Recibiste plata por Bre[-‑]B!?$/i).test(subject)) return omitir('Asunto no admitido.');
  const ids = values('message-id');
  if (ids.length !== 1 || !/^<[^<>\s]+@[^<>\s]+>$/.test(ids[0])) return omitir('Falta el identificador original del correo.');
  const text = body.replace(/\s+/g, ' ').trim();
  const reference = text.match(/\b(?:referencia de (?:la )?transacción|ID de (?:la )?transacción)\s*:\s*([a-z0-9-]{6,64})\b/i)?.[1] || null;
  if (bancolombia) {
    const normalizeHolder = name => name.normalize('NFC').replace(/\s+/g, ' ').trim().toUpperCase();
    if (!normalizeHolder(bankHolder)) return omitir('Falta configurar TITULAR_BANCOLOMBIA.');
    const payments = [...text.matchAll(/\bBancolombia:\s*([^,]{1,120}),\s*recibiste un pago de ([\p{L}\p{M} .’'-]{2,120}?) por \$\s*([\d.,]+) en tu cuenta \*+(\d{4})\b/giu)];
    if (payments.length !== 1 || normalizeHolder(payments[0][1]) !== normalizeHolder(bankHolder)) {
      return omitir('El aviso no identifica un único abono al titular configurado.');
    }
    const [, , payer, value, account] = payments[0];
    const amount = importeAviso(value);
    if (!(amount > 0 && amount < 1e13)) return omitir('Importe no reconocido.');
    return { messageId: ids[0], source: 'bancolombia', reference, payer: payer.trim(), amount, account, operationAt: null };
  }
  if (ventaQr) return parseVentaQrNequi(text, ids[0], omitir);
  const credits = [...text.matchAll(/\bRecibiste\s+(?:COP\s*)?\$?\s*((?:[1-9]\d{0,2}(?:\.\d{3})+|[1-9]\d*)(?:,\d{2})?)\s+de\s+([\p{L}][\p{L}\p{M} .’'-]{1,99}?)\s+el\s+\d{1,2}\s+de\s+[a-záéíóú]+\s+de\s+\d{4}\b/giu)];
  if (credits.length !== 1) return omitir('El texto no identifica un único abono Nequi.');
  const amount = Number(credits[0][1].replace(/\./g, '').replace(',', '.'));
  if (!(amount > 0 && amount < 1e13)) return omitir('Importe no reconocido.');
  const account = text.match(/\bcuenta (?:de destino|receptora)\s*(?:terminada en|:)\s*[*x•\s]*(\d{4})(?!\d)/i)?.[1];
  return { messageId: ids[0], source: 'nequi', reference, payer: credits[0][2].trim(), amount, account: account || null,
    operationAt: nequiOperationTime(text.slice(credits[0].index)) };
}

function importeAviso(value) {
  if (/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{2})?$/.test(value)) return Number(value.replace(/,/g, ''));
  if (/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{2})?$/.test(value)) return Number(value.replace(/\./g, '').replace(',', '.'));
  return NaN;
}

function parseVentaQrNequi(text, messageId, omitir) {
  const titles = [...text.matchAll(/\bVenta exitosa por \$\s*([\d.,]+)\s+Detalle de la venta\b/gi)];
  if (titles.length !== 1) return omitir('El correo no identifica una única venta exitosa.');
  const detail = text.slice(titles[0].index + titles[0][0].length).trimStart();
  const sale = detail.match(/^Monto\s*:\s*\$\s*([\d.,]+)\s+Estado\s*:\s*Aprobada\s+Fecha\s*:\s*(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2}):(\d{2})\s+Pagador\s*:\s*([\p{L}\p{M} .’'-]{2,100}?)\s+Banco\s*:\s*.{1,100}?\s+Referencia\s*:\s*[a-z0-9-]{6,64}\s+Número de transacción\s*:\s*([a-z0-9-]{6,64})\s+Método de pago\s*:\s*QR Negocios Bre[-‑]B(?:\s|$)/iu);
  if (!sale) return omitir('No se encontró el detalle de una venta aprobada por QR Negocios Bre-B.');
  const [, value, day, month, year, hour, minute, second, name, transaction] = sale;
  const amount = importeAviso(value);
  const payer = name.trim();
  if (!(amount > 0 && amount < 1e13) || amount !== importeAviso(titles[0][1])) return omitir('El monto de la venta no es válido o difiere del monto del título.');
  if (!/\p{L}/u.test(payer) || payer.length < 2) return omitir('No se encontró el nombre del pagador.');
  const dateOk = +month >= 1 && +month <= 12 && +day >= 1 && +day <= new Date(Date.UTC(+year, +month, 0)).getUTCDate()
    && +hour <= 23 && +minute <= 59 && +second <= 59;
  const operationAt = dateOk ? new Date(Date.UTC(+year, +month - 1, +day, +hour + 5, +minute, +second)).toISOString() : null;
  const reference = transaction.toUpperCase();
  return { messageId, source: 'nequi', reference, dedupReference: 'qr:' + reference, payer, amount, account: null, operationAt };
}

function noticeBody(part, messageId) {
  if (!part || part.filename) return '';
  const tipo = (part.mimeType || '').toLowerCase();
  if (tipo.startsWith('multipart/')) {
    const partes = part.parts || [];
    if (tipo === 'multipart/alternative') {
      const ordenadas = partes.slice().sort((a, b) =>
        Number(b.mimeType === 'text/plain') - Number(a.mimeType === 'text/plain'));
      for (const alternativa of ordenadas) {
        const texto = noticeBody(alternativa, messageId);
        if (texto.trim()) return texto;
      }
      return '';
    }
    return partes.map(hija => noticeBody(hija, messageId)).filter(Boolean).join(' ');
  }
  if (tipo !== 'text/plain' && tipo !== 'text/html') return '';
  const cuerpo = part.body || {};
  let datos = cuerpo.data;
  if (!datos && cuerpo.attachmentId) {
    datos = correoGmail(encodeURIComponent(messageId) + '/attachments/' +
      encodeURIComponent(cuerpo.attachmentId)).data;
  }
  if (!datos) return '';
  const base64url = datos.replace(/\s/g, '');
  const bytes = Utilities.base64DecodeWebSafe(base64url.padEnd(Math.ceil(base64url.length / 4) * 4, '='));
  const cabecera = (part.headers || []).find(h => h.name.toLowerCase() === 'content-type');
  const charset = cabecera && cabecera.value.match(/\bcharset\s*=\s*["']?([\w.-]+)/i);
  const texto = Utilities.newBlob(bytes).getDataAsString(charset ? charset[1] : 'UTF-8');
  if (tipo === 'text/plain') return texto;
  const entities = {nbsp: ' ', amp: '&', aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú',
    Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú', ntilde: 'ñ', Ntilde: 'Ñ'};
  return texto.replace(/<(style|script)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ')
    .replace(/&(#x[\da-f]{1,6}|#\d{1,7}|[a-z]+);/gi, (entity, code) => {
      if (!code.startsWith('#')) return Object.hasOwn(entities, code) ? entities[code] : entity;
      const number = /^#x/i.test(code) ? parseInt(code.slice(2), 16) : Number(code.slice(1));
      return number <= 0x10ffff ? String.fromCodePoint(number) : entity;
    });
}
