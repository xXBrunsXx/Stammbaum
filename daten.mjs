// Liest und schreibt die verschlüsselten Daten in stammbaum.json.
//   STAMMBAUM_PASSWORT=… node daten.mjs lesen              -> schreibt daten.json
//   STAMMBAUM_PASSWORT=… node daten.mjs schreiben          -> verschlüsselt daten.json in stammbaum.json
// daten.json ist lesbar und darf nie ins Repository (steht in .gitignore).
import { readFileSync, writeFileSync } from 'node:fs';
const { subtle } = globalThis.crypto;
const DATEI = 'stammbaum.json';
const b64 = b => Buffer.from(b).toString('base64'), roh = s => new Uint8Array(Buffer.from(s, 'base64'));
const pw = process.env.STAMMBAUM_PASSWORT, was = process.argv[2];
if (!pw || !['lesen', 'schreiben'].includes(was)) { console.error('Aufruf: STAMMBAUM_PASSWORT=… node daten.mjs lesen|schreiben'); process.exit(1); }
const schluessel = async (salz, runden) => subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: salz, iterations: runden },
  await subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
const d = JSON.parse(readFileSync(DATEI, 'utf8'));
if (was === 'lesen') {
  let klar;
  try { klar = await subtle.decrypt({ name: 'AES-GCM', iv: roh(d.iv) }, await schluessel(roh(d.salz), d.runden), roh(d.inhalt)); }
  catch { console.error('Falsches Passwort.'); process.exit(1); }
  writeFileSync('daten.json', JSON.stringify(JSON.parse(new TextDecoder().decode(klar)), null, 1));
  console.log('daten.json geschrieben');
} else {
  const daten = JSON.parse(readFileSync('daten.json', 'utf8'));
  const ids = daten.personen.map(p => p.ID), fehler = [];
  ids.forEach((id, i) => { if (ids.indexOf(id) !== i) fehler.push('ID doppelt: ' + id); });
  const pruef = (id, wo) => { if (id && !ids.includes(id)) fehler.push('Unbekannte ID ' + id + ' bei ' + wo); };
  daten.personen.forEach(p => { pruef(p['Vater-ID'], p.ID); pruef(p['Mutter-ID'], p.ID); (p['Partner-IDs'] || '').split(',').forEach(x => pruef(x.trim(), p.ID)); });
  daten.infos.forEach(i => pruef(i['Person-ID'], 'Info ' + i.Datum));
  if (fehler.length) { console.error(fehler.join('\n')); process.exit(1); }
  // Salz bleibt gleich, damit Entwürfe und Zugang auf den Geräten lesbar bleiben
  const salz = roh(d.salz), iv = crypto.getRandomValues(new Uint8Array(12));
  const inhalt = await subtle.encrypt({ name: 'AES-GCM', iv }, await schluessel(salz, d.runden), new TextEncoder().encode(JSON.stringify(daten)));
  const block = JSON.stringify({ runden: d.runden, salz: b64(salz), stand: Math.max(Date.now(), (d.stand || 0) + 1), iv: b64(iv), inhalt: b64(inhalt) });
  writeFileSync(DATEI, block + '\n');
  console.log('Verschlüsselt:', daten.personen.length, 'Personen,', daten.infos.length, 'Infos');
}
