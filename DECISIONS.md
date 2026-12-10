# Entscheide

Alles, was der Auftrag offen liess, ist hier mit einem Satz Begründung festgehalten.

## Projekt und Git

- **Branches:** Entwickelt wird auf `main`, `backup` wird nach jedem Checkpoint auf den Stand von `main` gesetzt, `legacy` zeigt auf den allerersten Commit (Projektgerüst), weil es noch keine ältere Version gibt; zusätzlich spiegelt `claude/vigilant-heisenberg-ixtj94` den Stand von `main`, weil die Arbeitsumgebung diesen Branch für die Sitzung vorsieht.
- **Monorepo mit npm-Workspaces** (`shared`, `client`, `server`): keine zusätzlichen Werkzeuge nötig, und `npm run build` im Wurzelordner baut genau den Client, den Toki (`toki-upload.mjs --build`) erwartet.
- **`shared` wird als TypeScript-Quelltext eingebunden** (kein eigener Build-Schritt): Vite und esbuild übersetzen es direkt, das spart einen Fehlerpfad.
- **`toki.json` liegt im Wurzelordner mit `"folder": "client/dist"`:** so funktioniert sowohl der manuelle Upload als auch «From GitHub» auf Toki ohne Sonderkonfiguration.

## Simulation

- **Zeit:** 1 echte Sekunde = 1 Spielminute, ein Spieltag dauert 24 Minuten; damit sind Bootzeiten, USV-Laufzeiten und Störungen in Sekunden spürbar und Verträge laufen über Stunden.
- **SLA-Messung:** Die Verfügbarkeit wird ehrlich über ein gleitendes Fenster von 7 Spieltagen gerechnet (99 % = rund 100 Minuten Ausfall, 99.9 % = 10 Minuten, 99.99 % = 1 Minute), damit hohe SLAs wirklich Redundanz (RAID, doppeltes Netzteil, USV) erzwingen.
- **Verschlechterter Dienst zählt anteilig als Ausfall** (Qualität unter 90 %): so frisst ein überlasteter Uplink das SLA-Budget langsam statt schlagartig.
- **Ein Server pro Auftrag:** hält die Zuweisung auf dem Handy bedienbar; grosse Aufträge verlangen dafür grosse Maschinen.
- **Wirtschaft abstrahiert:** Der Strompreis (CHF 2.50/kWh) ist bewusst unrealistisch hoch, damit Strom und Kühlung bei den Spielpreisen der Aufträge 5–15 % der Einnahmen ausmachen und Effizienz eine Rolle spielt.
- **Jeder Auftrag ist erfüllbar:** Der Generator prüft gegen eine Referenzkonfiguration aus den bereits erforschten Teilen und stuft sonst herunter; die Vergütung deckt die Hardware in höchstens gut zwei Spieltagen.
- **Kabel kosten nichts und sind unbegrenzt, knapp sind die Ports** (PDU-Dosen, Switch-Ports, Uplink-Ports): das Stecken bleibt Handarbeit, ohne dass man Kabel nachbestellen muss.
- **Stromkabel reichen nur bis zur PDU im selben Rack, Netzwerkkabel überallhin:** das macht die Rack-Planung relevant, ohne Laufwege zum Switch zu bestrafen.
- **Alle Anschlüsse sind an der Front:** man muss nie hinter ein Rack laufen, was in First-Person auf dem Handy mühsam wäre.
- **Einzelteile sind nach dem Auspacken ein gemeinsames Lager an der Werkbank** (keine einzelnen 3D-Objekte pro RAM-Riegel); physisch getragen werden Kisten, Server, Switches und Ersatzteile – das hält Koop-Synchronisation und Touch-Bedienung einfach.
- **Falsche Teile lassen sich einbauen, solange sie mechanisch passen** (falscher Sockel, falscher RAM-Typ, zu schwaches Netzteil): der Fehler zeigt sich erst beim Selbsttest am Bildschirm, wie verlangt; nur volle Slots/Schächte blockieren sofort.
- **Ein Array pro Server über alle Disks;** Änderungen an Disks oder RAID-Level löschen System und Dienst, damit RAID-Entscheide Gewicht haben.
- **Harte Abschaltung** (Stromverlust, Überhitzung) erzwingt beim nächsten Start eine Dateisystemprüfung und beschädigt selten eine Disk: sauberes Herunterfahren bei Stromausfall lohnt sich.
- **Kühlung läuft bei Stromausfall auf 40 % Notbetrieb** und hängt nicht an der USV: der Raum wird wärmer, aber ein kurzer Ausfall ist nicht automatisch ein Hitzetod.
- **Jede Störung hat eine Vorwarnphase** (SMART-Warnung, schwankende Spannung, Wartungsmeldung …) und lässt sich oft schon in dieser Phase abwenden; neue Störungsarten kommen pro Karrierestufe genau einmal zuerst dran.
- **Kein Game Over:** Bei Geldmangel gibt es einen Bankkredit mit 3 % Tageszins statt einer Pleite, damit sich niemand festfährt.
- **Befehle prüfen die Nähe des Spielers** (5 m) nur bei Handgriffen; Menüaktionen (Shop, Forschung) gelten als Terminal-/Tablet-Bedienung.

## Speicherstand

- **Abgelegte Gegenstände statt getragener:** Beim Speichern wird alles, was jemand in der Hand hält, auf den Boden gelegt und lose Kabelenden entfallen, weil Spieler nicht Teil des Spielstands sind.
