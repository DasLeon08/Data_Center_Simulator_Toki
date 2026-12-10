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
- **Kühlung läuft bei Stromausfall auf 60 % Notbetrieb** und hängt nicht an der USV: der Raum wird wärmer, aber ein kurzer Ausfall ist nicht automatisch ein Hitzetod; die Vorwarnung nennt die Räume, in denen die Notkühlung nicht reicht.
- **Räume erwärmen sich träge, und zwar unabhängig von ihrer Grösse:** die Wärmekapazität wächst mit der laufenden Last, sodass zwischen Ausfall der Kühlung und Notabschaltung immer rund eine Minute Reaktionszeit bleibt statt weniger Sekunden in vollen Räumen.
- **Jede Störung hat eine Vorwarnphase** (SMART-Warnung, schwankende Spannung, Wartungsmeldung …) und lässt sich oft schon in dieser Phase abwenden; neue Störungsarten kommen pro Karrierestufe genau einmal zuerst dran.
- **Kein Game Over:** Bei Geldmangel gibt es einen Bankkredit mit 3 % Tageszins statt einer Pleite, damit sich niemand festfährt.
- **Befehle prüfen die Nähe des Spielers** (5 m) nur bei Handgriffen; Menüaktionen (Shop, Forschung) gelten als Terminal-/Tablet-Bedienung.

## Speicherstand

- **Abgelegte Gegenstände statt getragener:** Beim Speichern wird alles, was jemand in der Hand hält, auf den Boden gelegt und lose Kabelenden entfallen, weil Spieler nicht Teil des Spielstands sind.
- **Sechs Speicherplätze, Solo-Spiele pausieren bei offenem Pausenmenü:** sechs Plätze reichen für Karriere, Endlos und ein paar Koop-Runden; die Pause gibt es nur solo, weil im Koop niemand die Zeit der anderen anhalten soll.
- **Koop-Kopien belegen einen normalen Speicherplatz** (wiedererkannt an der Spiel-ID): so kann jede Person das gemeinsame Rechenzentrum später allein weiterspielen oder selbst wieder als Raum öffnen.
- **Tutorial-Stände werden nicht gespeichert:** das Tutorial dauert rund zehn Minuten und soll keinen Speicherplatz belegen.

## Bedienung

- **Tasten:** E benutzen/stecken/einschieben, F aufheben/ablegen/herausziehen, Q Stromkabel, R Netzwerkkabel, G zeigen (Ping), Tab Tablet, Esc Pause, Shift rennen; der Auftrag nennt nur WASD, Maus und E/F, die übrigen Tasten ersparen Menüs für die häufigsten Handgriffe.
- **Tablet statt vieler Terminals:** Aufträge, Übersicht, Forschung, Ausbau und Finanzen sind überall auf dem Tablet erreichbar, **bestellen** kann man aber nur am Shop-Terminal, damit der Weg zum Terminal Teil des Kernloops bleibt, ohne dass man für jede Zahl durch die Räume laufen muss.
- **Fernwartung (IPMI) ist eine Forschung:** ohne sie konfiguriert man einen Server nur an seinem eigenen Bildschirm, mit ihr auch vom Tablet – das hält den frühen Kernloop körperlich und entlastet später grosse Rechenzentren.
- **Auf dem Handy erscheint der Joystick dort, wo der linke Daumen aufsetzt;** die Kontext-Knöpfe zeigen dieselben Aktionen wie die Tasten am PC, es gibt also keine reine Handy- oder PC-Funktion.
- **Im Hochformat erscheint ein Hinweis zum Drehen** statt eines gequetschten Bildes, weil Browser das Querformat nicht erzwingen lassen.
- **Der Zeiger wird am PC beim Klick ins Bild gefangen und von jedem Menü wieder freigegeben;** verliert der Browser die Zeigersperre (Esc), öffnet sich das Pausenmenü.

## Aussehen

