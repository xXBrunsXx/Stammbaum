# Stammbaum

Eine einzelne HTML-Seite, die ohne Server läuft. Alle Personendaten stehen verschlüsselt in `index.html` (AES-256-GCM, Schlüssel aus dem Passwort per PBKDF2). Ohne Passwort sind sie nicht lesbar.

**Daten ändern**

1. `STAMMBAUM_PASSWORT=… node daten.mjs lesen` erzeugt `daten.json`.
2. `daten.json` bearbeiten: `personen` (eine Person je Eintrag, verbunden über `Vater-ID`, `Mutter-ID`, `Partner-IDs`) und `infos` (beliebig viele je `Person-ID`).
3. `STAMMBAUM_PASSWORT=… node daten.mjs schreiben` prüft die IDs und verschlüsselt neu.
4. Nur `index.html` einchecken.

Das Passwort und `daten.json` gehören nie ins Repository.
