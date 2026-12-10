# Data Center Simulator

Koop-Tycoon in 3D First-Person für [Toki](https://playtoki.app): 1 bis 4 Spieler betreiben gemeinsam ein
Rechenzentrum. Server werden aus Einzelteilen zusammengebaut, ins Rack geschoben, von Hand verkabelt und
am Bildschirm eingerichtet. Solo läuft alles im Browser, im Koop rechnet ein kleiner Node-Server.

- **Modi:** Tutorial, Karriere (16 Stufen), Endlos
- **Sprachen:** Deutsch und Englisch (Standard nach Browsersprache, umschaltbar)
- **Geräte:** PC (Tastatur und Maus) und Handy im Querformat (Joystick, Wischen, grosse Knöpfe)
- **Entscheide,** die der Auftrag offen liess, stehen in [DECISIONS.md](DECISIONS.md)

## Schnellstart

Voraussetzung: Node.js 22.9 oder neuer.

```bash
npm ci
```

```bash
npm run dev
```

Das Spiel läuft danach unter `http://localhost:5173`. Solo braucht keinen Server.

Für Koop lokal: `.env.example` nach `.env` kopieren, dort `VITE_SERVER_URL=ws://localhost:8787` eintragen
und in einem zweiten Terminal den Server starten:

```bash
npm run dev:server
```

| Befehl | Zweck |
| --- | --- |
| `npm run dev` | Client mit Vite entwickeln |
| `npm run dev:server` | Koop-Server mit automatischem Neustart |
| `npm run build` | Client bauen (`client/dist`, das ist der Ordner für Toki) |
| `npm run build:server` | Server bauen (`server/dist/index.js`) |
| `npm run start` | gebauten Server starten |
| `npm test` | alle automatischen Tests |
| `npm run check` | Typprüfung, Tests und beide Builds |

## Aufbau

```
shared/   Simulation, Datentypen, Speicherformat, Netzwerkprotokoll (läuft im Browser und auf dem Server)
client/   Spiel: TypeScript, Three.js, Vite
server/   Koop-Server: Node.js, WebSockets, keine Datenbank
scripts/  Titelbild und Screenshots aus dem Spiel erzeugen
test/     Prüfungen für toki.json und Übersetzungen
toki.json Angaben für Toki (Titel, Beschreibung, Achievements, Bilder)
```

Die Simulation in `shared/` ist massgebend. Solo führt der Browser sie selbst aus, im Koop der Server;
die Clients senden nur Eingaben und zeigen den Stand an.

## Konfiguration

Alles läuft über Umgebungsvariablen, nichts ist fest eingetragen. Lokal liest sie eine einzige Datei
`.env` im Wurzelordner (Vorlage: [.env.example](.env.example)). Adressen immer mit vollständigem Hostnamen.

| Variable | Wer liest sie | Bedeutung |
| --- | --- | --- |
| `VITE_SERVER_URL` | Client, **beim Bauen** | Adresse des Koop-Servers, z. B. `wss://dein-dienst.onrender.com`. Leer = reine Solo-Version. |
| `PORT` | Server | Port des Servers (Standard 8787). Render setzt ihn selbst. |
| `ALLOWED_ORIGINS` | Server | Seiten, die sich verbinden dürfen, mit Komma getrennt, z. B. `https://data-center-simulator.playtoki.app`. Leer = nur `localhost`. `*` = alle. |
| `TOKI_KEY` | Upload-Skript | Upload-Schlüssel von Toki. Nur in der Shell setzen, nie in eine Datei schreiben. |

## Koop-Server auf Render einrichten

Der Server hält nichts dauerhaft: Jeder Spieler behält eine Kopie des Stands im Browser. Startet Render
den Dienst neu oder schläft er ein, stellt der erste Client den Raum aus seiner Kopie wieder her.

1. Auf [render.com](https://render.com) anmelden und **New → Blueprint** wählen.
2. Dieses Repository und den Branch `main` auswählen. Render liest [render.yaml](render.yaml) und legt den
   Dienst `data-center-simulator-server` an.
3. Bei der Abfrage der Umgebungsvariablen eintragen:
   - `ALLOWED_ORIGINS` = die Adresse, unter der Toki das Spiel ausliefert: `https://<slug>.playtoki.app`,
     ohne Schrägstrich am Ende. Toki nennt sie nach jedem Upload als «Plays at»; zurzeit ist das
     `https://data-center-simualtor.playtoki.app` (der Slug wurde auf Toki so angelegt).
     Zum Testen von zu Hause zusätzlich `http://localhost:5173`, mit Komma getrennt.
   - `NODE_VERSION` ist in `render.yaml` schon auf `22` gesetzt, `PORT` vergibt Render selbst.
4. Deploy abwarten und die Adresse des Dienstes kopieren, z. B. `https://data-center-simulator-server.onrender.com`.
   `https://…/healthz` muss `{"ok":true,…}` antworten.
5. **Server-Adresse im Client eintragen:** Die Adresse wird beim Bauen fest in den Client übernommen, und
   gebaut wird auf GitHub. Darum im Repository auf GitHub unter **Settings → Secrets and variables →
   Actions → Variables → New repository variable** anlegen:

   ```
   Name:   VITE_SERVER_URL
   Value:  wss://data-center-simulator-server.onrender.com
   ```

   (gleicher Hostname wie in Schritt 4, aber mit `wss://`). Danach unter **Actions → Toki → Run workflow**
   einmal neu bauen lassen (oder einfach den nächsten Push abwarten).

   Wer von Hand baut und hochlädt, trägt dieselbe Zeile stattdessen in die Datei `.env` im Wurzelordner ein
   (`VITE_SERVER_URL=wss://…`) und baut mit `npm run build` neu.

Ohne Blueprint geht es auch von Hand: **New → Web Service**, Build Command
`npm ci --include=dev && npm run build:server`, Start Command `npm run start`, Health Check Path `/healthz`
und dieselben Umgebungsvariablen.

Hinweise:

- Im Gratis-Tarif schläft der Dienst nach einer Weile ohne Besucher ein. Der Client wartet beim Verbinden
  bis zu 90 Sekunden, bis er wieder wach ist.
- Ändert sich der Slug des Spiels auf Toki, ändert sich auch die Adresse in `ALLOWED_ORIGINS`.

## Auf Toki hochladen

Das Repository ist mit Toki verbunden: `.github/workflows/toki.yml` (von Toki angelegt) baut das Spiel bei
jedem Push auf `main` und veröffentlicht es, ganz ohne Schlüssel. Den Verlauf zeigt GitHub unter **Actions**.
Titelbild und Screenshots kommen dabei aus `toki.json`; das Banner wird einmal von Hand auf der
Bearbeiten-Seite des Spiels hochgeladen (siehe «Bilder neu erzeugen»).

Von Hand mit einem Schlüssel geht es auch:

1. Auf Toki unter **My games → Upload keys** einen Schlüssel erzeugen (beginnt mit `toki_`).
2. Falls Koop gewünscht ist: zuerst den Render-Dienst einrichten und `VITE_SERVER_URL` in `.env` eintragen (siehe oben).
3. Bauen und das Upload-Skript holen:

   ```bash
   npm ci && npm run build
   ```

   ```bash
   curl -fsSL https://www.playtoki.app/toki-upload.mjs -o toki-upload.mjs
   ```

4. Erst ein Probelauf, der nur auflistet, was hochgeladen würde (braucht keinen Schlüssel):

   ```bash
   node toki-upload.mjs . --dry-run
   ```

5. Dann hochladen. Den Schlüssel nur in dieser Shell setzen, nicht in eine Datei schreiben:

   ```bash
   TOKI_KEY="toki_…" node toki-upload.mjs .
   ```

Das Skript liest `toki.json` im Wurzelordner und lädt den Ordner `client/dist` hoch (10 Dateien, gut 2 MB;
Toki erlaubt 100 MB und 3000 Dateien). Danach die Spielseite auf Toki öffnen und prüfen, ob es läuft.
`toki-upload.mjs` steht in `.gitignore`.

Für Koop liest der Workflow die Server-Adresse aus der Repository-Variable `VITE_SERVER_URL` (siehe
«Koop-Server auf Render einrichten», Schritt 5). Ohne sie entsteht die reine Solo-Version.

Für eine neue Version: `version` (und `notes`) in `toki.json` anpassen, bauen, hochladen.

## Steuerung

| | PC | Handy (Querformat) |
| --- | --- | --- |
| Laufen | W A S D, Shift rennt | Joystick links |
| Umsehen | Maus | rechts wischen |
| Benutzen, stecken, einschieben | E | grosser Knopf |
| Aufheben, ablegen, herausziehen | F | grosser Knopf |
| Stromkabel / Netzwerkkabel | Q / R | grosser Knopf |
| Mitspielern etwas zeigen | G | Knopf mit Fadenkreuz |
| Tablet (Aufträge, Übersicht, Forschung, Ausbau) | Tab | Knopf mit Tablet |
| Eine Tablet-Seite direkt öffnen | 1 – 8 (oder die Werkzeugknöpfe oben rechts) | im Tablet antippen |
| Pause, Einstellungen, Koop | Esc | Pause-Knopf |

## Grafik

Alle Modelle und Texturen werden beim Start im Code erzeugt (`client/src/gfx`), es gibt keine Modell- oder
Bilddateien. Unter «Einstellungen» lässt sich die Qualität wählen, sie wirkt sofort:

| Stufe | Was gezeichnet wird |
| --- | --- |
| Niedrig | einfache Oberflächen, halb so grosse Texturen, Auflösung höchstens 1× |
| Mittel | volle Texturen, leuchtende LEDs, Auflösung höchstens 1,5× |
| Hoch | zusätzlich Spiegelungen, feines Relief und Kantenglättung, Auflösung höchstens 2× |
| Automatisch | wählt nach Gerät (PC: Hoch, Handy: Mittel oder Niedrig) und nimmt bei ruckelndem Bild selbst zurück |

Nur die Kantenglättung ändert sich erst nach einem Neuladen.

## Bestenlisten

Das Spiel meldet Punkte über `window.toki.score` an Toki (`client/src/scores.ts`); die Listen stehen in `toki.json`.

| Liste | Was zählt | Wann gemeldet |
| --- | --- | --- |
| Karriere: bester Tagesgewinn (Hauptliste) | Betriebsgewinn eines Spieltags in CHF: Einnahmen minus Strom, Miete, Gebühren und Strafen, ohne Einkäufe | am Ende jedes Spieltags |
| Endlos: bester Tagesgewinn | dasselbe, in Endlos-Spielen | am Ende jedes Spieltags |
| Schnellste Karriere | Spieltage bis alle 16 Stufen geschafft sind, weniger ist besser | beim Abschluss der letzten Stufe |

Toki behält je Person das beste Ergebnis. Der Finanz-Tab im Tablet zeigt den Betriebsgewinn und die eigenen
Rekorde. Im Tutorial und ausserhalb von Toki wird nichts gemeldet.

## Speicherstände

- Der Stand ist ein versioniertes JSON (`shared/src/save.ts`, mit Migration) und liegt im `localStorage`.
  Toki gleicht `localStorage` zwischen den Geräten eines Kontos selbst ab.
- Sechs Speicherplätze, automatisches Speichern alle 60 Sekunden und bei wichtigen Ereignissen.
- Export und Import als Datei im Hauptmenü unter «Spielstände».
- Im Koop schickt der Server den Stand regelmässig an alle; jeder behält eine Kopie in einem eigenen
  Speicherplatz und kann damit allein weiterspielen oder selbst wieder einen Raum öffnen.

## Tests

`npm test` führt knapp 100 Tests aus:

- Simulation: Kompatibilität, RAID, Strom, USV, Temperatur, Netzwerk, SLA, Geld, Störungen, Speicherformat
- Karriere: ein automatischer Spieler spielt alle 16 Stufen durch und bewacht das Tempo
  (`BOT_DIFF=3 BOT_SEED=27 npx vitest run shared/test/career.test.ts --silent=false` zeigt den Verlauf)
- Server: Räume, Beitritt, Konflikte, Verbindungsabbruch, Wiederherstellung nach Neustart
- Bestenlisten: was wann an Toki gemeldet wird
- Projekt: `toki.json` gegen Tokis Regeln, Achievements, Bestenlisten, vollständige Übersetzungen

## Bilder neu erzeugen

Alle Bilder für Toki stammen aus dem Spiel, in den Formaten, in denen Toki sie zeigt:

| Datei | Format | Wofür |
| --- | --- | --- |
| `client/public/media/cover.jpg` | 4:3, 1600 × 1200 | Titelbild auf den Spielkarten |
| `client/public/media/shot-1.jpg` bis `shot-4.jpg` | 16:9, 1920 × 1080 | Screenshots unter dem Spiel (Toki nimmt höchstens vier) |
| `store/banner.jpg` | 2:1, 1600 × 800 | Banner, wenn das Spiel auf der Startseite vorgestellt wird |

Titelbild und Screenshots stehen in `toki.json` und werden beim Hochladen mitgenommen. Das Banner lässt sich nur
auf der Bearbeiten-Seite des Spiels auf Toki setzen («Banner hochladen»); dort können auch Titelbild und
Screenshots von Hand ersetzt werden.

`scripts/media.mjs` lädt für die Bilder den Spielstand `scripts/showcase-save.json` und fotografiert ihn mit
Playwright (kein Teil der Abhängigkeiten):

```bash
npm i --no-save playwright && npx playwright install chromium
```

```bash
npm run build && node scripts/media.mjs && npm run build
```

## Branches

- `main`: Produktion, hier wird entwickelt
- `backup`: Kopie von `main` nach jedem Checkpoint
- `legacy`: die erste Fassung (Projektgerüst), als Platz für alte Versionen