- **Industrielles Aussehen («Leitstand»):** Stahlplatten mit Nieten, bernsteinfarbene Anzeigen, gelb-schwarze Warnstreifen und Drucktasten – aus vier vorgelegten Beispielen (Classic Tycoon, Neon, Toy Box, Industrial) ausgewählt.
- **Symbole sind eingebettete Strichzeichnungen (SVG) statt Emojis:** sie sehen auf jedem Gerät gleich aus und brauchen keine Bilddateien.
- **Nur Systemschriften, Zahlen in der Festbreitenschrift des Geräts:** nichts wird nachgeladen, der Build bleibt eigenständig.
- **Anzeigenleiste oben links mit Leuchtbalken** (Ruf, Raumtemperatur, vollstes Rack, Uplink): der Balken unter «Strom» zeigt das am stärksten belastete Rack, weil dessen Sicherung zuerst fällt.
- **Werkzeugknöpfe oben rechts und Zifferntasten 1–8 für die Tablet-Seiten:** am PC ist die Maus im Spiel gefangen, darum führt jede Seite auch über eine Taste; die Knöpfe zeigen, was dort wartet (Störungen, offene Aufträge, Lieferungen).
- **Die Werkzeugknöpfe erscheinen nur, wenn sie neben die Anzeigen passen;** auf schmalen Bildschirmen und Handys öffnet der Tablet-Knopf dieselben Seiten.
- **Titelbild mit laufendem Rechenzentrum im Hintergrund:** eine Kamerafahrt durch eine Beispielhalle, die nie simuliert oder gespeichert wird – so sieht man sofort, worum es geht.
- **Hauptmenü mit grossen Knöpfen und eigenen Fenstern für Spielstände und Co-op** statt einer langen Liste; ein neues Spiel nimmt den ersten freien Speicherplatz, ein bestimmter Platz lässt sich unter «Spielstände» wählen.
- **Räume mit Betonwänden, dunklem Sockel, gelber Linie, Farbstreifen und Türschild je Raum sowie gelben Ganglinien vor den Racks:** die Farben helfen bei der Orientierung zwischen den Räumen.
- **Finanzdiagramm mit zwei Farben (Blau für Einnahmen, Orange für Kosten) und einem Strich für den Vortag:** das Farbpaar ist auf Unterscheidbarkeit bei Farbfehlsichtigkeit geprüft, die genauen Zahlen stehen weiterhin in der Tabelle darunter.
- **Die Oberfläche wächst auf grossen Bildschirmen mit** (ab 1700 px Breite 125 %, ab 2400 px 160 %), damit sie in Full HD und 4K nicht verloren wirkt.

## 3D-Modelle und Grafikqualität

- **Modelle und Texturen entstehen weiterhin vollständig im Code, ohne zusätzliche Werkzeuge oder Modelldateien:** der Build bleibt klein und eigenständig, und es gibt nichts, das nachgeladen oder lizenziert werden müsste.
- **Jedes Modell ist ein einziges Gitter aus Quadern mit einer gemalten Bildtafel (Atlas):** Racks mit Schienen und Höheneinheiten, Server mit Laufwerksschächten, Switches mit der echten Anzahl Ports – und trotzdem nur ein Zeichenaufruf je Modellart, darum sind es jetzt weniger Zeichenaufrufe als vorher.
- **Kabel sind runde Schläuche, die über Kabeltrassen an der Decke laufen** statt gerader Striche quer durch den Raum: so erkennt man, was wohin führt, und die Halle sieht nach Rechenzentrum aus.
- **Gemaltes Schattenbild statt echter Schatten:** Lichtkegel unter den Lampen, dunkle Ecken und weiche Schatten um Racks und Möbel werden in ein Bild gemalt, das beim Zeichnen fast nichts kostet – Schattenkarten wären für Handys zu teuer.
- **Drei klar getrennte Stufen:** «Niedrig» zeichnet einfache Oberflächen mit halb so grossen Texturen, «Mittel» volle Texturen und leuchtende LEDs, «Hoch» zusätzlich Spiegelungen der Raumbeleuchtung, feines Relief und Kantenglättung – so entscheidet das Gerät, wie viel Aufwand es sich leisten kann.
- **Spiegelungen und Relief gibt es nur auf «Hoch»:** in der Messung kosteten sie ein Mehrfaches der einfachen Schattierung, während «Niedrig» und «Mittel» damit etwa so schnell bleiben wie vor dem Umbau.
- **Relief nur auf Racks, Geräten und Rolltor, nicht auf Boden, Wänden und Decke:** aus der Nähe sieht man es dort, auf den grossen Flächen kostete es nur Leistung.
- **«Automatisch» misst die Bildrate und nimmt selbst zurück** – zuerst die Spiegelungen, dann schrittweise die Auflösung: damit läuft das Spiel auch dort flüssig, wo die Geräteerkennung zu optimistisch war.
- **Ein Schritt zurück bleibt nur, wenn das Bild dadurch mindestens 12 % flüssiger wird:** ein Gerät, das die Bildrate selbst begrenzt (Stromsparmodus), soll nicht grundlos schlechter aussehen.
- **Die Qualität wechselt sofort, ohne Neuladen** (die Szene wird neu aufgebaut); nur die Kantenglättung braucht ein Neuladen, weil der Browser sie nach dem Start nicht mehr ändern lässt.
- **Neutrale statt filmische Farbwiedergabe bei den Spiegelungen:** Kabel- und LED-Farben tragen Information und sollen so bleiben, wie sie gemalt sind; die filmische Variante machte die Halle ausserdem zu dunkel.
- **Eine einzige, vereinfachte Raumumgebung für alle Spiegelungen:** eine eigene je Raum wäre genauer, kostet aber Ladezeit und Speicher für einen Unterschied, den man kaum sieht.
- **Titelbild, Banner und Screenshots werden mit fester Stufe «Hoch» aufgenommen:** auf dem langsamen Software-Renderer des Bildskripts würde «Automatisch» sonst zurückschalten.

