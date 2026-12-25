# Data Center Simulator

Koop-Tycoon in 2D-Pixelgrafik (Ansicht von oben) für [Toki](https://playtoki.app): 1 bis 4 Spieler betreiben
gemeinsam ein Rechenzentrum. Server werden aus Einzelteilen zusammengebaut, ins Rack geschoben, von Hand
verkabelt und am Bildschirm eingerichtet. Solo läuft alles im Browser, im Koop rechnet ein kleiner Node-Server.

- **Spielen:** https://data-center-simualtor.playtoki.app
- **Spielarten:** Tutorial, Karriere (16 Stufen mit Geschichte und drei Enden), Endlos (mit ruhigem Start), Sandkasten, 54 Szenarien mit Ziel und Frist, 8 Bau-Rätsel mit Sternen, Tages-Rätsel, Zufallsrätsel und eine Werkstatt für eigene Rätsel (teilbar als Code oder auf Toki), Tages-Challenge (jeden Tag dieselbe Aufgabe für alle), Kundeneinsätze (Fehlersuche in fremden Serverräumen, zwölf feste und beliebig viele zufällige), Sturmwache (10 bis 20 Minuten, Sturm auf Sturm) und Zeitreise (fünf kurze Kapitel: 1970, 1986, 1999, 2007 und 2040, allein oder als Duell) sowie Firewall-Dienst (fünf Schichten und ein Dauerdienst)
- **Sprachen:** Deutsch und Englisch (Standard nach Browsersprache, umschaltbar)
- **Geräte:** PC (Tastatur und Maus) und Handy im Querformat (Joystick, Antippen, grosse Knöpfe)
- **Versionen:** [CHANGELOG.md](CHANGELOG.md) · **Entscheide,** die der Auftrag offen liess: [DECISIONS.md](DECISIONS.md)

## Was drin ist

| Bereich | Inhalt |
| --- | --- |
| Hardware | 86 Teile (Gehäuse, Boards, x86- und ARM-Prozessoren, RAM, Disks, Netzteile, Netzkarten, Grafikkarten, Switches), RAID, Betriebssysteme, Selbsttest, Baupläne |
| Betrieb | Strom und USV, Raum- und Flüssigkühlung, Netzwerk mit Switches und Uplink, Störungen mit Vorwarnung, Wartungsroboter, automatischer Ersatzteil-Nachschub |
| Kunden | 10 Dienste mit SLA (Web, Datenbank, Speicher, Backup, Spiele, Mail, Streaming, GPU, Bank, Wetter), Bewertungen, 70 Kunden-Geschichten, 81 Anstürme, Ausschreibungen, Tagesaufträge, Spotmarkt |
| Standorte | 21 Standorte an echten Orten der Welt (14 Arten, sieben davon ein zweites Mal), je mit eigenem Klima und Glasfaser, KI-Campus, Unterwasser-Rechenzentrum, Weltkarte mit Schnellreise; ein Schiff, das zwischen elf Häfen fährt; die Mondbasis mit eigenen Regeln (kein Stromnetz, Radiatoren, Rakete); zuletzt der Mars mit einer Kolonie, die von den eigenen Servern lebt und mit ihnen wächst |
| KI und Quanten | eigene KI in sechs Versionen (Training, Inferenz, Assistentin), Trainingsaufträge von Kunden, Quantencomputer |
| Energie | Jahreszeiten und Wetter, Tarife, Solar, Batterie, Abwärme, Wind- und Wasserkraft, CO2-Bilanz |
| Spätspiel | Büro mit vier Leuten, die lernen, Launen haben und sich spezialisieren, 30 Megaprojekte, Mondbasis, Expeditionen zu neun Zielen im Sonnensystem (Startfenster, Fracht packen, Aussenposten mit dauerhaftem Nutzen), Katastrophennacht, Konkurrent mit Übernahme, Rechenzentrums-Preis, 109 Entscheidungskarten (acht davon nur auf See, fünf nur im All) |
| Belohnungen | 30 Toki-Erfolge, 166 Herausforderungen, 272 Abzeichen, acht Bestenlisten (drei davon täglich), Kleider und Kopfbedeckungen für die eigene Figur |
| Duell | Zeitreise gegeneinander: gegen Kim, Valeria oder Kolb, zu zweit an einer Tastatur oder online mit Code, mit denselben Kunden und Pannen für beide |
| Fotomodus | Taste K: Ausschnitt, Licht, Filter, Rahmen, Posen und Gruppenfoto mit Team und Katze; Album, Speichern und Teilen |
| Serverpost | Alle zwei Tage eine Zeitung über das, was im eigenen Rechenzentrum wirklich passiert ist, mit Foto und wählbarer Titelseite |
| Firewall-Dienst | Schnelle Runde: Datenpakete nach echten Firewall-Regeln hereinlassen oder sperren, fünf Schichten und ein Dauerdienst mit Bestenliste |
| Auktion | Alle paar Tage fünf Lose in Echtzeit ersteigern, gegen Kolb und andere mit geheimen Grenzen, mit Bluff und Ninas Menschenkenntnis |
| Fundstücke | 24 Dinge aus der Computergeschichte tauchen in den Räumen auf, mit wahrer Geschichte und Ruths Erinnerungen, zum Ausstellen in der Vitrine |
| Katze | Streicheln, benennen, Fell wählen; mit wachsendem Vertrauen bringt sie Geschenke, läuft nach und zeigt auf Racks mit Defekten |
| Container aus Übersee | Grossbestellung mit 20 % Rabatt auf drei echten Seewegen, mit Karte und Entscheidungen unterwegs |
| Aufgeschraubt | Schnelle Runde bei Mara: sechs geöffnete Geräte, 24 echte Fehler, Lupe, Messgerät und Wärmebild |
| Datenreise | Auf einem Paket vom Telefon bis in den Server, auch für echte Kundschaft; dazu acht Fälle in der Tempo-Werkstatt |
| Nachtrunde | Mit der Taschenlampe durch die dunkle Zentrale, 28 kleine Begegnungen fürs Nachtbuch |
| Hausmuseum | Zehn Plätze für alles Gesammelte, die Anordnung entscheidet über Sterne und Gäste, mit Gästebuch |
| Schnuppertag | Jemand aus der Schule begleitet dich, fragt nach dem, was du gerade tust, und kommt vielleicht in die Lehre |
| Wetterstation | Vier Tage Vorhersage mit den Folgen für Kühlung, Sonne und Wind und höchstens drei Hinweisen, dazu ein Wetterhäuschen |
| Kochbuch der Pannen | Zehn echte Ausfälle von 1980 bis 2024 als Entscheidungsgeschichten mit gezeichneten Szenen und der wahren Geschichte |
| Szenario-Werkstatt | Eigene Szenarien aus Ziel, Frist und bis zu drei Sonderregeln, als Code zum Weitergeben, mit Bestzeit zum Schlagen |
| Was ist neu? | Alle Neuerungen mit Bild, zwei Sätzen und direktem Weg dorthin, unten im Hauptmenü |
| Lebendige Anzeigen | Acht Stücke fürs Büro, die den echten Zustand der Firma zeigen, mit Laufschrift zum Selberschreiben |
| Pokale | Zwölf Trophäen aus den schnellen Runden, zum Aufstellen im eigenen Rechenzentrum |
| Dreikampf des Tages | Jeden Tag drei schnelle Runden, für alle gleich, mit Medaillen und Ergebnis zum Verschicken |
| Schnellsuche | Mit L oder Strg+K alles im Spiel finden und gleich dorthin springen, auch mit Tippfehlern |
| Chronik | Ein Buch, das die Geschichte der eigenen Firma von selbst mitschreibt, mit Randnotizen vom Team |
| Hotline | Mit wenigen Fragen herausfinden, was bei den Anrufenden wirklich klemmt, 24 Fälle |
| Fünfzig Hertz | Einen Tag lang das Stromnetz im Takt halten, mit Pumpspeicherwerk, Batterie und Vorhersage |
| Die Stadt | Jeder Kunde ein Haus, die Fenster leuchten, solange der Dienst läuft, und manchmal winkt jemand |
| Quizabend | 110 Fragen aus der echten Technik mit Erklärung, drei Joker, allein oder zu zweit an einem Gerät |
| Feste | Neun echte Feiertage mit Geschenk, Mützen fürs Team und geschmückten Fenstern |
| Geister | Die beste Runde jedes Zeitreise-Kapitels als Gegner, auch als kurzer Code für andere |
| Fernwartung | Zehn Aufträge an einer Kommandozeile mit 18 echten Befehlen, jede Antwort wird erklärt, mit Merkzettel; tippen oder antippen |
| Kabelsalat | Knobelspiel ohne Uhr: 24 Knoten entwirren, dazu jeden Tag einer für alle, spielbar mit Finger, Maus oder Tasten |
| Feierabend | Ruhiger Modus im Pausemenü: das eigene Rechenzentrum durchs Fenster, mit Wetter, Geräuschen zum Mischen, Timer und Katze |
| Eigene Servermarke | Modelle entwerfen, benennen, bepreisen und verkaufen, mit Testnoten, vier Käufergruppen, Neuauflagen und Grossaufträgen |
| Einsatz-Werkstatt | Eigene Kundeneinsätze bauen, einmal selbst lösen und als Code oder auf Toki weitergeben, mit der eigenen Zeit als Vorlage |
| Das zweite Buch | Nach der Karriere: Abspann mit eigenen Fotos und Zahlen, dann sieben Kapitel um das Haus mit dem Abstellraum, mit Stimmenzählung, offenem Tag und Abstimmung |
| Einrichten | 76 Möbel, Pflanzen, Lampen, Poster und Spielsachen, frei aufzustellen und zum Teil zu benutzen; gemütliche Räume heben die Laune im Büro; im Spielautomaten stecken drei kleine Spiele mit Rekordliste |
| Koop | 1 bis 4 Spieler in einem Raum mit Code, vier Rollen, Team-Aufträge, die nur zusammen gehen |
| Teilen | Rechenzentren auf Toki teilen, besuchen und als Sandkasten nachbauen |

Neues kommt nach und nach: Die Karriere schaltet es Stufe für Stufe frei, der Endlos-Modus nach der Grösse des
Rechenzentrums. Routine landet im Protokoll statt als Meldung.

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
| `ALLOWED_ORIGINS` | Server | Seiten, die sich verbinden dürfen, mit Komma getrennt, z. B. `https://data-center-simualtor.playtoki.app`. Leer = nur `localhost`. `*` = alle. |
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

Für eine neue Version: `version`, `update_title` und `notes` in `toki.json` anpassen, einen Eintrag in
[CHANGELOG.md](CHANGELOG.md) schreiben und auf `main` pushen – den Rest macht der Workflow.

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
| Zeitraffer 2× / 3× (nur solo) | T | Knopf unten rechts |
| Einen Knopf des Tablets direkt öffnen | 1 bis 9 und 0 (oder die Werkzeugknöpfe oben rechts) | im Tablet antippen |
| Zurück, Pause, Einstellungen, Koop | Esc | Pause-Knopf |

## Grafik

Die ganze Grafik ist Pixelgrafik, die im Code gezeichnet wird (`client/src/pix`): Räume, Racks, Server,
Kabel, Figuren, die grosse Rack-Ansicht und auch die Symbole der Oberfläche. Es gibt keine Bilddateien.

- Die Welt wird in kleiner Auflösung gemalt und um ganze Vielfache vergrössert, darum bleiben die Pixel
  auf jedem Bildschirm scharf.
- Die Schrift «DCS Pixel» ist eine eigene Pixelschrift. Ihre Buchstaben stehen in `client/src/pix/glyphs.ts`;
  nach einer Änderung baut `node scripts/font.mjs` die Datei `client/src/pix/pixel.ttf` neu (ein Test
  prüft, dass beides zusammenpasst und dass jeder Text des Spiels darstellbar ist).
- Die Weltkarte beruht auf den gemeinfreien Natural-Earth-Umrissen (1:50 Mio.) und steht als Bitmaske in
  `client/src/pix/worldmap.ts`. `scripts/worldmap.mjs` erzeugt sie neu (braucht world-atlas, topojson-client und
  d3-geo, die keine Abhängigkeiten des Spiels sind; Anleitung im Kopf des Skripts).
- Die Seewege des Schiffs in `shared/src/searoutes.ts` rechnet `node scripts/searoutes.mjs` aus dieser Karte aus, ohne Pakete;
  nötig nach jeder Änderung an den Häfen (`shared/src/ports.ts`) oder an der Karte.
- Unter «Einstellungen → Barrierefreiheit» gibt es Farben bei Farbschwäche (Grün wird Blau), grössere Schrift
  (wo der Bildschirm Platz hat) und «Kein Blinken».
- Unter «Einstellungen → Figur gestalten» kleidet man die eigene Figur ein (Jacke, Kopfbedeckung, Kleidung).
  Abzeichen schalten weitere Teile frei; im Koop sehen alle die Figur so.
- Unter «Einstellungen → Bildausschnitt» wählt man «Nah», «Normal» oder «Weit»: wie viel von der Halle
  auf den Bildschirm passt. Es wirkt sofort.


## Ton und Musik

Auch Geräusche und Musik entstehen im Code (WebAudio), es gibt keine Audiodateien. Die Musik wird gespielt,
während sie entsteht: `client/src/musicgen.ts` schreibt Takt für Takt die Noten (Akkord, Bass, Melodie,
leiser Rhythmus), `client/src/music.ts` spielt sie. Die Jahreszeit wählt die Tonart; bei einem Ansturm wird
die Musik lebhafter, bei Störungen spannender, danach wieder ruhig. In den Einstellungen hat sie einen
eigenen Schalter und Regler. Browser spielen Ton erst nach dem ersten Klick oder Antippen.

## Bestenlisten

Das Spiel meldet Punkte über `window.toki.score` an Toki (`client/src/scores.ts`); die Listen stehen in `toki.json`.

| Liste | Was zählt | Wann gemeldet |
| --- | --- | --- |
| Karriere: bester Tagesgewinn (Hauptliste) | Betriebsgewinn eines Spieltags in CHF: Einnahmen minus Strom, Miete, Gebühren und Strafen, ohne Einkäufe | am Ende jedes Spieltags |
| Endlos: bester Tagesgewinn | dasselbe, in Endlos-Spielen | am Ende jedes Spieltags |
| Schnellste Karriere | Spieltage bis alle 16 Stufen geschafft sind, weniger ist besser | beim Abschluss der letzten Stufe |
| Tages-Challenge (mit «Heute») | Einnahmen minus Vertragsstrafen in einem Spieltag, alle mit derselben Aufgabe | am Ende der Challenge, nur am selben UTC-Tag und nur solo |
| Sturmwache | Punkte einer Runde: jeder Kunde, der im Sturm online bleibt | am Ende der Runde, nur solo |
| Tages-Rätsel (mit «Heute») | ausgegebene CHF für das Bau-Rätsel des Tages, weniger ist besser | beim Lösen, nur am selben UTC-Tag |
| Einsatz des Tages (mit «Heute») | Zeit für den Kundeneinsatz des Tages, alle mit denselben Pannen, weniger ist besser | beim Erledigen, nur am selben UTC-Tag und nur solo |
| Firewall-Dienst | Punkte eines Dauerdiensts: jede richtige Entscheidung, mehr in einer Serie | am Ende des Diensts |

Toki behält je Person das beste Ergebnis. Der Finanz-Tab im Tablet zeigt den Betriebsgewinn und die eigenen
Rekorde. Im Tutorial und ausserhalb von Toki wird nichts gemeldet.

## Speicherstände

- Der Stand ist ein versioniertes JSON (`shared/src/save.ts`, mit Migration) und liegt im `localStorage`.
  Toki gleicht `localStorage` zwischen den Geräten eines Kontos selbst ab.
- Sechs Speicherplätze, automatisches Speichern alle 60 Sekunden und bei wichtigen Ereignissen.
- Export und Import als Datei im Hauptmenü unter «Spielstände».
- Im Koop schickt der Server den Stand regelmässig an alle; jeder behält eine Kopie in einem eigenen
  Speicherplatz und kann damit allein weiterspielen oder selbst wieder einen Raum öffnen.

## Mit Freunden testen

1. Schick den Link zum Spiel und bitte darum, 20 bis 30 Minuten ohne Hilfe zu spielen.
2. Danach: **Pause → Testbericht** (oder im Hauptmenü **Einstellungen → Testbericht**), die drei Fragen beantworten,
   **Bericht kopieren** und dir schicken. Klappt das Kopieren nicht von selbst, ist der Text markiert und lässt sich von
   Hand kopieren.
3. Spielt die nächste Person am selben Gerät, zuerst **Neu zählen** drücken.

Der Bericht zeigt, wie weit jemand kam, wo lange nichts Neues passierte, wo die Zeit hinging, welche Befehle abgelehnt
wurden und wo der letzte Besuch endete. Er enthält keine Namen, und das Spiel verschickt ihn nie von selbst.

## Tests

`npm test` führt rund 360 Tests in gut 60 Dateien aus (`npm run check` dazu Typprüfung und beide Builds):

- Simulation: Kompatibilität, RAID, Strom, USV, Temperatur, Netzwerk, SLA, Geld, Störungen, Standorte, Energie, KI,
  Quantencomputer, Sicherheit, Megaprojekte, Konkurrent, ruhiger Start
- Inhalte: Szenarien, Geschichten, Herausforderungen, Karten, Anstürme und Tagesaufträge haben gültige Daten und
  Texte in beiden Sprachen
- Balancing: Bezahlung der Dienste, Auslastung von Quantencomputern und Trainingsservern
- Karriere: ein automatischer Spieler (`shared/test/bot.ts`) spielt alle 16 Stufen durch und bewacht das Tempo
  (`BOT_DIFF=3 BOT_SEED=27 npx vitest run shared/test/career.test.ts --silent=false` zeigt den Verlauf)
- Spielstand: Umwandlung alter Stände, Prüfung kaputter Stände
- Teilen und Nachbauen: fremde Daten werden streng geprüft, ein Nachbau läuft ohne Alarm
- Server: Räume, Beitritt, Konflikte, Verbindungsabbruch, Wiederherstellung nach Neustart
- Bestenlisten: was wann an Toki gemeldet wird
- Projekt: `toki.json` gegen Tokis Regeln, Achievements, Bestenlisten, vollständige Übersetzungen, Zahlen in den
  Herausforderungstexten wie im Code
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
Roboter, das grosse Rack, den Grossrechner von 1970 und das Sonnensystem mit der Marskolonie. Vor den
Aufnahmen räumt das Skript Störungen, wartende Kunden und Meldungen weg, damit das Bild ruhig ist. Es braucht Playwright (kein Teil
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
