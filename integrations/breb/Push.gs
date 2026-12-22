function enviarPushBreb(project, key, api) {
  const rpc = (name, body) => {
    const response = UrlFetchApp.fetch(project + '/rest/v1/rpc/' + name, {
      method: 'post', contentType: 'application/json', headers: { apikey: api, 'x-breb-key': key },
      payload: JSON.stringify(body), muteHttpExceptions: true, followRedirects: false
    });
    if (response.getResponseCode() >= 300) throw Error('RPC push: ' + response.getResponseCode());
    return response.getContentText() ? JSON.parse(response.getContentText()) : null;
  };
  const batch = rpc('claim_breb_push', {});
  if (!batch?.deliveries?.length) return;
  const tokens = {};
  const requests = batch.deliveries.map(({endpoint}) => {
    const origin = endpoint.match(/^https:\/\/(?:fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|(?:[a-z0-9-]+\.)*push\.apple\.com|(?:[a-z0-9-]+\.)*notify\.windows\.com)(?=\/)/)?.[0];
    if (!origin) throw Error('Proveedor push desconocido.');
    if (!tokens[origin]) tokens[origin] = autorizacionPushBreb(origin, batch);
    return { url: endpoint, method: 'post', payload: '', headers: {
      Authorization: tokens[origin], TTL: '600', Urgency: 'high'
    }, followRedirects: false, muteHttpExceptions: true };
  });
  const responses = UrlFetchApp.fetchAll(requests);
  const results = batch.deliveries.map((row, i) => ({ ...row, status: responses[i].getResponseCode() }));
  rpc('finish_breb_push', { p_results: results });
  console.log('Entrega push (estados HTTP): ' + results.map(r => r.status).join(','));
}

function autorizacionPushBreb(origin, batch) {
  const encode = value => Utilities.base64EncodeWebSafe(value).replace(/=+$/, '');
  const header = encode(JSON.stringify({typ: 'JWT', alg: 'ES256'}));
  // APNs pide reutilizar el JWT. Un mismo origen conserva el token durante seis horas.
  const windowSeconds = 6 * 3600;
  const expires = (Math.floor(Date.now() / 1000 / windowSeconds) + 2) * windowSeconds;
  const claims = encode(JSON.stringify({aud: origin, exp: expires, sub: 'https://klmendez.github.io/la-temporada/'}));
  const input = header + '.' + claims;
  const hash = Uint8Array.from(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, input, Utilities.Charset.UTF_8));
  const signature = BrebVapid.sign(hash, Uint8Array.from(Utilities.base64DecodeWebSafe(batch.privateKey + '=')));
  const signed = Array.from(new Int8Array(signature.buffer, signature.byteOffset, signature.length));
  return 'vapid t=' + input + '.' + encode(signed) + ', k=' + batch.publicKey;
}