## Modi und Balancing

- **Das Tutorial ist ein eigenes kleines Spiel** (eigener Raum, ein vorbereiteter Auftrag, keine Störungen) und wird vor dem ersten neuen Spiel angeboten statt erzwungen; danach geht es mit dem gerade angelegten Spiel weiter.
- **Der Tutorial-Auftrag verlangt Ausfalltoleranz,** damit man RAID 1 mit zwei Disks wirklich einrichten muss und nicht mit einer Einzeldisk durchkommt.
- **Karriere mit 16 Stufen;** jede Stufe hat zwei bis drei messbare Ziele und schaltet höchstens eine neue Störungsart frei (Disk, Netzteil, Lüfter, Klima, Stromausfall, DDoS), damit man jede einzeln kennenlernt.
- **Tempo per automatischem Testspieler gemessen:** ein Bot, der nur gültige Spielbefehle in menschlichem Tempo sendet, braucht für die ganze Karriere rund 20 bis 28 Spieltage (8 bis 11 Stunden Echtzeit); ein Test bewacht diese Spanne, Menschen brauchen spürbar länger.
- **Störungen kommen auf «Normal» anfangs etwa alle 12 und am Ende alle 5 Minuten, mit mindestens 2 Minuten Vorwarnung** («Schwer»: 80 Sekunden, mit Monitoring-Forschung jeweils eine Minute mehr): genug Zeit, um vom anderen Ende der Halle hinzulaufen.
- **Die USV trägt je Stufe 2 bis 100 kW und hält bei voller Last 200 Spielminuten;** wird sie überlastet, schaltet sie erst nach 30 Sekunden ab, und die Vorwarnung zum Stromausfall sagt ausdrücklich, wenn sie zu klein ist.
- **Schwierigkeit ändert Störungshäufigkeit, Vorwarnzeit und die laufenden Kosten (Miete, Strom und Gebühren: 80 %, 100 %, 125 %), nicht die Teilepreise oder Vergütungen:** so bleibt der Aufbau vergleichbar, und «Schwer» verlangt vor allem schnellere Reaktion und knappere Kalkulation.
- **Endlos:** Startkapital (CHF 5’000, 20’000, 100’000 oder 1 Mio.) und Schwierigkeit sind wählbar, zusätzlich gibt es dort «Friedlich» ganz ohne Störungen für reines Bauen; alle Räume, Dienste und Forschungen sind ohne Stufenziele verfügbar.

## Multiplayer

- **Bewegung meldet der Client, alles andere entscheidet der Server:** die eigene Position begrenzt der Server nur auf das Gebäude, weil eine Verzögerung beim Laufen das Spiel auf dem Handy unspielbar machen würde; Greifen, Stecken, Kaufen usw. gelten erst, wenn der Server sie annimmt.
- **Wer zuerst greift, bekommt das Teil;** die abgelehnte Person sieht als Einzige die Meldung «Das hat schon jemand in der Hand».
- **Raumcodes haben fünf Zeichen ohne verwechselbare Buchstaben** und passen damit zu `window.toki.room()`.
- **Der Server pausiert leere Räume und vergisst sie nach zehn Minuten;** der Stand lebt in den Kopien der Spieler.
- **Stürzt der Server ab oder schläft ein, stellt der erste zurückkehrende Client den Raum unter demselben Code aus seiner Kopie wieder her,** die anderen treten diesem Raum bei – so braucht der Server keine Datenbank.
- **Der Server schickt den ganzen Stand alle 60 Sekunden und zwei Sekunden nach wichtigen Ereignissen** (Kauf, Stufe, Vertrag) an alle; dazwischen nur Änderungen.
- **Beim Verlassen bleibt das eigene Lager nicht zurück:** was jemand trägt, wird abgelegt, lose Kabel werden eingezogen, die Person bleibt für die Rückkehr gemerkt (gleiche Farbe, gleicher Platz).
- **Erlaubte Seiten (`ALLOWED_ORIGINS`) sind standardmässig nur `localhost`;** `*` muss man bewusst setzen, damit ein fremder Client nicht versehentlich den eigenen Server benutzt.
- **Eine gemeinsame `.env` im Wurzelordner für Client und Server:** eine Datei ist für ein kleines Projekt leichter zu pflegen als zwei.

