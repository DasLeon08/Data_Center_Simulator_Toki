# Data Center Simulator

Koop-Tycoon in 2D-Pixelgrafik (Ansicht von oben) für [Toki](https://playtoki.app): 1 bis 4 Spieler betreiben
gemeinsam ein Rechenzentrum. Server werden aus Einzelteilen zusammengebaut, ins Rack geschoben, von Hand
verkabelt und am Bildschirm eingerichtet. Solo läuft alles im Browser, im Koop rechnet ein kleiner Node-Server.

Ab Version 2.0 ist das Spiel in Pixelgrafik; die 3D-Fassung (Version 1.3) liegt auf dem Branch `legacy`.
Ab Version 2.1 kann ein Server mehrere Aufträge mit demselben Dienst bedienen; sie teilen sich CPU-Kerne, RAM und
Speicher. Ältere Spielstände werden beim Laden automatisch umgewandelt.
Ab Version 2.2 gibt es spät in der Karriere Wartungsroboter, die defekte Disks, Netzteile und Lüfter selbst tauschen,
und einen zweiten Standort in einer anderen Stadt, verbunden über gemietete Glasfaser (mit georedundanten Aufträgen).
Ab Version 2.3 trainiert man auf GPU-Servern eine eigene KI, lässt sie auf beliebig vielen Inferenz-Servern in mehreren
Instanzen für zahlende Nutzer laufen und bekommt ab Version 2 eine Assistentin im Betrieb dazu. Wer das Spiel schliesst,
verdient offline 10 % der Einnahmen (höchstens 8 Stunden), abzüglich einer Rechnung des Wartungsdienstes.
Ab Version 2.4 unterscheiden sich Teile in ihrer Zuverlässigkeit, Grafikkarten können ausfallen, und Server lassen sich
als Bauplan speichern und mit einem Klick (samt automatischer Einrichtung) nachbauen.
Ab Version 2.5 gibt es Jahreszeiten und Hitzewellen, Stromtarife mit einem Energiemanager, Solardächer, Batterien,
Abwärme-Verkauf und eine Statistik-Seite mit Verlaufsdiagrammen.
Ab Version 2.6 gibt es angekündigte Kunden-Ereignisse (z. B. Black Friday), Ausschreibungen für mehrere Server, eine
GPU-Cloud mit Trainingsaufträgen von Kunden sowie Ransomware und Einbrecher – jeweils mit automatischem Schutz zum Erforschen.
Ab Version 2.7 lässt sich ein ganzes Rack mit KI-Servern füllen (acht Grafikkarten pro Server, Steckerleisten bis 30 kW,
Flüssigkühlung pro Rack), und es gibt Herausforderungen mit Prämien für Endlos und die späte Karriere.
Ab Version 2.8 gibt es E-Mail- und Streaming-Kunden, eine regelmässige Hardware-Messe mit Rabatten und einen
Gebrauchtmarkt, der für alte Teile mehr zahlt als der Sofortverkauf.
Ab Version 2.9 gibt es am Ende der Karriere den KI-Campus: ein drittes Gebäude nur für KI, mit eingebauter
Flüssigkühlung, grossen Steckerleisten und eigener Stromleitung.
Ab Version 3.0 gibt es jeden Spieltag drei kleine Aufträge mit Belohnung und einen Spotmarkt, der freie
Rechenleistung automatisch vermietet.
Ab Version 3.1 gibt es Quantenrechner: abkühlen, Aufträge von Forschungsinstituten annehmen, auf ruhigen Strom achten.
Ab Version 3.2 gibt es ein Büro mit Team (Technikerin, Verkäufer, Einkäuferin, Forscher) und eine Kaffeemaschine.
Ab Version 3.3 gibt es die Standorte Nord (kalt, günstiger Strom) und Süd (sonnig, heiss), jeder mit eigener Glasfaser.
Ab Version 3.4 gibt es Stammkunden mit Geschichten und eine eigene Firma (Name, Farbe, Logo, Deko, Ruf-Titel).
Ab Version 3.5 gibt es Anteile an Windpark und Wasserkraftwerk, eine CO2-Bilanz und Ökostrom-Kunden.
Ab Version 3.6 gibt es ein Unterwasser-Rechenzentrum im See: gratis gekühlt, gewartet nur von Robotern.
Ab Version 3.7 gibt es automatische Zuweisung, Filter und Sortieren im Tablet und Sammel-Aktionen für mehrere Server.
Ab Version 3.8 gibt es zwei neue Grafikkarten-Generationen, sparsame Inferenz-Karten, eine GPU-Brücke für Trainings-Racks und KI Version 6.
Ab Version 3.9 gibt es die Standorte Stadt, Bunker, Island und Wüste, jeder mit eigener Stärke.
Ab Version 4.0 gibt es eine Karte aller Standorte (Taste M), von der aus man sofort überallhin reist.
Ab Version 4.1 gibt es ein Lexikon im Tablet, Hinweise bei neuen Freischaltungen und einen Meldungs-Verlauf.
Ab Version 4.2 hält ein automatischer Nachschub die Ersatzteile im Lager auf dem gewünschten Stand.
Ab Version 4.3 gibt es einen Sandkasten (alles frei, 100 Mio.) und fünf Szenarien mit Ziel und Frist im Hauptmenü.
Ab Version 4.4 sind Karriere, Schwierigkeiten und Szenarien nach Bot-Messungen nachjustiert; Norden und Island liefern Ökostrom.
Ab Version 4.5 läuft das Spiel auch mit grossen Rechenzentren auf langsamen Handys flüssig (eigenes Bild pro Standort, Tablet ändert nur Geändertes).
Ab Version 4.6 gibt es im Einzelspiel einen Zeitraffer (2×/3×, Taste T), der bei Gefahr selbst abschaltet.
Ab Version 4.7 erscheinen ab und zu Entscheidungs-Karten (Kampagne, Wette, Startup, Spartarif …), die ohne Antwort folgenlos verfallen.
Ab Version 4.8 bewertet am Ende jeder Saison eine Jury Verfügbarkeit, Effizienz, Grünstrom und Ordnung – mit Medaillen, Pokalen und dem «RZ des Jahres».
Ab Version 4.9 gibt es im Spätspiel vier Megaprojekte (Unterseekabel, Fusionsreaktor, Satellit, Supercomputer) in je drei Etappen.
Ab Version 5.0 wächst ein Konkurrent mit: Marktführer bekommen bessere Angebote, nach seinen Ausfällen wechseln Kunden zu dir.
Ab Version 5.1 leben eine Katze, ein Hausmeister und Besuchergruppen im Hauptsitz, und Fenster zeigen die Tageszeit.
Ab Version 5.2 lässt sich der Rivale übernehmen, wenn man 50 % mehr einnimmt; seine Kunden zahlen danach mit, und ein neuer Rivale kommt.
Ab Version 5.3 gibt es ARM-Server (viele sparsame Kerne), Speicher-Arrays mit 60 Schächten und ein 100-Gbit-Netz.
Ab Version 5.4 gibt es Banken (strenge SLA, mit Sicherheits-Abo) und Wetter-Simulationen (viele Kerne, kurze Aufträge) als neue Kunden.
Ab Version 5.5 bewerten Kunden am Vertragsende mit Sternen; der Schnitt steht im Tablet.
Ab Version 5.6 schmückt sich das Rechenzentrum je nach Jahreszeit, mit Weihnachtsgeschäft und Sommer-Sportturnier als saisonalen Anstürmen.
Ab Version 5.7 gibt es 15 Abzeichen für die neuen Spielteile, gesammelt über alle Spielstände.
Ab Version 5.8 lassen sich Rechenzentren auf Toki teilen und in der Galerie besuchen.
Ab Version 5.9 gibt es zehn Szenarien, 18 Entscheidungs-Karten und zehn Kunden-Anstürme.
Ab Version 6.0 gibt es zehn Kunden-Geschichten, 30 Herausforderungen und sechs Megaprojekte.
Ab Version 6.1 gibt es 12 weitere Hardware-Teile, 25 Abzeichen und mehr Abwechslung bei Kunden, Konkurrenz und Bewertungen.
Ab Version 6.2 gibt es 15 Arten von Tagesaufträgen, 18 Anstürme (jeder Dienst hat einen) und 26 Entscheidungskarten.
Ab Version 6.3 gibt es 15 Szenarien, 15 Kunden-Geschichten und 40 Herausforderungen.
Ab Version 6.4 gibt es 35 Abzeichen, acht Megaprojekte (neu: Offshore-Windpark und Funkturm) und 86 Hardware-Teile.
Ab Version 6.5 gibt es 34 Entscheidungskarten, 25 Anstürme und 18 Arten von Tagesaufträgen.
Ab Version 6.6 gibt es 20 Szenarien, 20 Kunden-Geschichten und 50 Herausforderungen.
Ab Version 6.7 gibt es elf Standorte (neu: Hafen und Bergstation), 45 Abzeichen und zehn Megaprojekte.
Ab Version 6.8 gibt es 42 Entscheidungskarten, 30 Anstürme, 20 Arten von Tagesaufträgen und 25 Kunden-Geschichten.
Ab Version 6.9 gibt es 25 Szenarien, 60 Herausforderungen und 55 Abzeichen.
Ab Version 7.0 gibt es 13 Standorte (neu: Arktis und Tropen), zwölf Megaprojekte und 57 Abzeichen.
Ab Version 7.1 gibt es Filter im Shop, bei den Herausforderungen und den Szenarien sowie die Einstellung «Nur wichtige Meldungen».
Ab Version 7.2 gibt es 48 Entscheidungskarten, 35 Anstürme und 30 Kunden-Geschichten.
Ab Version 7.3 gibt es 30 Szenarien, 70 Herausforderungen, 65 Abzeichen und 14 Megaprojekte.
Ab Version 7.4 lassen sich Herausforderungen anheften, und der Kalender zeigt Fristen.
Version 7.5 ist eine Qualitätsrunde: aufgeräumte Handy-Ansicht, sieben Fehlerkorrekturen und drei nachgestellte Szenarien.
Ab Version 7.6 startet der Endlos-Modus ruhig: die Nebensysteme kommen nach und nach dazu (abschaltbar mit «Alles sofort»).
Ab Version 7.7 zahlt die GPU-Vermietung so gut wie andere Dienste, und alle Szenarien sind mit dem Test-Bot geprüft.
Ab Version 7.8 springen deutlich weniger Meldungen auf; Routine geht ins Protokoll.
Ab Version 7.9 zeigt ein neues Endlos-Spiel «Erste Schritte», und das Lexikon wächst mit dem Spiel.
Ab Version 8.0 lohnen sich Quantencomputer (auch ein zweiter) und Trainingsaufträge von Kunden.
Ab Version 8.1 lässt sich ein besuchtes Rechenzentrum als eigene Spielwiese nachbauen und wieder teilen.

- **Modi:** Tutorial, Karriere (16 Stufen), Endlos
- **Sprachen:** Deutsch und Englisch (Standard nach Browsersprache, umschaltbar)
- **Geräte:** PC (Tastatur und Maus) und Handy im Querformat (Joystick, Antippen, grosse Knöpfe)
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
client/   Spiel: TypeScript, Canvas 2D (Pixelgrafik), Vite
server/   Koop-Server: Node.js, WebSockets, keine Datenbank
scripts/  Titelbild und Screenshots aus dem Spiel erzeugen, Pixelschrift bauen
test/     Prüfungen für toki.json, Übersetzungen, Pixelschrift und Symbole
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

Das Skript liest `toki.json` im Wurzelordner und lädt den Ordner `client/dist` hoch (10 Dateien, knapp 2 MB;
Toki erlaubt 100 MB und 3000 Dateien). Danach die Spielseite auf Toki öffnen und prüfen, ob es läuft.
`toki-upload.mjs` steht in `.gitignore`.

Für Koop liest der Workflow die Server-Adresse aus der Repository-Variable `VITE_SERVER_URL` (siehe
«Koop-Server auf Render einrichten», Schritt 5). Ohne sie entsteht die reine Solo-Version.

Für eine neue Version: `version` (und `notes`) in `toki.json` anpassen, bauen, hochladen.

## Steuerung

| | PC | Handy (Querformat) |
| --- | --- | --- |
| Laufen | W A S D oder Pfeiltasten, Shift rennt | Joystick links (erscheint, wo der Daumen aufsetzt) |
| Etwas auswählen | davor stehen und hinschauen, oder mit der Maus darauf zeigen | davor stehen oder antippen |
| Benutzen, stecken, einschieben | E (auch Enter, Leertaste oder Klick) | grosser Knopf oder nochmals antippen |
| Aufheben, ablegen, herausziehen | F | grosser Knopf |
| Stromkabel / Netzwerkkabel | Q / R | grosser Knopf |
| Rack gross öffnen | E vor dem Rack | grosser Knopf oder Rack antippen |
| Im offenen Rack | W / S wählt die Höheneinheit, A / D wechselt zur Steckerleiste, E F Q R wie oben, Esc schliesst | Einheit antippen, Knöpfe rechts, ✗ schliesst |
| Mitspielern etwas zeigen | G (zeigt auf den Mauszeiger) | Knopf mit Fadenkreuz |
| Tablet (Aufträge, Übersicht, Forschung, Ausbau) | Tab | Knopf mit Tablet |
| Karte aller Standorte (Schnellreise) | M | Knopf mit Karte |
| Eine Tablet-Seite direkt öffnen | 1 – 9 für die ersten neun Seiten (oder die Werkzeugknöpfe oben rechts) | im Tablet antippen |
| Zurück, Pause, Einstellungen, Koop | Esc | Pause-Knopf |

## Grafik

Die ganze Grafik ist Pixelgrafik, die im Code gezeichnet wird (`client/src/pix`): Räume, Racks, Server,
Kabel, Figuren, die grosse Rack-Ansicht und auch die Symbole der Oberfläche. Es gibt keine Bilddateien.

- Die Welt wird in kleiner Auflösung gemalt und um ganze Vielfache vergrössert, darum bleiben die Pixel
  auf jedem Bildschirm scharf.
- Die Schrift «DCS Pixel» ist eine eigene Pixelschrift. Ihre Buchstaben stehen in `client/src/pix/glyphs.ts`;
  nach einer Änderung baut `node scripts/font.mjs` die Datei `client/src/pix/pixel.ttf` neu (ein Test
  prüft, dass beides zusammenpasst und dass jeder Text des Spiels darstellbar ist).
- Unter «Einstellungen → Bildausschnitt» wählt man «Nah», «Normal» oder «Weit»: wie viel von der Halle
  auf den Bildschirm passt. Es wirkt sofort.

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

`npm test` führt gut 100 Tests aus:

- Simulation: Kompatibilität, RAID, Strom, USV, Temperatur, Netzwerk, SLA, Geld, Störungen, Speicherformat
- Karriere: ein automatischer Spieler spielt alle 16 Stufen durch und bewacht das Tempo
  (`BOT_DIFF=3 BOT_SEED=27 npx vitest run shared/test/career.test.ts --silent=false` zeigt den Verlauf)
- Server: Räume, Beitritt, Konflikte, Verbindungsabbruch, Wiederherstellung nach Neustart
- Bestenlisten: was wann an Toki gemeldet wird
- Projekt: `toki.json` gegen Tokis Regeln, Achievements, Bestenlisten, vollständige Übersetzungen
- Pixelgrafik: Schriftdatei passt zu den Buchstaben, jedes Zeichen aller Texte hat einen Buchstaben, Symbole sind 12 × 12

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

`scripts/media.mjs` fotografiert für Titelbild und Banner die volle Beispielhalle des Titelbildschirms (mit einem
arbeitenden Wartungsroboter) und für die Screenshots den Spielstand `scripts/showcase-save.json`: Serverraum mit
Roboter, das grosse Rack, die Werkbank mit Selbsttest und die eigene KI im Tablet. Es braucht Playwright (kein Teil
der Abhängigkeiten):

```bash
npm i --no-save playwright && npx playwright install chromium
```

```bash
npm run build && node scripts/media.mjs && npm run build
```

## Branches

- `main`: Produktion, hier wird entwickelt
- `backup`: Kopie von `main` nach jedem Checkpoint
- `legacy`: die alte 3D-Fassung (Version 1.3), bevor das Spiel auf Pixelgrafik umgestellt wurde
