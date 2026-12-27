// Liest und schreibt die verschlüsselten Daten in index.html.
//   STAMMBAUM_PASSWORT=… node daten.mjs lesen              -> schreibt daten.json
//   STAMMBAUM_PASSWORT=… node daten.mjs schreiben          -> verschlüsselt daten.json in index.html
// daten.json ist lesbar und darf nie ins Repository (steht in .gitignore).
import { readFileSync, writeFileSync } from 'node:fs';
const { subtle } = globalThis.crypto;
const RUNDEN = 600000, MUSTER = /(<script type="application\/json" id="daten">)([\s\S]*?)(<\/script>)/;
const b64 = b => Buffer.from(b).toString('base64'), roh = s => new Uint8Array(Buffer.from(s, 'base64'));
const pw = process.env.STAMMBAUM_PASSWORT, was = process.argv[2];
if (!pw || !['lesen', 'schreiben'].includes(was)) { console.error('Aufruf: STAMMBAUM_PASSWORT=… node daten.mjs lesen|schreiben'); process.exit(1); }
const schluessel = async (salz, runden) => subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: salz, iterations: runden },
  await subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
const html = readFileSync('index.html', 'utf8');
if (!MUSTER.test(html)) throw new Error('Datenblock in index.html nicht gefunden');
if (was === 'lesen') {
  const d = JSON.parse(html.match(MUSTER)[2]);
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
  const salz = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const inhalt = await subtle.encrypt({ name: 'AES-GCM', iv }, await schluessel(salz, RUNDEN), new TextEncoder().encode(JSON.stringify(daten)));
  const block = JSON.stringify({ runden: RUNDEN, salz: b64(salz), iv: b64(iv), inhalt: b64(inhalt) });
  writeFileSync('index.html', html.replace(MUSTER, (_, a, __, c) => a + '\n' + block + '\n' + c));
  console.log('Verschlüsselt:', daten.personen.length, 'Personen,', daten.infos.length, 'Infos');
}
