# Stammbaum

`index.html` ist die Seite, sie läuft ohne eigenen Server. Alle Personendaten stehen verschlüsselt in `stammbaum.json` (AES-256-GCM, Schlüssel aus dem Passwort per PBKDF2). Ohne Passwort sind sie nicht lesbar.

**Auf der Seite bearbeiten**

„Bearbeiten“ wählen, Personen anlegen und Karten aufeinanderziehen. „Speichern“ schreibt `stammbaum.json` über die GitHub-Schnittstelle. Dafür braucht jedes Gerät einmal einen fein eingestellten Zugangsschlüssel nur für dieses Repository mit „Contents: Read and write“. Er liegt verschlüsselt im Browser.

**Aktualisieren**

Die geöffnete Seite schaut alle 30 Sekunden nach neuen Daten und übernimmt sie, wenn `stand` in `stammbaum.json` höher ist. Während des Bearbeitens und im Hintergrund pausiert das.

**Drucken**

„PDF“ erzeugt den ganzen Stammbaum als eine Seite in A4 oder A3. Das geschieht im Browser, das PDF selbst ist nicht verschlüsselt.

**Von Hand ändern**

Vorher immer `git pull`, weil auch die Seite Änderungen einträgt.

1. `STAMMBAUM_PASSWORT=… node daten.mjs lesen` erzeugt `daten.json`.
2. `daten.json` bearbeiten: `personen` (eine Person je Eintrag, verbunden über `Vater-ID`, `Mutter-ID`, `Partner-IDs`) und `infos` (beliebig viele je `Person-ID`).
3. `STAMMBAUM_PASSWORT=… node daten.mjs schreiben` prüft die IDs und verschlüsselt neu.
4. `stammbaum.json` einchecken.

Das Passwort und `daten.json` gehören nie ins Repository.