## Toki und Auslieferung

- **25 Achievements** (Toki erlaubt 30); die Liste liegt einmal in `shared/src/achievements.json`, und ein Test stellt sicher, dass `toki.json` genau dieselben Einträge enthält.
- **`toki.json` wird beim Build zusätzlich neben `index.html` gelegt** (ohne `folder`), damit auch der direkte Upload des Ordners `client/dist` alle Angaben findet.
- **Titelbild und Screenshots zeigen das englische Spiel:** Toki ist zweisprachig mit Englisch als Grundsprache; die Bilder stammen aus einem zu Ende gespielten Karrierestand, dessen Halle für die Aufnahme über normale Spielbefehle gefüllt wurde (`scripts/media.mjs`).
- **Bestenliste nach dem besten Tagesgewinn:** ein Tycoon hat kein Rundenende, darum zählt jeder abgeschlossene Spieltag als «Runde» – so steht man schon am ersten Abend auf der Liste und kann sich mit jedem Ausbau verbessern.
- **Gewertet wird der Betriebsgewinn eines Spieltags** (Einnahmen minus Strom, Miete, Gebühren und Strafen, ohne Einkäufe): er misst, wie gut das Rechenzentrum läuft, und bestraft niemanden dafür, am selben Tag zu investieren; Teile zu verkaufen zählt nicht als Einnahme, lässt sich also nicht ausnutzen.
- **Drei Listen:** die Hauptliste für die Karriere, eine eigene für Endlos (dort ist das Startkapital frei wählbar, ein Vergleich mit der Karriere wäre unfair) und «Schnellste Karriere» in Spieltagen für alle, die die 16 Stufen schaffen.
- **Alle Schwierigkeitsgrade der Karriere teilen sich eine Liste:** drei Listen je Wertung wären unübersichtlich; die Schwierigkeit ändert nur die laufenden Kosten und die Häufigkeit der Störungen, nicht die Bezahlung der Aufträge – «Leicht» hat damit einen kleinen Vorteil, der in Kauf genommen wird.
- **Im Koop bekommt jede Person im Raum das gemeinsame Ergebnis:** das Rechenzentrum wird zusammen betrieben, einen Einzelanteil gibt es nicht.
- **Gemeldet wird nur, was während des Spielens endet:** ein geladener Stand meldet vergangene Tage nicht erneut, damit alte Ergebnisse nicht als «diese Woche» auftauchen.
- **Die eigenen Rekorde merkt sich das Spiel im `localStorage`** (nicht im Spielstand): sie gehören zur Person wie die Liste auf Toki, nicht zu einem einzelnen Rechenzentrum.
- **Version `1.0`:** erste öffentliche Fassung. **Version `1.1`:** neues Aussehen der Oberfläche und der Räume, keine Änderung an Spielregeln oder Speicherständen. **Version `1.2`:** detailliertere 3D-Modelle und klar getrennte Qualitätsstufen, ebenfalls ohne Änderung an Spielregeln oder Speicherständen. **Version `1.3`:** Bestenlisten, der Spielstand bleibt unverändert.
- **Bilder in Tokis eigenen Formaten:** Titelbild 4:3 (so schneidet Toki die Spielkarten zu), Banner 2:1 für die Startseite und Screenshots in 16:9 – damit schneidet Toki nichts Wichtiges ab.
- **Vier Screenshots statt fünf, ohne das Handybild:** Toki zeigt höchstens vier und alle in 16:9, das schmale Handyformat wäre an den Rändern beschnitten worden.
- **Das Banner liegt in `store/` und nicht im Build:** `toki.json` kennt kein Feld dafür, es wird auf Toki von Hand hochgeladen und soll den Upload nicht unnötig vergrössern.
