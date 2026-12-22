const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const source = fs.readFileSync(path.join(__dirname, 'Correo.gs'), 'utf8');

test('la consulta rápida solo lee el buzón con una solicitud vigente y firmada', () => {
  const key = 'prueba local';
  let calls = 0;
  const fixture = vm.runInNewContext(source + `\nprocesarLoteBreb = check; doPost`, {
    check: () => { calls++; return true; },
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => key }) },
    Utilities: {
      Charset: { UTF_8: 'utf8' },
      computeHmacSha256Signature: (message, secret) => Array.from(crypto.createHmac('sha256', secret).update(message).digest()),
    },
    ContentService: { createTextOutput: text => ({ setMimeType: () => JSON.parse(text) }), MimeType: { JSON: 'json' } },
  });
  const nonce = crypto.randomUUID();
  const at = Math.floor(Date.now() / 1000);
  const sign = timestamp => crypto.createHmac('sha256', key).update(`breb:check:${timestamp}:${nonce}`).digest('hex');
  const request = { at, nonce, proof: sign(at) };
  const send = content => fixture({ postData: { contents: JSON.stringify(content) } }).status;

  assert.equal(send({ ...request, proof: '0'.repeat(64) }), 'ignored');
  assert.equal(send({ ...request, proof: [request.proof] }), 'ignored');
  assert.equal(send({ ...request, at: at - 120, proof: sign(at - 120) }), 'ignored');
  assert.equal(send({ ...request, nonce: crypto.randomUUID() }), 'ignored');
  assert.equal(send(request), 'checked');
  assert.equal(calls, 1);
});
