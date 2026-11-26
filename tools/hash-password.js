#!/usr/bin/env node
/*
 * KalkanKent — demo parola özeti üretici (PBKDF2-SHA256)
 * Kullanım: node tools/hash-password.js "<parola>"
 * Çıktı: app/js/auth.js içindeki USERS listesine yapıştırılacak {salt, hash}.
 * Parolanın kendisi hiçbir dosyaya yazılmaz.
 */
const { webcrypto } = require('crypto');
const ITER = 600000;
async function main() {
  const pw = process.argv[2];
  if (!pw) { console.error('Kullanım: node tools/hash-password.js "<parola>"'); process.exit(1); }
  const salt = webcrypto.getRandomValues(new Uint8Array(16));
  const key = await webcrypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
  const bits = await webcrypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITER }, key, 256);
  const hex = (b) => Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, '0')).join('');
  console.log(JSON.stringify({ iterations: ITER, salt: hex(salt), hash: hex(bits) }, null, 2));
}
main();
