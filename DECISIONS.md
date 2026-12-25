# Entscheide

Alles, was der Auftrag offen liess, steht hier mit einem Satz Begründung, nach Themen geordnet. In Klammern
steht die Version, seit der ein Abschnitt gilt. Hat eine spätere Version etwas geändert, steht der heutige Stand
dabei. Was jede Version gebracht hat, zeigt [CHANGELOG.md](CHANGELOG.md).

1. [Grundlagen](#1-grundlagen): Projekt und Git · Simulation · Speicherstand · Multiplayer · Toki und Auslieferung · Rollen im Koop · Team-Aufträge im Koop
2. [Bedienung und Aussehen](#2-bedienung-und-aussehen): Bedienung · Aussehen · Pixelgrafik · Komfort: Auto-Zuweisung, Filter und Sammel-Aktionen · Karte und Schnellreise · Lexikon, Hinweise und Meldungs-Verlauf · Automatischer Ersatzteil-Nachschub · Zeitraffer · Komfort: Übersicht bei viel Inhalt · Komfort II · Weniger Meldungen · Neuspieler-Durchgang · Lange Listen · Erste Stunden geprüft · Musik aus Code · Zeitraffer-Rückblick · Figur gestalten · Barrierefreiheit · Aufgeräumtes Tablet · Musik mit eigenem Stil · Schnellsuche · Was ist neu?
3. [Spielarten und Balancing](#3-spielarten-und-balancing): Modi und Balancing · Sandkasten und Szenarien · Balancing-Runde · Ruhiger Start im Endlos-Modus · Test-Bot mit Grafikkarten, Ökostrom, Fernstandorten und KI · Saubere Tage im Fenster · Test-Bot: wartende Aufträge zählen mit · Tages-Challenge · Bau-Rätsel · Rätsel-Werkstatt · Sturmwache · Kundeneinsätze · Geschichte in der Karriere · Zeitreise · Duell in der Zeitreise · Firewall-Dienst · Zeitreise 1986 · Einsatz des Tages · Das zweite Buch und der Abspann · Zeitreise 2040 · Einsatz-Werkstatt · Kabelsalat · Fernwartung · Geister in der Zeitreise · Ruths Quizabend · Fünfzig Hertz · Hotline · Dreikampf des Tages · Szenario-Werkstatt · Kochbuch der Pannen · Aufgeschraubt · Datenreise
4. [Hardware](#4-hardware): Zuverlässigkeit, GPU-Ausfälle und Baupläne · Roboter · Volle KI-Racks · Mehr Grafikkarten · Neue Hardware · Container aus Übersee
5. [Standorte](#5-standorte): Zweiter Standort · KI-Campus · Mehr Standorte · Unterwasser-Rechenzentrum · Stadt, Bunker, Island und Wüste · Echte Weltkarte und zweite Standorte · Mondbasis · Rechenzentrums-Schiff · Auf See · Sonnensystem und Marskolonie
6. [Strom und Umwelt](#6-strom-und-umwelt): Strom, Wetter und Statistik · Eigenes Kraftwerk · Jahreszeiten · Katastrophennacht · Wetterstation
7. [Kunden und Aufträge](#7-kunden-und-aufträge): Kunden-Ereignisse, Ausschreibungen, GPU-Cloud und Sicherheit · Neue Kunden, Messe und Gebrauchtmarkt · Tägliche Aufträge und Spotmarkt · Kunden-Geschichten und Firma · Banken und Wetter-Simulationen · Kundenbewertungen · Die Stadt
8. [KI und Quantenrechner](#8-ki-und-quantenrechner): Eigene KI · Quantenrechner · Quantencomputer und Trainingsaufträge
9. [Firma und Spätspiel](#9-firma-und-spätspiel): Büro und Team · Entscheidungs-Karten · Rechenzentrums-Preis · Megaprojekte · Konkurrent · Übernahme des Rivalen · Leben im Rechenzentrum · Team mit Charakter · Einrichten · Spielautomat · Die Serverpost · Live-Auktion · Eigene Servermarke · Szenen zu zweit · Chronik · Schnuppertag · Nachtrunde
10. [Belohnungen](#10-belohnungen): Offline-Einnahmen · Herausforderungen · Abzeichen · Fundstücke · Die Katze · Feste an echten Feiertagen · Pokale aus den schnellen Runden · Lebendige Anzeigen · Hausmuseum
11. [Teilen auf Toki](#11-teilen-auf-toki): Rechenzentren teilen · Nachbauen · Fotomodus
12. [Mehr Inhalt](#12-mehr-inhalt): Szenarien, Karten, Anstürme und mehr · Feierabend
13. [Qualität](#13-qualität): Leistung und Flüssigkeit · Qualitätsrunde · Gesamtprüfung · Spätes Spiel geprüft · Kündigungen und Schwierigkeit geprüft · Qualitätsrunde: Fehler und Balance · Testbericht · Ruhe-Runde · Nur die gewählte Sprache laden

## 1. Grundlagen

### Projekt und Git

- **Branches:** Entwickelt wird auf `main`, `backup` wird nach jedem Checkpoint auf den Stand von `main` gesetzt, `legacy` zeigte anfangs auf das Projektgerüst und hält seit der Umstellung auf Pixelgrafik die letzte 3D-Fassung (Version 1.3), damit die alte Version jederzeit wieder gebaut werden kann; zusätzlich spiegelt `claude/vigilant-heisenberg-ixtj94` den Stand von `main`, weil die Arbeitsumgebung diesen Branch für die Sitzung vorsieht.
- **Monorepo mit npm-Workspaces** (`shared`, `client`, `server`): keine zusätzlichen Werkzeuge nötig, und `npm run build` im Wurzelordner baut genau den Client, den Toki hochlädt (`client/dist`).
- **`shared` wird als TypeScript-Quelltext eingebunden** (kein eigener Build-Schritt): Vite und esbuild übersetzen es direkt, das spart einen Fehlerpfad.
- **`toki.json` liegt im Wurzelordner mit `"folder": "client/dist"`:** so funktioniert sowohl der manuelle Upload als auch «From GitHub» auf Toki ohne Sonderkonfiguration.
- **Doku in drei Dateien:** die README erklärt Einrichten und Betrieb, DECISIONS.md die Entscheide nach Themen, CHANGELOG.md die Versionen – so steht jede Art von Auskunft an genau einem Ort, und die README bleibt kurz.

### Simulation

- **Zeit:** 1 echte Sekunde = 1 Spielminute, ein Spieltag dauert 24 Minuten; damit sind Bootzeiten, USV-Laufzeiten und Störungen in Sekunden spürbar und Verträge laufen über Stunden.
- **SLA-Messung:** Die Verfügbarkeit wird ehrlich über ein gleitendes Fenster von 7 Spieltagen gerechnet (99 % = rund 100 Minuten Ausfall, 99.9 % = 10 Minuten, 99.99 % = 1 Minute), damit hohe SLAs wirklich Redundanz (RAID, doppeltes Netzteil, USV) erzwingen.
- **Verschlechterter Dienst zählt anteilig als Ausfall** (Qualität unter 90 %): so frisst ein überlasteter Uplink das SLA-Budget langsam statt schlagartig.
- **Mehrere Aufträge pro Server, aber nur mit demselben Dienst** (ab Version 2.1): ein Server hat weiterhin ein Betriebssystem und einen Dienst, darauf laufen beliebig viele Aufträge, die diesen Dienst verlangen – so bleibt die Einrichtung (RAID, System, Dienst) einmalig und verständlich, und kleine Aufträge müssen keine eigene Maschine mehr belegen.
- **CPU-Kerne, RAM und Speicher werden geteilt, alles andere gilt pro Auftrag:** die Summe der Kerne, des RAMs und der Terabytes muss in den Server passen, während Takt, Disk-Typ, Ausfalltoleranz, Netzwerkkarte und Betriebssystem jeder Auftrag für sich verlangt; der Netzwerkverkehr addiert sich ohnehin im Netzwerkmodell. Das macht grosse Maschinen lohnend, ohne dass man die Last einzelner Dienste simulieren muss.
- **Aufträge werden in der Reihenfolge der Zuweisung bedient:** baut man später Teile aus und reicht der Server nicht mehr für alle, fällt der zuletzt zugewiesene zuerst aus – das ist vorhersehbar und am Bildschirm mit Grund angezeigt; die Qualität des Servers ist die schlechteste seiner Aufträge.
- **Wirtschaft abstrahiert:** Der Strompreis (CHF 2.50/kWh) ist bewusst unrealistisch hoch, damit Strom und Kühlung bei den Spielpreisen der Aufträge 5–15 % der Einnahmen ausmachen und Effizienz eine Rolle spielt.
- **Jeder Auftrag ist erfüllbar:** Der Generator prüft gegen eine Referenzkonfiguration aus den bereits erforschten Teilen und stuft sonst herunter; die Vergütung deckt die Hardware in höchstens gut zwei Spieltagen.
- **Kabel kosten nichts und sind unbegrenzt, knapp sind die Ports** (PDU-Dosen, Switch-Ports, Uplink-Ports): das Stecken bleibt Handarbeit, ohne dass man Kabel nachbestellen muss.
- **Stromkabel reichen nur bis zur PDU im selben Rack, Netzwerkkabel überallhin:** das macht die Rack-Planung relevant, ohne Laufwege zum Switch zu bestrafen.
- **Alle Anschlüsse sind an der Front:** man muss nie hinter ein Rack laufen, und die grosse Rack-Ansicht kommt mit einer einzigen Seite aus.
- **Einzelteile sind nach dem Auspacken ein gemeinsames Lager an der Werkbank** (keine einzelnen Objekte pro RAM-Riegel); physisch getragen werden Kisten, Server, Switches und Ersatzteile – das hält Koop-Synchronisation und Touch-Bedienung einfach.
- **Falsche Teile lassen sich einbauen, solange sie mechanisch passen** (falscher Sockel, falscher RAM-Typ, zu schwaches Netzteil): der Fehler zeigt sich erst beim Selbsttest am Bildschirm, wie verlangt; nur volle Slots/Schächte blockieren sofort.
- **Ein Array pro Server über alle Disks;** Änderungen an Disks oder RAID-Level löschen System und Dienst, damit RAID-Entscheide Gewicht haben.
- **Harte Abschaltung** (Stromverlust, Überhitzung) erzwingt beim nächsten Start eine Dateisystemprüfung und beschädigt selten eine Disk: sauberes Herunterfahren bei Stromausfall lohnt sich.
- **Kühlung läuft bei Stromausfall auf 60 % Notbetrieb** und hängt nicht an der USV: der Raum wird wärmer, aber ein kurzer Ausfall ist nicht automatisch ein Hitzetod; die Vorwarnung nennt die Räume, in denen die Notkühlung nicht reicht.
- **Räume erwärmen sich träge, und zwar unabhängig von ihrer Grösse:** die Wärmekapazität wächst mit der laufenden Last, sodass zwischen Ausfall der Kühlung und Notabschaltung immer rund eine Minute Reaktionszeit bleibt statt weniger Sekunden in vollen Räumen.
- **Jede Störung hat eine Vorwarnphase** (SMART-Warnung, schwankende Spannung, Wartungsmeldung …) und lässt sich oft schon in dieser Phase abwenden; neue Störungsarten kommen pro Karrierestufe genau einmal zuerst dran.
- **Kein Game Over:** Bei Geldmangel gibt es einen Bankkredit mit 3 % Tageszins statt einer Pleite, damit sich niemand festfährt.
- **Befehle prüfen die Nähe des Spielers** (5 m) nur bei Handgriffen; Menüaktionen (Shop, Forschung) gelten als Terminal-/Tablet-Bedienung.

### Speicherstand

- **Abgelegte Gegenstände statt getragener:** Beim Speichern wird alles, was jemand in der Hand hält, auf den Boden gelegt und lose Kabelenden entfallen, weil Spieler nicht Teil des Spielstands sind.
- **Sechs Speicherplätze, Solo-Spiele pausieren bei offenem Pausenmenü:** sechs Plätze reichen für Karriere, Endlos und ein paar Koop-Runden; die Pause gibt es nur solo, weil im Koop niemand die Zeit der anderen anhalten soll.
- **Koop-Kopien belegen einen normalen Speicherplatz** (wiedererkannt an der Spiel-ID): so kann jede Person das gemeinsame Rechenzentrum später allein weiterspielen oder selbst wieder als Raum öffnen.
- **Tutorial-Stände werden nicht gespeichert:** das Tutorial dauert rund zehn Minuten und soll keinen Speicherplatz belegen.

### Multiplayer

- **Bewegung meldet der Client, alles andere entscheidet der Server:** die eigene Position begrenzt der Server nur auf das Gebäude, weil eine Verzögerung beim Laufen das Spiel auf dem Handy unspielbar machen würde; Greifen, Stecken, Kaufen usw. gelten erst, wenn der Server sie annimmt.
- **Wer zuerst greift, bekommt das Teil;** die abgelehnte Person sieht als Einzige die Meldung «Das hat schon jemand in der Hand».
- **Raumcodes haben fünf Zeichen ohne verwechselbare Buchstaben** und passen damit zu `window.toki.room()`.
- **Der Server pausiert leere Räume und vergisst sie nach zehn Minuten;** der Stand lebt in den Kopien der Spieler.
- **Stürzt der Server ab oder schläft ein, stellt der erste zurückkehrende Client den Raum unter demselben Code aus seiner Kopie wieder her,** die anderen treten diesem Raum bei – so braucht der Server keine Datenbank.
- **Der Server schickt den ganzen Stand alle 60 Sekunden und zwei Sekunden nach wichtigen Ereignissen** (Kauf, Stufe, Vertrag) an alle; dazwischen nur Änderungen.
- **Beim Verlassen bleibt das eigene Lager nicht zurück:** was jemand trägt, wird abgelegt, lose Kabel werden eingezogen, die Person bleibt für die Rückkehr gemerkt (gleiche Farbe, gleicher Platz).
- **Erlaubte Seiten (`ALLOWED_ORIGINS`) sind standardmässig nur `localhost`;** `*` muss man bewusst setzen, damit ein fremder Client nicht versehentlich den eigenen Server benutzt.
- **Eine gemeinsame `.env` im Wurzelordner für Client und Server:** eine Datei ist für ein kleines Projekt leichter zu pflegen als zwei.

### Toki und Auslieferung

- **30 Achievements** (das Maximum von Toki); die Liste liegt einmal in `shared/src/achievements.json`, und ein Test stellt sicher, dass `toki.json` genau dieselben Einträge enthält.
- **`toki.json` wird beim Build zusätzlich neben `index.html` gelegt** (ohne `folder`), damit auch der direkte Upload des Ordners `client/dist` alle Angaben findet.
- **Titelbild und Screenshots zeigen das englische Spiel:** Toki ist zweisprachig mit Englisch als Grundsprache; die Screenshots stammen aus einem zu Ende gespielten Karrierestand, Titelbild und Banner aus der Beispielhalle des Titelbildschirms (`scripts/media.mjs`). Ab Version 2.6 zeigen Titelbild und erster Screenshot auch einen Wartungsroboter, der vierte Screenshot die eigene KI statt der Auftragsliste – die neuen Seiten des Spiels sollen auf Toki sichtbar sein. Seit 9.3.1 zeigt der vierte Screenshot die Karte mit allen Standorten und Megaprojekten (die meisten fertig, einige im Bau); vor den Aufnahmen beruhigt das Skript die Szene: Der alte Spielstand bringt Störungen, wartende Kunden, eine volle Leitung und Freischalt-Hinweise mit, die Meldungen kommen zu zufälligen Zeitpunkten, und Entscheidungskarten sind aus. Alles davon gibt es im Spiel, aber auf einem Werbebild verdeckten sie, worum es geht.
- **Bestenliste nach dem besten Tagesgewinn:** ein Tycoon hat kein Rundenende, darum zählt jeder abgeschlossene Spieltag als «Runde» – so steht man schon am ersten Abend auf der Liste und kann sich mit jedem Ausbau verbessern.
- **Gewertet wird der Betriebsgewinn eines Spieltags** (Einnahmen minus Strom, Miete, Gebühren und Strafen, ohne Einkäufe): er misst, wie gut das Rechenzentrum läuft, und bestraft niemanden dafür, am selben Tag zu investieren; Teile zu verkaufen zählt nicht als Einnahme, lässt sich also nicht ausnutzen.
- **Drei Listen:** die Hauptliste für die Karriere, eine eigene für Endlos (dort ist das Startkapital frei wählbar, ein Vergleich mit der Karriere wäre unfair) und «Schnellste Karriere» in Spieltagen für alle, die die 16 Stufen schaffen. Seit 10.0 kommt die Tages-Challenge als vierte Liste dazu (siehe «Tages-Challenge»).
- **Alle Schwierigkeitsgrade der Karriere teilen sich eine Liste:** drei Listen je Wertung wären unübersichtlich; die Schwierigkeit ändert nur die laufenden Kosten und die Häufigkeit der Störungen, nicht die Bezahlung der Aufträge – «Leicht» hat damit einen kleinen Vorteil, der in Kauf genommen wird.
- **Im Koop bekommt jede Person im Raum das gemeinsame Ergebnis:** das Rechenzentrum wird zusammen betrieben, einen Einzelanteil gibt es nicht.
- **Gemeldet wird nur, was während des Spielens endet:** ein geladener Stand meldet vergangene Tage nicht erneut, damit alte Ergebnisse nicht als «diese Woche» auftauchen.
- **Die eigenen Rekorde merkt sich das Spiel im `localStorage`** (nicht im Spielstand): sie gehören zur Person wie die Liste auf Toki, nicht zu einem einzelnen Rechenzentrum.
- **Bilder in Tokis eigenen Formaten:** Titelbild 4:3 (so schneidet Toki die Spielkarten zu), Banner 2:1 für die Startseite und Screenshots in 16:9 – damit schneidet Toki nichts Wichtiges ab.
- **Vier Screenshots statt fünf, ohne das Handybild:** Toki zeigt höchstens vier und alle in 16:9, das schmale Handyformat wäre an den Rändern beschnitten worden.
- **Das Banner liegt in `store/` und nicht im Build:** `toki.json` kennt kein Feld dafür, es wird auf Toki von Hand hochgeladen und soll den Upload nicht unnötig vergrössern.

### Rollen im Koop (10.3)

- **Jede Person kann eine Rolle wählen,** im Team-Reiter des Tablets direkt unter dem Raumcode. Alle sehen bei den Spielern, wer welche Rolle hat. So teilt man sich die Arbeit, ohne viel abzusprechen.
- **Vier Rollen, jede für das, was man selbst tut:**
  - Technik: RAID, Betriebssystem, Dienst und Wiederherstellung, die man startet, gehen 25 % schneller.
  - Logistik: Man geht 15 % schneller, und was man bestellt, kommt 25 % früher.
  - Vertrieb: Aufträge, die man annimmt, zahlen 5 % mehr.
  - Forschung: Solange man mitspielt, forscht das ganze Team 10 % schneller (einmal, auch wenn zwei diese Rolle haben).
- **Anders als das Büro-Team:** Die Angestellten im Büro helfen allen und kosten Lohn. Eine Rolle hilft bei den eigenen Handgriffen, kostet nichts und ist bewusst kleiner. Beides zusammen wirkt.
- **Nur im Koop:** Rollen zählen, solange mindestens zwei Personen online sind. So bleibt ein Solospiel ausgeglichen, und ein Koop-Spielstand, den man später allein weiterspielt, bekommt keine Gratis-Vorteile. Der Reiter sagt, ob die Rollen gerade wirken.
- **Standard: keine Rolle.** Niemand muss etwas wählen. Es gibt keine Meldung, die dazu drängt.
- **Geprüft** mit `shared/test/roles.test.ts` (jede Wirkung, nur mit zwei Personen, Forschung nur einmal) und im Browser auf einem echten Server: Rolle wählen, die andere Person sieht sie, die Bestellung der Logistik-Person kommt früher (29 statt 39 Sekunden), am Handy passt die Auswahl.

### Team-Aufträge im Koop (12.3)

- **Warum:** Im Koop teilten sich bis zu vier Leute eine Kasse, arbeiteten aber nebeneinander her. Team-Aufträge sind die
  ersten Aufgaben, die alleine gar nicht gehen.
- **Drei Arten, jede verlangt etwas anderes.** «Schwertransport»: zu zweit einen Block durch die Türen in den hintersten
  Raum tragen, er rutscht bei mehr als 2,9 m Abstand. «Alle zugleich»: vier Runden lang drei Sekunden gleichzeitig auf den
  leuchtenden Feldern stehen, ein Feld pro Person. «Server-Staffel»: ein Server geht von Hand zu Hand (bauen, einbauen,
  Strom stecken, nie zweimal hintereinander dieselbe Person).
- **Nur Bewegung und bekannte Handgriffe.** Es braucht keinen Chat und keine neuen Tasten und geht am Handy gleich gut:
  Gehen und die Aktionstaste reichen.
- **Freiwillig und ohne Strafe.** Etwa alle acht Minuten kommt ein Angebot, höchstens eins gleichzeitig. Ablehnen,
  Aufgeben und Scheitern kosten nichts. Wer mehr will, startet im Tablet unter «Firma → Mitspieler» selbst einen, mit
  drei Minuten Pause dazwischen, damit es keine Geldmaschine wird.
- **Verbindungsabbruch ist kein Scheitern.** Ist nur noch eine Person da, steht die Uhr still; nach 40 Sekunden endet der
  Auftrag ohne Wertung.
- **Belohnung für beide Seiten:** eine Stunde Einnahmen (in weniger als der halben Zeit das Anderthalbfache), etwas Ruf und
  eine Teamstufe. Jede der fünf Stufen bringt 2 % mehr von allen Kunden, aber nur, solange zwei oder mehr spielen: Allein
  gespielte Stände werden dadurch weder besser noch schlechter.
- **Die Kiste gleitet mit den Figuren.** Der Server rechnet ihre Lage viermal pro Sekunde, gezeichnet wird sie in der Mitte
  der beiden Figuren, wie man sie gerade sieht; so ruckelt nichts.
- **Nicht in Tutorial, Szenarien, Rätseln und Sandbox.** Dort würde die Prämie das Ergebnis verfälschen.

## 2. Bedienung und Aussehen

### Bedienung

- **Tasten:** E benutzen/stecken/einschieben, F aufheben/ablegen/herausziehen, Q Stromkabel, R Netzwerkkabel, G zeigen (Ping), Tab Tablet, Esc Pause, Shift rennen; der Auftrag nennt nur WASD, Maus und E/F, die übrigen Tasten ersparen Menüs für die häufigsten Handgriffe.
- **Tablet statt vieler Terminals:** Aufträge, Übersicht, Forschung, Ausbau und Finanzen sind überall auf dem Tablet erreichbar, **bestellen** kann man aber nur am Shop-Terminal, damit der Weg zum Terminal Teil des Kernloops bleibt, ohne dass man für jede Zahl durch die Räume laufen muss.
- **Fernwartung (IPMI) ist eine Forschung:** ohne sie konfiguriert man einen Server nur an seinem eigenen Bildschirm, mit ihr auch vom Tablet – das hält den frühen Kernloop körperlich und entlastet später grosse Rechenzentren.
- **Auf dem Handy erscheint der Joystick dort, wo der linke Daumen aufsetzt;** die Kontext-Knöpfe zeigen dieselben Aktionen wie die Tasten am PC, es gibt also keine reine Handy- oder PC-Funktion.
- **Im Hochformat erscheint ein Hinweis zum Drehen** statt eines gequetschten Bildes, weil Browser das Querformat nicht erzwingen lassen.
- **Seit 2.0 bleibt der Mauszeiger frei:** in der Ansicht von oben zeigt man mit der Maus auf Dinge und klickt sie an, eine Zeigersperre wie in First-Person würde nur stören.

### Aussehen

- **Industrielles Aussehen («Leitstand»):** Stahlplatten mit Nieten, bernsteinfarbene Anzeigen, gelb-schwarze Warnstreifen und Drucktasten – aus vier vorgelegten Beispielen (Classic Tycoon, Neon, Toy Box, Industrial) ausgewählt.
- **Symbole sind eingebettete Zeichnungen statt Emojis:** sie sehen auf jedem Gerät gleich aus und brauchen keine Bilddateien (seit 2.0 als Pixelbilder, siehe unten).
- **Keine nachgeladenen Schriften:** bis 1.3 Systemschriften, seit 2.0 eine eigene, im Build enthaltene Pixelschrift (siehe unten).
- **Anzeigenleiste oben links mit Leuchtbalken** (Ruf, Raumtemperatur, vollstes Rack, Uplink): der Balken unter «Strom» zeigt das am stärksten belastete Rack, weil dessen Sicherung zuerst fällt.
- **Werkzeugknöpfe oben rechts und Zifferntasten 1–9 für die Tablet-Seiten:** jede Seite ist mit einem Klick oder einer Taste erreichbar; die Knöpfe zeigen, was dort wartet (Störungen, offene Aufträge, Lieferungen).
- **Die Werkzeugknöpfe erscheinen nur, wenn sie neben die Anzeigen passen;** auf schmalen Bildschirmen und Handys öffnet der Tablet-Knopf dieselben Seiten.
- **Titelbild mit laufendem Rechenzentrum im Hintergrund:** eine langsame Fahrt über eine Beispielhalle mit arbeitenden Technikern, die nie simuliert oder gespeichert wird – so sieht man sofort, worum es geht.
- **Hauptmenü mit grossen Knöpfen und eigenen Fenstern für Spielstände und Co-op** statt einer langen Liste; ein neues Spiel nimmt den ersten freien Speicherplatz, ein bestimmter Platz lässt sich unter «Spielstände» wählen.
- **Räume mit Betonwänden, dunklem Sockel, gelber Linie, Farbstreifen und Türschild je Raum sowie gelben Ganglinien vor den Racks:** die Farben helfen bei der Orientierung zwischen den Räumen.
- **Finanzdiagramm mit zwei Farben (Blau für Einnahmen, Orange für Kosten) und einem Strich für den Vortag:** das Farbpaar ist auf Unterscheidbarkeit bei Farbfehlsichtigkeit geprüft, die genauen Zahlen stehen weiterhin in der Tabelle darunter.
- **Die Oberfläche wächst auf grossen Bildschirmen mit**, damit sie in Full HD und 4K nicht verloren wirkt (seit 2.0 in ganzen Pixelstufen, siehe unten).

### Pixelgrafik (seit 2.0)

- **Ansicht von oben, leicht schräg (3/4-Ansicht):** man sieht Racks, Wege und Mitspieler zugleich und behält die Übersicht über ganze Räume – aus den vorgelegten Varianten gewählt («Von oben + Rack gross»).
- **Farbwelt «Werkhalle»:** grauer Beton, dunkle Racks, gelbe Bodenlinien und bernsteinfarbene Anzeigen – aus den vorgelegten Varianten gewählt; sie passt zur bisherigen Oberfläche im Leitstand-Stil.
- **Die Spielregeln, der Server und das Speicherformat sind unverändert:** nur der Client wurde neu gezeichnet, darum laufen alte Spielstände weiter und der Render-Dienst braucht kein Update.
- **40 Bildpunkte pro Meter, Racks als 24 × 52 Pixel grosse Bilder mit 2 Pixeln pro Höheneinheit:** so sind einzelne Server und ihre LEDs schon in der Raumansicht zu erkennen, und eine 20-HE-Reihe passt trotzdem auf den Bildschirm.
- **Racks zeigen in der Raumansicht die Seite, die zum Betrachter zeigt** (Front oder Rückseite mit Lüftern und Netzteil), Nordwände sind hoch und werden aufgeschnitten, wenn dahinter ein eigener Raum liegt: so verdeckt keine Wand, was man gerade braucht.
- **Gezeichnet wird von hinten nach vorne nach der Bodenposition:** Figuren gehen hinter Racks vorbei und davor wieder hervor, ohne dass etwas falsch überlappt.
- **Kabel zwischen Racks laufen als feine Linien über die Racks hinweg** (wie Kabeltrassen an der Decke), Kabel im Rack sieht man in der Rack-Ansicht einzeln: in der Raumansicht wäre jedes Einzelkabel ein unlesbares Knäuel.
- **Die Welt wird in kleiner Auflösung gemalt und um eine ganze Zahl vergrössert** (rund 330 Bildzeilen auf die Bildschirmhöhe, auf Handys mindestens 1,3 Bildschirmpixel pro Bildpixel): unscharfe oder ungleich breite Pixel wären bei Pixelgrafik sofort zu sehen.
- **Statt «Qualität», «Empfindlichkeit» und «Y umkehren» gibt es die Einstellung «Bildausschnitt» (Nah, Normal, Weit):** in 2D kostet keine Stufe nennenswert Leistung, wichtig ist nur, wie viel man sieht; alte gespeicherte Einstellungen werden einfach übergangen.
- **Rack gross öffnen:** E vor einem Rack öffnet es von vorne in einem Fenster (8 Pixel pro Höheneinheit), dort wählt man mit W/S die Einheit, mit A/D die Steckerleiste und benutzt E/F/Q/R wie gewohnt – einzelne Höheneinheiten in der Raumansicht anzuzielen, wäre mit Joystick oder Finger zu fummelig.
- **Das offene Rack setzt den Zeiger dorthin, wo der nächste Schritt wahrscheinlich ist** (nächste freie Einheit beim Einbauen, der Server ohne Strom, die Steckerleiste mit einem Stromkabel in der Hand): im Tutorial und im Alltag spart das die meisten Tastendrücke.
- **Was ausgewählt ist, bestimmt die Nähe und die Blickrichtung:** das nächste nutzbare Ding in 0,9 m, Dinge vor der Figur leicht bevorzugt; mit der Maus oder einem Fingertipp wählt man gezielt, ein Klick oder Tipp auf das gewählte Ding löst E aus – so geht es mit Tastatur allein, mit Maus und auf dem Handy.
- **W A S D bewegt in Bildschirmrichtung, nicht relativ zur Blickrichtung:** in der Ansicht von oben erwartet man, dass «hoch» nach oben geht.
- **Eigene Pixelschrift «DCS Pixel»** (Buchstaben 5 × 7 auf einem 10er-Raster, mit Umlauten, Akzenten und Sonderzeichen der Texte), als TrueType-Datei aus `glyphs.ts` erzeugt: Systemschriften passen nicht zur Pixelgrafik, und eine fremde Schrift hätte nachgeladen oder lizenziert werden müssen.
- **Die ganze Oberfläche rechnet in Schriftpixeln:** ein Pixel der Schrift ist überall gleich gross, und die Oberfläche wächst nur in ganzen Stufen (auf Handys etwas grösser als am PC, auf kleinen Bildschirmen enger gesetzt): so bleiben Schrift, Rahmen und Symbole scharf.
- **Keine Rundungen, Verläufe oder Unschärfe in der Oberfläche, sondern harte Kanten, Pixelschatten und gelb-schwarze Streifen:** die Oberfläche soll aussehen wie die Welt darunter.
- **35 Symbole als 12 × 12 Pixelbilder,** in der Textfarbe gezeichnet: sie bleiben in jeder Grösse scharf und passen zur Schrift.
- **three.js ist entfernt:** die 2D-Fassung braucht es nicht, und das Spiel wird damit deutlich kleiner (der ganze Spielcode ist komprimiert noch gut 100 kB gross).
- **Die 3D-Fassung bleibt auf `legacy` erhalten** (siehe «Projekt und Git»); ihre Entscheide zu Modellen und Qualitätsstufen gelten nur dort.
- **Titelbild und Banner zeigen die voll bestückte Beispielhalle des Titelbildschirms, die Screenshots den Spielstand `scripts/showcase-save.json`:** die Beispielhalle ist ganz gefüllt und sieht auf einem kleinen Bild am besten aus, die Screenshots zeigen dagegen echtes Spiel mit Störungen und Aufträgen.

### Komfort: Auto-Zuweisung, Filter und Sammel-Aktionen (seit 3.7)

- **Automatisch zuweisen ist ein Schalter im Auftrags-Reiter, standardmässig aus.** Ist er an, bekommt jeder Auftrag ohne Server einmal pro Spielminute einen laufenden Server mit dem richtigen Dienst, der noch Platz hat – zuerst die vollsten, damit leere Server frei bleiben. Georedundante Aufträge bekommen je einen Server in Zentrale und Ost. Von Hand umstellen geht immer.
- **Filter und Sortieren gelten nur, solange das Tablet offen ist** (kein Spielstand-Feld): Aufträge und Angebote nach Dienst filtern und nach Ablauf, Bezahlung oder Dienst sortieren; «Probleme» zeigt nur Aufträge ohne Server, mit SLA-Verstoss oder ausgefallen. Die Filterleiste erscheint erst, wenn es etwas zu filtern gibt.
- **Sammel-Aktionen in der Server-Liste der Übersicht,** nur mit Fernwartung (so wie die Knöpfe einzelner Server dort): mehrere Server auswählen, dann einschalten, herunterfahren, drosseln oder einen Dienst installieren. Jede Aktion trifft nur die Server, bei denen sie sinnvoll ist (zum Beispiel einen Dienst nur auf Servern ohne Aufträge), damit keine Fehlermeldungen hageln.

### Karte und Schnellreise (seit 4.0)

- **Eine Karte aller Standorte** (Taste M, Knopf unten rechts oder am Ausgang): eine kleine gezeichnete Landschaft mit Meer, See, Bergen und Wüste, eine Markierung pro Standort, die eigenen in ihrer Farbe und mit Namen, dazu die Glasfaser-Linien zur Zentrale. Darunter jede Stadt mit laufenden Servern, Wärme und Stromausfall.
- **Schnellreise von überall:** ein Klick auf einen eigenen Standort (oder seinen Knopf) bringt einen sofort hin – ohne zuerst zum Ausgang zu laufen. Mit neun Standorten wäre der Weg zur Tür nur noch Laufarbeit. Kabel in der Hand bleiben wie beim Fahren zurück.
- **Die Taste M öffnet jetzt die Karte** statt (wie bisher als zweite Taste) das Tablet; das Tablet bleibt auf Tab.

### Lexikon, Hinweise und Meldungs-Verlauf (seit 4.1)

- **Ein Lexikon im Tablet** mit rund 30 Themen (heute 46), von «Server bauen» bis «Karte und Schnellreise», je zwei bis drei Sätze. Ein Thema erscheint erst, wenn es für das eigene Rechenzentrum wichtig wird; die anderen stehen grau mit «kommt später» da. So sieht man, was noch kommt, ohne mit Erklärungen überschüttet zu werden.
- **«Neu freigeschaltet»-Hinweise:** wird ein System verfügbar, erscheint links ein kleiner Hinweis mit «Erklären» (öffnet das Lexikon an dieser Stelle) und «Später». Immer nur einer auf einmal; was beim Laden eines Spielstands schon offen ist, wird nicht gemeldet. Die Hinweise gehören zur Sitzung und ändern den Spielstand nicht.
- **Meldungs-Verlauf:** alle Meldungen der Sitzung (bis 200) im Tablet zum Nachlesen, auf Wunsch nur die Warnungen – wenn mehrere Meldungen gleichzeitig kommen, geht keine verloren.
- **Ein Test prüft,** dass jedes Thema, jede Herausforderung, jede Geschichte, jeder Standort und jede Person im Team in beiden Sprachen Texte hat.

### Automatischer Ersatzteil-Nachschub (seit 4.2)

- **Mindestlager pro Ersatzteil** (Disks, Netzteile, Lüfter, Grafikkarten) im Shop, mit einem Schalter, standardmässig aus. Ist er an, prüft das Spiel jede halbe Spielstunde, was fehlt, und bestellt es mit normalem Versand nach. Gezählt wird, was im Lager liegt, was unterwegs ist und was noch in Kisten steckt – so wird nie doppelt bestellt.
- **Nachschub kommt direkt ins Lager, ohne Kisten:** sonst würde die Rampe volllaufen und jemand müsste auspacken; zusammen mit den Robotern läuft die Wartung so fast von allein.
- **Die letzten CHF 2'000 bleiben unangetastet,** damit der Nachschub die Kasse nie leert; eine Meldung sagt, wenn er deshalb aussetzt.
- **«Vorschlag übernehmen»** setzt für jedes eingebaute Ersatzteil ein Mindestlager von einem Teil pro acht eingebauten (höchstens 20) und schaltet den Nachschub ein.

### Zeitraffer (seit 4.6)

- **2× und 3× nur im Einzelspiel,** mit T oder einem Knopf unten rechts. Im Koop bestimmt der Server die Zeit für alle, im Tutorial soll niemand gehetzt werden. Gehen bleibt normal schnell, nur die Simulation läuft schneller.
- **Er schaltet sich bei Gefahr selbst ab:** bei jeder roten Meldung, bei gelben Warnungen, die Handeln verlangen (Hitze, DDoS, Kühlung, Einbruch, überlasteter Stromverteiler …), und solange Stromausfall, Überhitzung oder ein Angriff läuft. Verschleiss-Warnungen lassen ihn laufen, sobald Roboter da sind – die tauschen das Teil selbst.
- **Kein Vorteil in der Bestenliste:** sie zählt Spieltage, nicht Echtzeit; mit Zeitraffer bleibt pro Spieltag eher weniger Zeit zum Handeln.

### Komfort: Übersicht bei viel Inhalt (7.1)

- **Filter im Shop:** Bei 86 Teilen zeigt eine Knopfreihe nur eine Art (Gehäuse, Prozessoren, Grafikkarten …), und «Gesperrte ausblenden» blendet Teile aus, die noch Forschung brauchen. Standard bleibt «Alle» mit gesperrten Teilen, damit niemand Teile vermisst; ist eine gefilterte Art ganz leer, sagt ein Hinweis warum.
- **Filter bei den Herausforderungen:** Offen (Standard) / Geschafft / Alle. Geld-Herausforderungen zeigen ihren Fortschritt jetzt alle als Betrag (bisher nur die erste).
- **Filter bei den Szenarien:** Alle / Offen / Gewonnen, dazu «x von 25 gewonnen».
- **Abzeichen:** gesammelte zuerst.
- **Einstellung «Nur wichtige Meldungen»** (aus): reine Infos (neue Angebote, angekündigte Anstürme …) springen nicht mehr auf, sondern stehen nur im Protokoll. Warnungen, Fehler und Erfolge erscheinen weiter. Die Filter merken sich ihre Stellung, solange das Spiel läuft.

### Komfort II (7.4)

- **Herausforderung anheften:** Jede offene Herausforderung hat «Anheften». Ihr Fortschritt erscheint dann oben rechts im Zielkasten – aber nur, wenn dort nichts anderes steht (im Endlos-Modus oder nach der Karriere), damit der Kasten nie überläuft. Ist sie geschafft, verschwindet sie von selbst.
- **Geschichten-Übersicht:** «Alle zeigen» listet alle 30 Kunden-Geschichten, auch die noch nicht begonnenen (wann sie kommen, wie viele Kapitel, welcher Bonus), dazu «x von 30 abgeschlossen».
- **Fristen im Kalender:** Ausschreibungen, Megaprojekt-Etappen und die laufende Forschung stehen mit ihrer Restzeit oben im Kalender, die nächste zuerst. Die Forschungszeit rechnet mit dem echten Tempo (Forscherin, Karten, Megaprojekte).
- **Megaprojekte sortiert:** im Bau zuerst, fertige zuletzt.

### Weniger Meldungen (7.8)

- **Gemessen** mit dem Bot, aus Sicht des Spielers (ohne eigene Fehlklicks, ohne Rückmeldungen auf eigene Handlungen): im ruhigen Endlos-Spiel sprangen 0,94 Meldungen pro echter Minute auf, in der späten Karriere 1,56 – grösstenteils Dinge ohne Neuigkeit oder Handlungsbedarf.
- **Nur noch ins Protokoll** (Reiter «Protokoll» im Tablet, mit Filter «Warnungen»): «Neue Entscheidung» (die Karte zeigt sich selbst), «Entscheidung verfallen – nichts passiert», «rechtzeitig getauscht – nichts passiert», Bewertungsschnitt, verlängertes Mail-Hosting, neue Räume und Werbung der Konkurrenz, automatischer Nachschub, «Angekommen» und Wartung der Klimageräte.
- **Routine bleibt still:** «Vertrag erfüllt», sobald 8 oder mehr Kunden gleichzeitig laufen; Teile-Warnungen, wenn Roboter da sind und der automatische Nachschub läuft (sie tauschen das Teil ohnehin). Bestätigungen wie «angenommen», «zugewiesen», «bestellt» springen nicht auf, solange das Tablet offen ist – dort sieht man die Änderung direkt.
- **Pulks werden gebündelt:** gleiche Meldungen innerhalb von zwei Sekunden (mehrere Herausforderungen, Abzeichen oder Erfolge auf einmal) erscheinen als eine mit «(+N)». Der dritte Tagesauftrag bringt eine Meldung statt zwei.
- **Entscheidungskarten seltener:** alle 7–11 statt 5–9 Spielstunden.
- **Ergebnis:** im Endlos-Spiel 0,63 statt 0,94 Meldungen pro Minute (−33 %), in der späten Karriere 0,68 statt 1,56 (−56 %). Was übrig bleibt, verlangt eine Handlung oder bringt Geld (Teile-Warnungen ohne Roboter, Tagesaufträge, Geschichten, Anstürme, Ausfälle).
- **Karriere-Tempo und Test-Bot:** Ein Seed brauchte plötzlich 24 Spieltage. Ursache war der Bot, nicht das Spiel: er rüstete Kühlung und Steckleisten erst auf, wenn ein Auftrag schon Platz brauchte, nahm aber nur Aufträge an, für die schon Platz war – und blieb so in Stufe 9 stehen. Er rüstet jetzt vorausschauend auf; die Karriere dauert für ihn auf vier Seeds 13–18 Spieltage (Schnitt knapp 15).

### Neuspieler-Durchgang (7.9)

- **Geprüft wie ein neuer Spieler:** frischer Browser, Menü, Tutorial (alle 15 Schritte mit ihren Texten), Endlos-Start, Lexikon. Das Tutorial stimmt mit der heutigen Oberfläche überein und erklärt bewusst nur den Kern; die Nebensysteme werden später einzeln angekündigt.
- **Behoben:** Schritt 5 («Öffne die Werkbank mit E») hatte als einziger keine Handy-Fassung – jetzt «Tippe die Werkbank an». Das Abschluss-Fenster des Tutorials sagt jetzt auch, dass Neues nach und nach kommt und alles im Lexikon steht.
- **«Erste Schritte» im Endlos-Modus:** Wer das Tutorial überspringt, stand bisher in einem leeren Raum ohne Hinweis. Bis der erste Kunde zahlt, zeigt der Zielkasten oben rechts drei Schritte mit Haken (Auftrag annehmen; bestellen, bauen, einbauen; einrichten und zuweisen) und verschwindet dann.
- **Lexikon im ruhigen Start:** Es zeigte ab der ersten Minute 47 offene Themen, auch Quantenrechner, KI-Campus und Unterwasser-Rechenzentrum, weil es im Endlos-Modus alles als erforscht behandelte. Im ruhigen Start öffnen Themen jetzt mit der Forschung bzw. den Schritten des ruhigen Starts (18 zu Beginn) und werden dann angekündigt – zur rechten Zeit.
- **Lexikon aktualisiert:** Megaprojekte (es sind 14, nicht mehr sechs), Herausforderungen (Filter, Anheften), Stammkunden («Alle zeigen»), Kalender (Fristen); neu «Meldungen und Protokoll» und «Ruhiger Start».

### Lange Listen (9.0)

- **Gemessen statt geschätzt:** Ein Browser-Test misst auf einem Handy (quer) und am PC, wie viele Bildschirmhöhen man scrollen muss. Vorher auf dem Handy: Herausforderungen 39, Szenarien 22, Abzeichen 10, Auftrags-Reiter mit allen Geschichten 10. Jede Karte füllte dort fast den ganzen Bildschirm.
- **Herausforderungen in Stufen:** Die 110 Herausforderungen bilden 39 Reihen (zum Beispiel 3, 8, 15 … 50 Geschichten). «Offen» zeigt von jeder Reihe nur die nächste Stufe, mit «Stufe 2 von 9»; «Geschafft» und «Alle» zeigen weiterhin jede. Die Zeilen sind kompakt (Fortschritt, Prämie und Anheften rechts), zuerst 12, dann «Weitere anzeigen». Eine angeheftete Herausforderung steht immer oben, auch wenn sie eine spätere Stufe ist. Jetzt 2,5 Bildschirme.
- **Szenarien** als kompakte Zeilen in einem breiteren Fenster, Ziel, Frist und Startgeld in einer Zeile: 8,6 statt 22. Zwei Spalten wurden ausprobiert und verworfen: am PC nur 6,8 statt 7,3 Bildschirme, dafür unruhiger.
- **Abzeichen** mit Filter «Erhalten / Noch offen / Alle»; zuerst «Erhalten» (ohne Abzeichen «Noch offen»). 1,1 statt 10.
- **Geschichten:** «Nur laufende» zeigt nur noch die laufenden (vorher auch alle fertigen). «Alle zeigen» ordnet: laufende, bald kommende, die ab einer Karriere-Stufe (nach Stufe), fertige; nicht begonnene und fertige stehen in je einer Zeile. Auftrags-Reiter mit allen Geschichten: 5,6 statt 10.
- **Reiter «Firma»:** Name, Farbe und Logo stehen jetzt oben; vorher lagen sie unter 20 Megaprojekt-Karten, auf dem Handy 4 Bildschirme tief. Fertige Megaprojekte stehen in einer Zeile, offene nach dem Preis der nächsten Etappe. **Verworfen:** Megaprojekte nach acht Stück abzuschneiden: Dann verschwanden die vier grossen, teuren Vorhaben hinter «Weitere anzeigen», auf die man spart.

### Erste Stunden geprüft (9.6.1)

- **Frage:** Bringen die vielen Inhalte seit 7.9 (35 Geschichten, 42 Karten, 40 Anstürme, 70 Herausforderungen, 67 Abzeichen, 18 Szenarien und 12 Megaprojekte mehr) einem neuen Spieler mehr Unterbrechungen? Gemessen mit dem Bot in den ersten drei echten Stunden (eine Spielstunde ist eine echte Minute), auf drei Seeds, in Karriere und Endlos: alle Meldungen, wie der Client sie zeigt (ohne Protokoll-Meldungen, Routine und Bestätigungen eigener Handlungen, gleiche Meldungen innerhalb von 2 Sekunden zusammengefasst), dazu Abzeichen, Toki-Erfolge, Stufenaufstiege, «Neu freigeschaltet»-Hinweise und Entscheidungskarten.
- **Ergebnis:** Kaum ein Unterschied zu 7.9 (Karriere 0,50 / 0,73 / 1,13 gegenüber 0,53 / 0,72 / 1,12 Unterbrechungen pro Minute in den Stunden 1 bis 3). Die neuen Inhalte verteilen sich auf dieselben Zeitpunkte: eine Karte alle 7 bis 11 Spielstunden, ein Ansturm alle paar Tage, egal wie viele es zur Auswahl gibt.
- **Grösster Brocken waren die Freischalt-Hinweise:** Ein Stufenaufstieg öffnet oft drei Themen, die dann nacheinander je 25 Sekunden mit «Erklären / Später» auftauchten. Jetzt kommt alles, was seit dem letzten Hinweis aufging, in einem Hinweis (höchstens vier Namen, dann «+N weitere»; «Erklären» springt zum ersten). Halb so viele Hinweise (Karriere 29 statt 57, Endlos 22 statt 51 auf drei Seeds); die Spitze in der Karriere sinkt von 1,12 auf 1,02 Unterbrechungen pro Minute, im Endlos-Spiel von 0,94 auf 0,83.
- **«Konkurrent senkt die Preise – deine Kunden bleiben»** geht nur noch ins Protokoll: Sie hat keine Wirkung und verlangt nichts. Die Variante, bei der Angebote wirklich billiger werden, bleibt sichtbar.
- **Bewusst gelassen:** Teile-Warnungen (verlangen einen Tausch, solange keine Roboter mit Nachschub da sind), erledigte Tagesaufträge (bringen Geld; der dritte kommt schon seit 7.8 als eine Meldung), Entscheidungskarten (seit 7.8 seltener, verschwinden von selbst) und Erfolge. Der Bot steigt schneller auf als ein Mensch; ein Mensch sieht pro Minute eher weniger.

### Musik aus Code (10.1)

- **Komponiert, während sie spielt:** Wie Grafik und Geräusche kommt die Musik ohne Audiodatei aus. Ein Komponist (`client/src/musicgen.ts`) schreibt Takt für Takt Noten, ein Abspieler (`client/src/music.ts`) spielt sie mit WebAudio. Sie wiederholt sich nie genau.
- **Fünf Stimmen:** ein weicher Akkord, ein Bass, eine Melodie mit kurzem Echo, leise Ticks und ein weicher Schlag. Die Akkorde wechseln in einer Folge über vier Takte. Die Melodie wandert zufällig auf einer Pentatonik, darum klingt kein Ton schief, was auch immer der Zufall wählt.
- **Die Jahreszeit wählt die Tonart:** Frühling D-Dur, Sommer F-Dur, Herbst a-Moll, Winter e-Moll.
- **Die Stimmung folgt dem Spiel, ohne zu drängen:**
  - Ruhig: 84 Schläge pro Minute, nur Akkord, Bass und eine spärliche Melodie; jeder vierte Takt atmet.
  - Lebhafter während eines Ansturms: 92 Schläge, leise Ticks.
  - Angespannt bei Stromausfall, Klimaausfall, DDoS, Einbruch, Erpressung, Glasfaserschnitt, Hitze oder einer SLA-Verletzung: 100 Schläge, Moll, pulsierender Bass, weicher Schlag. Ein einzelnes defektes Teil macht sie nicht nervös.
  - Spannender wird sie sofort, ruhiger erst nach 12 Sekunden, damit sie bei kurzen Störungen nicht hin und her springt.
- **Unter den Geräuschen:** Die Musik hat in den Einstellungen einen eigenen Schalter und Regler. Voll aufgedreht ist sie 60 % so laut wie die Spielgeräusche, standardmässig halb so laut. Warnungen bleiben gut hörbar. «Ton aus» schaltet auch die Musik aus. Ausgeschaltet wird nichts geplant.
- **Standardmässig an:** Sie ist leise, trägt die Stimmung und lässt sich mit einem Klick abschalten. Browser spielen ohnehin erst nach dem ersten Klick oder Antippen Ton.
- **Im versteckten Tab** pausieren Ton und Musik. Zurück im Tab spielt die Musik weiter, statt Verpasstes auf einmal nachzuholen.
- **Kostet keine Bildrate:** am Handy mit sechsfach gebremster CPU 39–42 Bilder pro Sekunde mit Musik und 38–41 ohne (Messrauschen).
- **Geprüft** mit `test/music.test.ts` (Tonarten, nur passende Töne, mehr Rhythmus bei Spannung, verzögertes Abklingen) und im Browser: Start nach dem ersten Klick, jede Stimme erzeugt Ton, Stimmung bei einem Stromausfall und danach, Schalter in den Einstellungen.

### Zeitraffer-Rückblick (10.2)

- **Wie das Rechenzentrum gewachsen ist, in wenigen Sekunden:** Der Rückblick zeigt ein Bild der Zentrale pro Spieltag, bei langen Spielen höchstens 48 Bilder, bei kurzen mindestens 12. Unter jedem Bild stehen der Tag, die Server, die Räume, die Standorte und die Einnahmen jenes Tages (soweit die Statistik sie noch kennt, also für die letzten 30 Tage).
- **Aus dem Heute zurückgerechnet statt laufend fotografiert:** Das Spiel merkt sich neu, wann ein Raum gekauft, ein Rack aufgestellt und ein Server oder Switch zum ersten Mal ins Rack geschoben wurde. Für jeden Zeitpunkt baut es daraus das damalige Rechenzentrum und zeichnet es mit demselben Zeichner wie das Bild zum Teilen. Das kostet im Spielstand nur eine Zahl pro Raum, Rack und Gerät. Bilder pro Tag würden ihn dagegen sprengen.
- **Grenzen, bewusst in Kauf genommen:** Was inzwischen verkauft oder abgebaut wurde, fehlt in den frühen Bildern. Ein umgezogener Server steht von Anfang an am neuen Ort. Ältere Spielstände kennen die Zeiten noch nicht; der Rückblick sagt das und zeichnet ab jetzt auf.
- **Schonend:** Die Bilder werden beim Öffnen einzeln nacheinander gezeichnet (das Spiel läuft weiter) und als kleine JPEGs gehalten, damit auch ein Handy genug Speicher hat. Der ganze Film dauert rund neun Sekunden.
- **Zu finden** im Pausenmenü und im Statistik-Reiter des Tablets. Am Ende gibt es «Nochmals» und, wo Toki das Teilen anbietet, «Teilen».
- **Tests:** `shared/test/retro.test.ts` (Zeitpunkte, das Rechenzentrum zu jedem Zeitpunkt, Kabel nur zwischen Vorhandenem, das laufende Spiel bleibt unberührt) und eine Browserprüfung am PC und am Handy.

### Figur gestalten (10.4)

- **Die eigene Figur einkleiden:** In den Einstellungen («Figur gestalten») und im Pausenmenü («Figur») wählt man Jackenfarbe, Kopfbedeckung und Kleidung. Eine Vorschau zeigt die Figur von allen vier Seiten.
- **Zur Wahl stehen:**
  - Elf Jackenfarben. Die erste ist die Farbe des eigenen Platzes im Koop, wie bisher.
  - Acht Kopfbedeckungen: gelber oder weisser Helm, ohne Helm, Schirmmütze, Wollmütze, Headset, Partyhut, Krone.
  - Vier Kleidungen: Warnweste, ohne Weste, Krawatte, Laborkittel.
- **Abzeichen schalten frei:** Fünf Farben und drei Kopfbedeckungen sind von Anfang an da. Der Rest kommt mit der Zahl der Abzeichen (5 bis 60), ein paar Teile mit einem bestimmten Abzeichen: Headset mit «Sender», Krone mit «Goldene Jury», Laborkittel mit «Preisträger». Gesperrte Teile sind ausgegraut, darunter steht, was sie öffnet. Bei den Farben steht nur, wie viele noch fehlen und was die nächste öffnet, damit es keine lange Liste wird.
- **Nur fürs Aussehen,** ohne Wirkung aufs Spiel. Darum gibt es keine Meldung, wenn ein Teil frei wird. Wer nie ins Fenster schaut, verpasst nichts.
- **Im Koop sehen alle die Figur so:** Die Wahl wird mit den Einstellungen gespeichert und beim Spielen an den Server geschickt (höchstens alle drei Sekunden und nur bei einer Änderung). Der Server prüft nur, ob es die Teile gibt. Ob sie freigeschaltet sind, weiss nur das eigene Gerät, denn die Abzeichen liegen dort. Ist ein gewähltes Teil auf einem Gerät gesperrt (etwa nach dem Löschen der Daten), trägt die Figur dort stattdessen das Standardteil.
- **Wer nichts wählt, und jeder alte Spielstand,** zeigt die gewohnte Figur: gelber Helm, Warnweste und Platzfarbe.
- **Geprüft** mit `shared/test/look.test.ts` und `test/look.test.ts` (gültige Teile, Freischaltung, Ersatz bei gesperrten Teilen, Kopfbedeckungen übermalen nie Gesicht oder Körper) und im Browser: am PC und am Handy das Fenster mit gesperrten und freigeschalteten Teilen; im Solo und auf einem echten Server trägt die Figur die Wahl, und die zweite Person sieht sie.

### Barrierefreiheit (10.5)

- **Ein eigenes Fenster** unter Einstellungen → «Barrierefreiheit». Die Einstellungen werden so nicht länger. Alle drei Schalter sind aus, bis man sie einschaltet. Nur «Kein Blinken» übernimmt beim ersten Start die Systemeinstellung «Bewegung reduzieren».
- **Farben bei Farbschwäche:**
  - Das Spiel zeigt vieles mit Lampen: Grün für «läuft», Gelb für eine Warnung, Rot für einen Defekt. Grün und Gelb liegen bei Rot-Grün-Schwäche nahe beieinander (gerechnet: ΔE 7 statt der empfohlenen 8 oder mehr). Rund 8 % der Männer haben diese Schwäche.
  - Mit dem Schalter wird «läuft» blau, die Netzwerklampe weiss, Warnung und Defekt hellgelb und rot. Bei Rot-Grün-Schwäche liegen sich so die nächsten zwei Farben noch 17 auseinander, Lampe gegen Lampe meist über 20. Ein Test rechnet das mit dem Modell von Machado (2009) nach, damit spätere Farbänderungen es nicht unbemerkt verschlechtern.
  - Die Oberfläche folgt: Was dort grün für «gut» steht (etwa das Geld), wird ebenfalls blau. Das Fenster zeigt die vier Lampen mit ihrem Namen, wie sie gerade aussehen.
  - Ohne den Schalter bleibt alles wie bisher. Defekte blinken dort schon, das hilft ebenfalls.
- **Grössere Schrift:** Die ganze Oberfläche wird eine Stufe grösser, in ganzen Pixelschritten, damit die Pixelschrift scharf bleibt. Das geht nur, wo der Bildschirm danach noch so viel Platz hat, wie die Oberfläche mindestens braucht. Sonst passen Knöpfe des Titelmenüs nicht mehr auf den Bildschirm. Auf PC-Bildschirmen ab etwa 1600 × 900 und auf Tablets klappt es. Handys sind bereits so gross eingestellt, wie es passt; dort sagt das Fenster, dass kein Platz ist. Mit grösserer Schrift zeigt die obere Leiste wie am Handy keinen Ruf; er steht im Tablet.
- **Kein Blinken:** Warnlampen, Anzeigen und Warnzeichen leuchten ruhig, auch Lichterketten und die Kerze im Kürbis flackern nicht. Das blinkende Lämpchen ist auch das, was einen Defekt von einer Warnung unterscheidet. Wer Blinken und Farbschwäche zugleich einschaltet, unterscheidet die Lampen dann an den Farben, die dafür gemacht sind.
- **Für alle, ohne Schalter:** Meldungen und Warnzeilen tragen ein Zeichen: ein Dreieck bei Warnungen, eine neue Raute mit Ausrufezeichen bei ernsten Problemen. Bisher trugen beide dasselbe Dreieck und unterschieden sich nur in der Farbe. Die drei Zeichen (Dreieck, Raute, runder Info-Punkt) haben verschiedene Umrisse.
- **Nebenbei behoben: das Titelmenü auf niedrigen Bildschirmen.**
  - Seit der Tages-Challenge (10.0) hat es eine Zeile mehr. Bei einem Browserfenster von 1280 × 720 und ähnlichen Laptop-Grössen war «Einstellungen» halb abgeschnitten, die Sprachknöpfe lagen ausserhalb und waren nicht erreichbar.
  - Es scrollen konnte das Menü nicht. Wer es am Handy mit grösserer Schrift versuchte, kam nicht mehr zu den Einstellungen zurück; so fiel es auf.
  - Jetzt rückt es unter rund 440 Pixeln Höhe (in Pixeln der Oberfläche) zusammen wie am Handy: kleineres Logo, ohne Untertitel, engere Knöpfe. Gemessen passt es so bei 1280 × 650, 1280 × 720, 1366 × 768, 1440 × 820, 1536 × 730 und 1920 × 960 ganz, mit und ohne «Weiterspielen». Reicht der Platz trotzdem nicht, scrollt es.
- **Geprüft** mit `test/access.test.ts` (Farbabstand bei Rot-Grün-Schwäche, Zurückschalten, ruhige Lampen, drei verschiedene Zeichen) und im Browser auf PC, Handy und Tablet: alle grünen Statuspixel der Welt werden blau, ohne Neustart, und beim Ausschalten wieder grün. Grössere Schrift wird am PC und am Tablet grösser, am Handy kommt der Hinweis. Kein Knopf des Titelmenüs ist unerreichbar, Warnungen und Defekte zeigen ihr Zeichen, nichts blinkt. Eine zweite Prüfung misst das Titelmenü auf sechs Fenstergrössen.

### Aufgeräumtes Tablet (12.2)

- **Warum:** Mit allem, was seit 1.0 dazukam, hatte das Tablet 16 bis 18 Knöpfe und sehr lange Seiten. Gemessen im grossen
  Beispielstand mit allen Standorten (PC, 1280 × 720): Ausbau 19,5 Bildschirme, Energie 12, Firma und Aufträge je 9, die
  Übersicht 7. Jetzt sind es 2,5, 2,4, 2, 3 und 1,6.
- **Höchstens zehn Knöpfe, jeder mit Namen und Zifferntaste.** Verwandtes liegt als Unterseite dahinter: Übersicht (Server,
  Meldungen), Aufträge (Angebote, Kunden, Kalender), Ausbau (Räume, Energie, Roboter), KI (Quantenrechner), Ziele
  (Karriere, Herausforderungen), Firma (Megaprojekte, Dekoration, Angestellte, Mitspieler), Finanzen (Statistik). Ein
  Knopf führt zur Unterseite, auf der etwas wartet, sonst zur zuletzt gesehenen. Dieselben Gruppen stehen in der Leiste
  im Spielbild.
- **Ein Standort nach dem anderen.** Räume, Energie, Roboter und Dekoration zeigen eine Reihe mit den eigenen Standorten
  und darunter nur den gewählten; vorgewählt ist der, an dem man steht. Zu kaufende Standorte liegen hinter «Neue
  Standorte» (mit Zahl, wenn einer offen ist). Verlangt ein Karriereziel einen Standort, führt die Seite gleich dorthin.
- **Was sofort Arbeit macht, steht vorne.** Angenommene Aufträge ohne Server stehen zuoberst bei den Angeboten. Ab zehn
  Kunden zeigt «Kunden» eine Tabelle mit einer Zeile pro Kunde; ein Klick öffnet die Karte darunter.
- **Meldungen nach einer Regel** (`client/src/messages.ts`): Eine Meldung springt nur auf, wenn sie etwas verlangt oder
  Freude macht. Neu nur noch im Protokoll: Warnungen vor Angriffen, die der eigene Schutz abfängt, automatische
  Zuweisungen und Robotertausch in grossen Betrieben, der tägliche Rhythmus der Mondbasis. Im Spätspiel bleiben rund 16
  Meldungen pro Spieltag, die nicht vom eigenen Handeln kommen.
- **Mond-Balance:** 47 Speicherserver brauchen nur 9 kW; mit dem 10-kW-Reaktor war die Mondnacht nie ein Problem. Der
  Grundreaktor hat jetzt 3 kW (Ausbau auf 20 und 80 kW, dafür halb so teuer). Ohne Solar schläft im Test gut die Hälfte
  der Server, mit der zweiten Batteriestufe keiner. Die Radiatoren stehen neu auch im Mond-Fenster.
- **Sturm-Balance geprüft, nicht geändert:** Mit gutem Betrieb und ohne Miete gab es im Test auf den Stufen 1 und 3
  drei Sterne, auf Stufe 5 noch zwei; mit gemietetem Schutz auch dort drei.

### Musik mit eigenem Stil (13.14)

- **Sieben Stücke** (`client/src/tracks.ts`), wie die Hintergrundmusik beim Spielen geschrieben, ohne eine einzige Tondatei: 1970 eine
  Bossa mit Orgel und Vibrafon, 1986 Synthpop aus Rechtecktönen, 1999 Eurodance, 2007 gezupfte Saiten mit Glockenspiel, dazu die
  Nachtschicht der Firewall, ein Cembalo für die Auktion und Tempo für den Spielautomaten.
- **Eine Melodie, die wiederkommt:** Jedes Stück hat zwei kurze Themen im Ablauf A–A–B–A. Nach 16 Takten kommen neue. So bleibt etwas
  im Ohr, ohne dass es sich endlos wiederholt.
- **Voller, wenn mehr los ist:** Gegen Ende einer Runde, bei vielen Geboten oder bei hohem Tempo kommen Stimmen dazu.
- **Gleich laut:** Alle Stücke wurden mit einem unhörbaren Tonkanal gerechnet und auf rund −32 dB gebracht (Hintergrundmusik −34 dB).
- **Die Einstellungen gelten wie bisher:** Musik aus heisst aus. Beim Schliessen des Fensters läuft wieder die ruhige Musik.

### Schnellsuche (13.32)

- **Warum:** Das Tablet hat inzwischen über zwanzig Seiten, dazu kommen eigene Fenster für Stadt, Chronik, Katze, Fotomodus und mehr. Statt
  noch mehr Knöpfe zu bauen, gibt es eine Stelle, die alles findet.
- **Wie man sie öffnet:** Taste L, Strg+K (auf dem Mac Befehl+K), die Lupe oben im Tablet oder das Pausemenü. Am Handy genügt die Lupe.
- **Was sie findet:** Seiten, Fenster, Teile im Shop, Forschung, Kunden, Server, Möbel, Herausforderungen, Lexikon und Einstellungen. Angeboten
  wird nur, was es in diesem Spiel gerade gibt. Ein Treffer öffnet die richtige Seite, blättert zur Stelle und lässt sie kurz aufleuchten.
- **Verzeiht viel:** Umlaute darf man schreiben, wie man will, Artikel zählen nicht, und in längeren Wörtern ist ein Tippfehler erlaubt.
  Seiten und Fenster haben zusätzliche Stichwörter, «Kredit» führt zu den Finanzen (`client/src/search.ts`).
- **Vor dem Tippen** steht da, was man zuletzt geöffnet hat, und vier Dinge unter «Kennst du das schon?», jeden Tag andere. So findet man
  auch, wonach man nie gesucht hätte.

### Was ist neu? (13.36)

- **Damit Neues auch gefunden wird:** Seit 13.5 kam mehr dazu, als man beim Spielen zufällig entdeckt. Eine Seite im Hauptmenü zeigt 24
  Karten, das Neuste zuerst, jede mit Bild, zwei Sätzen und dem Ort, wo man es findet.
- **Ein Knopf führt hin:** im Hauptmenü zu den schnellen Runden, in einem laufenden Spiel zu Fenstern und Katalog. Im Spiel findet man die
  Seite über die Schnellsuche.
- **Kein Aufspringen:** Wer schon gespielt hat, sieht am Knopf eine Zahl, bis die Seite einmal offen war. Wer neu ist, sieht keine, denn für
  neue Leute ist alles einfach das Spiel.
- **Die Bilder kommen aus dem Spiel selbst:** Sie werden mit denselben Malern gezeichnet wie die Runden (`client/src/pix/newspic.ts`), jedes
  erst, wenn man es ansieht. Bei einer neuen Funktion kommt zuoberst in `NEWS` eine Zeile dazu, ein Test prüft Bild und Texte.

## 3. Spielarten und Balancing

### Modi und Balancing

- **Das Tutorial ist ein eigenes kleines Spiel** (eigener Raum, ein vorbereiteter Auftrag, keine Störungen) und wird vor dem ersten neuen Spiel angeboten statt erzwungen; danach geht es mit dem gerade angelegten Spiel weiter.
- **Der Tutorial-Auftrag verlangt Ausfalltoleranz,** damit man RAID 1 mit zwei Disks wirklich einrichten muss und nicht mit einer Einzeldisk durchkommt.
- **Karriere mit 16 Stufen;** jede Stufe hat zwei bis drei messbare Ziele und schaltet höchstens eine neue Störungsart frei (Disk, Netzteil, Lüfter, Klima, Stromausfall, DDoS), damit man jede einzeln kennenlernt.
- **Tempo per automatischem Testspieler gemessen:** ein Bot, der nur gültige Spielbefehle in menschlichem Tempo sendet, braucht für die ganze Karriere rund 20 bis 28 Spieltage (8 bis 11 Stunden Echtzeit); ein Test bewacht diese Spanne, Menschen brauchen spürbar länger. Mit späteren Inhalten und einem geschickteren Bot sind es heute 13 bis 18 Spieltage (siehe «Weniger Meldungen»).
- **Störungen kommen auf «Normal» anfangs etwa alle 12 und am Ende alle 5 Minuten, mit mindestens 2 Minuten Vorwarnung** («Schwer»: 80 Sekunden, mit Monitoring-Forschung jeweils eine Minute mehr): genug Zeit, um vom anderen Ende der Halle hinzulaufen.
- **Die USV trägt je Stufe 2 bis 100 kW und hält bei voller Last 200 Spielminuten;** wird sie überlastet, schaltet sie erst nach 30 Sekunden ab, und die Vorwarnung zum Stromausfall sagt ausdrücklich, wenn sie zu klein ist.
- **Schwierigkeit ändert Störungshäufigkeit, Vorwarnzeit und die laufenden Kosten (Miete, Strom und Gebühren: 80 %, 100 %, 125 %), nicht die Teilepreise oder Vergütungen:** so bleibt der Aufbau vergleichbar, und «Schwer» verlangt vor allem schnellere Reaktion und knappere Kalkulation.
- **Endlos:** Startkapital (CHF 5’000, 20’000, 100’000 oder 1 Mio.) und Schwierigkeit sind wählbar, zusätzlich gibt es dort «Friedlich» ganz ohne Störungen für reines Bauen; alle Räume, Dienste und Forschungen sind ohne Stufenziele verfügbar. Seit 7.6 kommen die Nebensysteme in neuen Endlosspielen nach und nach (siehe «Ruhiger Start»).
- **Ein «sauberer Tag» der Karriere erlaubt einen Ausrutscher** (seit 5.9): er zählt, wenn höchstens ein SLA-Verstoss passiert ist. Im grossen Rechenzentrum passiert irgendwo immer etwas; der Bot hing sonst bis zu 30 Spieltage in Stufe 15.

### Sandkasten und Szenarien (seit 4.3)

- **Sandkasten als Spielart im Endlosspiel,** nicht als eigener Modus: alles erforscht, CHF 100 Mio., Schwierigkeit «Entspannt» (also keine Störungen). Wer nur bauen will, soll nicht erst forschen und sparen müssen.
- **Im Sandkasten gibt es keine Erfolge und Herausforderungen,** und er zählt nicht für die Bestenliste – sonst wären sie geschenkt.
- **Fünf Szenarien** (Blitzstart, KI-Rennen, Grüner Strom, Hitzesommer, Vier Städte; heute 52), je mit festem Startkapital, fertiger Forschung, einem Ziel und einer Frist von 3–8 Spieltagen. Eines reicht für eine kurze Runde; das Spiel läuft nach dem Ziel als normales Endlosspiel weiter.
- **Szenarien zählen nicht für die Bestenliste,** weil sie mit ungleichem Startkapital beginnen; die Bestzeit pro Szenario merkt sich das Gerät (localStorage), angezeigt in Spieltagen und -stunden.
- **Herausforderungen sind in Szenarien aus,** damit ihre Belohnungen das Rennen nicht verfälschen.
- **Das Ziel steht oben rechts wie die Karriereziele,** mit Fortschrittsbalken und verbleibender Zeit; am Ende fragt ein Fenster «Weiterspielen» oder «Hauptmenü».

### Balancing-Runde (4.4)

Gemessen mit dem Test-Bot (ganze Karriere auf mehreren Zufalls-Seeds und allen Schwierigkeiten, 26 Tage Spätspiel mit Tagesbilanz) und mit Skripten, die jedes Szenario durchspielen. Geändert wurde nur, was die Messungen klar zeigten:

- **Stufe 15 verlangt 3 statt 5 Tage ohne SLA-Verstoss.** Mit 60+ Kunden setzt ein einziger Verstoss irgendwo den Zähler zurück; auf einem Seed hing der Bot dadurch 28 Spieltage in dieser Stufe. Drei Tage bleiben eine echte Probe, ohne zur Frustfalle zu werden.
- **Stufe 7 verlangt Ruf 36 statt 40, der Ruf wächst pro zufriedenem Kunden etwas schneller.** Hier stand der Bot fast 5 Spieltage (rund 2 Stunden) still; jetzt rund 4, und wer mehr Kunden annimmt, kommt deutlich schneller durch – Ausbauen wird belohnt.
- **Auf «Leicht» kosten Vertragsbrüche und verlorene Kunden nur den halben Ruf.** Zwei verlorene Kunden warfen den Bot in Stufe 3 von Ruf 13 auf 7 zurück, «Leicht» dauerte dadurch länger als «Normal». Leicht soll verzeihen.
- **Strom aus Wasserkraft (Norden, 90 %) und Erdwärme (Island, 100 %) zählt als Ökostrom.** Strom macht im Spätspiel nur rund 1 % der Kosten aus, der «billige Strom» dort war also kaum spürbar. Als Ökostrom zählt er für den Grünstrom-Anteil, die Öko-Kunden (+20 %) und die CO2-Bilanz – so haben beide Standorte einen klaren Zweck.
- **Szenarien nach Messung angepasst:** Blitzstart 400 statt 600 pro Stunde (der Bot schafft 290–400); KI-Rennen mit Stromverteiler- und Kühlungs-Forschung und 4 statt 6 Tagen (gut gespielt in 1,8 Tagen); Grüner Strom mit 60k Kapital, 80 % und 20 Kunden (ein einziger Windpark erledigte es vorher nach 1,4 Tagen); Hitzesommer 16 Kunden und 3 saubere Tage (vorher zählten die Tage ab Spielbeginn statt ab Szenariostart – ein Fehler); Vier Städte 320k und 4 Tage (mit 600k spielte Geld keine Rolle).
- **Bewusst nicht geändert:** Verträge zahlen ihre Hardware in rund zwei Tagen zurück, im Spätspiel wächst die Kasse darum schnell. Für ein Tycoon-Spiel ist das gewollt; teure Ziele (Campus, Quantenrechner, KI v6, weitere Standorte) bleiben als Ausgaben.

### Ruhiger Start im Endlos-Modus (7.6)

- **Problem:** Im Endlos-Modus liefen Tagesaufträge, Geschichten, Anstürme, Ausschreibungen, Entscheidungskarten, Konkurrenz, Herausforderungen, Megaprojekte und Spotmarkt ab der ersten Minute gleichzeitig – genau das Überfordernde, das vermieden werden soll. Die Karriere bringt sie längst in Stufen.
- **Lösung:** Neue Endlos-Spiele starten **ruhig**. Die Nebensysteme kommen in sechs Schritten dazu, jeweils sobald genug Server laufen oder spätestens an einem bestimmten Spieltag: Tagesaufträge (2 Server / Tag 1), Geschichten (3 / Tag 1), Anstürme und Ausschreibungen (5 / Tag 2), Entscheidungskarten (6 / Tag 2), Konkurrenz (8 / Tag 3), Herausforderungen, Megaprojekte und Spotmarkt (12 / Tag 4). Ein offener Schritt bleibt offen, auch wenn Server ausgehen. Jeder neue Teil wird wie in der Karriere mit «Neu freigeschaltet» und «Erklären» angekündigt. Beim Bot öffnen sich die Schritte nach etwa 0,5 / 0,65 / 0,9 / 1 / 1,4 und 2–4 Spieltagen.
- **Abschaltbar:** Im Dialog «Neues Endlosspiel» lässt sich «Alles sofort» wählen, für alle, die das Spiel schon kennen. Störungen sind davon nicht betroffen – sie wachsen im Endlos-Modus schon immer mit der Zahl der Server.
- **Bestehende Spielstände** laufen mit allem offen weiter (Spielstand-Version 32); Szenarien, Sandkasten und Karriere bleiben unverändert. Die automatischen Tests starten Endlos-Spiele mit «Alles sofort»; der ruhige Start hat eigene Tests.

### Test-Bot mit Grafikkarten, Ökostrom, Fernstandorten und KI (7.7)

- **Der Test-Bot kann mehr** (nur in den Szenario-Läufen eingeschaltet, damit das gemessene Karriere-Tempo vergleichbar bleibt): GPU-Aufträge annehmen und GPU-Server bauen; Wasserkraftwerk und Solar kaufen; Fernstandorte kaufen und dort Server an die Glasfaser hängen; die eigene KI über mehrere Versionen trainieren, ausrollen und Nutzer bedienen (dafür legt er das Geld für die Trainingsläufe zurück und lässt KI-Server nicht von Kundenaufträgen übernehmen).
- **Damit erstmals geprüft:** KI-Rennen, Ökostrom, Städte-Netz und GPU-Vermietung. Mit Seed 11 schafft der Bot jetzt 25 von 30 Szenarien; die übrigen fünf brauchen, was er bewusst nicht kann (mehrere Kunden auf einem Server, Geschichten verfolgen, bestimmte Tagesaufträge).
- **GPU-Vermietung lohnte sich kaum:** Grafikkarten zählten in der Preisformel mit 0,4 pro GB, viel zu wenig für ihren Preis. Jeder GPU-Auftrag zahlte deshalb nur die Untergrenze (Hardware in 2,2 Tagen zurück), unabhängig vom Ruf – andere Dienste brauchen 10–24 Stunden. Jetzt 3,5 pro GB: ein GPU-Server spielt seinen Preis in etwa 22 Stunden ein (bei gutem Ruf 12), wie Web und Streaming. Ein Test hält das fest.
- **KI-Rennen:** 1500 Nutzer gehen nur mit KI-Version 3 (Version 2 erreicht selbst mit vollem Ruf knapp 1500). Hardware und drei Trainingsläufe kosteten fast die ganzen 150 000 Startkapital; jetzt 220 000. Der Bot schafft es auf drei Seeds nach 2,7–3,2 von 4 Tagen. Der Szenario-Text sagt jetzt, dass eine neuere Version trainiert und im KI-Reiter ausgerollt werden muss.
- **Ökostrom:** Nur Strom zählt grün, der direkt verbraucht wird – Sonne, solange sie scheint, und eigene Kraftwerke; Batteriestrom nicht. 80 % gehen deshalb nur mit einem Kraftwerk. Der Text sagt das jetzt. Der Bot (Wasserkraftwerk zuerst) schafft es auf zwei von drei Seeds nach 6,7–7,5 von 8 Tagen.
- **Städte-Netz** war viel zu grosszügig (Bot: ein halber Tag von vier): jetzt zwei Tage.

### Saubere Tage im Fenster (8.5)

- **Problem:** Das Karriereziel «3 saubere Tage» (höchstens ein SLA-Verstoss pro Tag) begann nach jedem schlechten Tag wieder bei null. Mit Pech hing man so lange fest: Der Bot kam auf einem Seed zweimal auf zwei saubere Tage, verlor sie jeweils wieder und stand nach 26 Spieltagen noch in Stufe 15. Auf neun anderen Seeds schaffte er die Karriere in 13–19 Tagen, es war also Pech, nicht die Regel.
- **Lösung:** Gezählt werden die sauberen Tage unter den letzten fünf. Drei von fünf verlangt weiter einen verlässlichen Betrieb, aber ein einzelner schlechter Tag löscht nicht mehr alles. Der Zieltext sagt «von den letzten 5». Ältere Spielstände übernehmen ihre bisherigen sauberen Tage.
- **Ergebnis:** Der Pech-Seed schafft die Karriere jetzt in 18 Tagen, die anderen bleiben bei 13–18.

### Test-Bot: wartende Aufträge zählen mit (9.1)

- **Gefunden durch den Karriere-Test:** Nach den Inhalten von 9.1 verlor der Bot auf einem Seed 27 statt höchstens 11 Kunden. Die verlorenen Kunden hatten nie einen Server: Alle Anschlüsse am Router waren belegt, und die freien Anschlüsse hingen an 1-Gbit-Switches, deren Leitung schon voll war. Beim Annehmen prüfte der Bot nur, ob für den einen neuen Auftrag Netz frei ist, nicht für die schon angenommenen, die noch auf einen Server warten.
- **Jetzt:** Ein freier Router-Anschluss reicht weiterhin; sonst müssen die freien Anschlüsse aller Switches mit Reserve zusammen mehr sein als die wartenden Aufträge, und eine Leitung muss deren Verkehr mittragen. Der Karriere-Test besteht wieder auf allen fünf geprüften Seeds, das Tempo bleibt bei 13 bis 17 Spieltagen. Eine Regel, die die wartenden Aufträge gegen jeden einzelnen Switch zählte, war zu vorsichtig (ein Seed wurde deutlich langsamer) und ist verworfen.
- **Auch verworfen:** neue Switches an langsame Switches zu hängen, wenn kein schneller frei ist. Das änderte in den Messungen nichts.
- Es war ein Fehler des Bots, nicht des Spiels: Ein Mensch sieht im Tablet, dass ein Kunde auf einen Server wartet.

### Tages-Challenge (10.0)

- **Jeden Tag dieselbe Aufgabe für alle:** Schwerpunkt (ein Dienst oder zwei passende), Startgeld (60 000 bis 150 000), Forschung, Jahreszeit und eine Besonderheit. Die Besonderheit ist eine von fünf: keine, Strom 20 % günstiger, Strom 25 % teurer, Kunden zahlen 10 % mehr, Start mit 30 Ruf. Alles hängt nur am Datum, auch der Startzufall. Wer heute spielt, bekommt dieselben Angebote zur selben Zeit, solange er gleich handelt.
- **Ein Spieltag, also 24 Minuten:** lang genug für ein kleines Rechenzentrum, kurz genug für jeden Tag. Im Zeitraffer läuft die Uhr schneller, man hat aber weniger Zeit zum Bauen. Darum ist der Zeitraffer erlaubt, lohnt sich aber selten.
- **Punkte = Einnahmen minus Vertragsstrafen.** Einkäufe zählen nicht, sonst wäre in einem Tag Nichtstun am besten. Strafen zählen, damit sich sauberer Betrieb lohnt. Nach dem Spieltag bleibt die Zahl stehen, das Spiel läuft als normales Endlosspiel weiter.
- **Bestenliste:** eine eigene Liste mit `day_list` in `toki.json`. Toki zeigt dort neben «Alle Zeiten» und «Diese Woche» auch «Heute». Die Aufgabe wechselt wie Tokis «Heute» um 00:00 UTC. Gemeldet wird nur am selben UTC-Tag (ein Spielstand von gestern zählt nicht für heute) und nur solo. Die eigenen besten Punkte des Tages stehen im Menü.
- **Wie ein Szenario:** keine Entscheidungskarten, kein Konkurrent, keine Herausforderungen, keine Offline-Einnahmen während der Challenge und keine Meldung an die anderen Bestenlisten. So zählt nur, was man spielt.
- **Ein Speicherplatz für alle Versuche:** «Nochmals» und neue Versuche aus dem Menü nehmen den Platz der letzten Challenge, statt alle sechs Plätze zu füllen.
- **Bot-Probe auf acht Tagen:** 1600 bis 2450 Punkte. Er baut in einem Spieltag etwa sieben Server, die Besonderheit macht den grössten Unterschied. Ein Mensch, der mehrere Kunden auf einen Server legt und Strafen vermeidet, sollte mehr schaffen.
- **Tests:** `shared/test/today.test.ts` (gleiche Aufgabe am gleichen Tag, Start, Punkte, keine Offline-Einnahmen) und `test/scores.test.ts` (Meldung nur am eigenen Tag, Tagesbestes).

### Bau-Rätsel (10.6)

- **Was es ist:** Acht kleine Bauaufgaben, im Fenster «Szenarien» unter dem neuen Reiter «Bau-Rätsel». Das Titelmenü bekommt so keinen Knopf mehr und bleibt auf Laptops ganz sichtbar. Jedes Rätsel hat einen oder wenige Kunden mit genauen Wünschen, die nötige Forschung und ein Budget. Gelöst ist es, sobald alle Kunden bedient sind.
- **Ohne Druck:** Keine Pannen, keine anderen Kunden, keine Nebensysteme (Tagesaufträge, Geschichten, Ereignisse, Konkurrent bleiben zu), keine Uhr. Ein angenommener Kunde wartet, bis sein Server läuft, und kündigt nicht, solange gebaut wird. Offline gibt es kein Einkommen dazu.
- **Sterne nach sparsamem Bauen:**
  - Gezählt werden die Einkäufe (Teile, Versand, Betriebssystem, Ausbauten), nicht Miete oder Strom. Wer langsam baut, verliert also keine Sterne.
  - Drei Sterne gibt es bis 5 % über dem günstigsten Bau, den der Katalog erlaubt, zwei bis 30 % darüber plus eine Lieferung. Diese Grenzen rechnet das Spiel mit derselben Suche aus, die auch prüft, ob Kundenwünsche baubar sind. Ändern sich Preise, bleiben die Rätsel fair.
  - Beim Rätsel «Sparflamme» zählen die Watt der Server statt der Franken. Ein ARM-Board mit 48 Kernen braucht rund 155 W, ein x86-Prozessor mit 24 Kernen rund 255 W. Die Grenzen (165 und 270 W) sind von Hand gesetzt und durch einen Test abgesichert.
  - Das Budget erlaubt zwei Sterne mit etwas Luft, aber keinen Bau, der viel zu gross ist. Bei «Drei unter einem Dach» reicht das Geld nur für einen Server: Die drei Kunden müssen ihn teilen.
- **Was sie üben:** den günstigsten Server, RAID 1, mehrere Kunden auf einem Server, RAID 5 gegen Spiegeln, SSDs, Strom sparen mit ARM, eine Bestellung statt vieler, einen grossen Prozessor gegen zwei kleine.
- **Nacheinander:** Ein Rätsel öffnet sich, wenn das vorige gelöst ist. So kommt nicht alles auf einmal. Die Liste zeigt bei jedem Rätsel Budget und Sterngrenzen.
- **Ergebnis:** Ein Fenster zeigt die Sterne, den Wert und, wenn es nicht drei sind, die Grenze für den nächsten Stern mit einem Tipp. Danach geht es mit «Nächstes Rätsel», «Nochmals» oder «Weiterspielen» weiter. Wer weiterspielt, hat ab dann ein normales Endlos-Spiel mit ruhigem Start.
- **Gemerkt** werden die meisten Sterne je Rätsel auf dem Gerät. Alle Rätsel teilen sich einen Spielstand-Platz, wie die Tages-Challenge.
- **Zwei Abzeichen:** «Rätselknacker» für alle acht gelöst, «Sternenbauer» für alle 24 Sterne.
- **Koop:** Ein Rätsel lässt sich wie jedes Spiel als Koop-Raum öffnen; dann bauen alle zusammen, und jedes Gerät merkt sich das Ergebnis. Koop-Protokoll 75.
- **Geprüft:** `shared/test/puzzles.test.ts` löst jedes Rätsel mit dem günstigsten Bau in drei Sternen, zeigt, dass ein zu grosser Bau einen Stern bekommt, und dass zwei Server bei «Drei unter einem Dach» nicht ins Budget passen. Das Strom-Rätsel gibt mit ARM drei Sterne, mit x86 zwei. Zwei Spieltage lang kommt nichts anderes dazu, kein Kunde kündigt beim langsamen Bauen, und nach dem Lösen läuft das Spiel normal weiter. Im Browser auf PC und Handy: Liste mit gesperrten Rätseln, Start, Zielkasten, ein verschwenderischer Bau mit einem Stern und Hinweis, ein zweiter Versuch im selben Platz mit drei Sternen, «Nächstes Rätsel» öffnet das zweite.

### Rätsel-Werkstatt (11.0)

- **Aus den acht Rätseln wird ein Baukasten.** Im Reiter «Bau-Rätsel» stehen jetzt zuoberst das Tages-Rätsel und drei Knöpfe: «Zufallsrätsel», «Werkstatt» und «Code eingeben». Darunter folgen die acht festen Rätsel wie bisher.
- **Ein Generator für lösbare Rätsel:**
  - Aus einer Zahl entsteht eine von sechs Aufgaben: ein Kunde, ein Speicherkunde, mehrere Kunden auf einem Server, ein gemischter Laden, ein Grosskunde oder ein Strom-Rätsel. Kunden, Wünsche und Namen sind dabei aus denselben Listen wie im Spiel.
  - Die Forschung ergibt sich aus dem günstigsten Bau mit allem Freigeschalteten, oft kommt eine Forschung dazu, damit es mehr als einen Weg gibt.
  - Die Sterngrenzen rechnet dieselbe Suche wie bei den festen Rätseln. Neu sucht sie wahlweise auch den sparsamsten Bau (Watt statt Franken); so bekommen auch erzeugte Strom-Rätsel faire Grenzen.
  - Teilen sich Kunden einen Server, reicht das Geld für einen Server weniger, als einzeln nötig wären.
  - Ein Test prüft 300 erzeugte Rätsel (baubar, Bestbau gibt drei Sterne und passt ins Budget) und löst 19 davon in einem echten Spiel. Auch die festen Rätsel bekommen ihre Gruppen jetzt automatisch: Kunden mit demselben Dienst teilen einen Server, wenn das billiger ist.
- **Tages-Rätsel:** Jeden Tag (Wechsel um 00:00 UTC wie Tokis Tagesliste) bekommen alle dasselbe Rätsel, immer nach Ausgaben gewertet. Wer es löst, schickt die ausgegebenen Franken an die neue Toki-Liste «Tages-Rätsel» (weniger ist besser, mit «Heute»). Wie bei der Tages-Challenge zählt nur ein Solospiel vom selben Tag. Toki hat damit fünf Listen, erlaubt sind zehn.
- **Werkstatt für eigene Rätsel:**
  - Bis zu vier Kunden, je mit Dienst, Kernen, RAM, Speicher, erlaubten Plattenausfällen, Takt und Plattenart. Gewählt wird mit − und +, nicht mit Tippen, damit es am Handy gut geht. Dazu kommen Wertung (Ausgaben oder Strom) und Budget (knapp, normal, grosszügig).
  - Das Spiel prüft beim Ändern, ob es baubar ist, zeigt die nötige Forschung, Budget und Sterngrenzen. Was ein einzelner Server nicht schafft, wird gesperrt, mit einem Hinweis.
  - Die Forschung legt immer das Spiel fest, nie der Code. So kann ein Rätsel nichts verstecken oder zu viel freischalten.
  - Der Entwurf bleibt auf dem Gerät gespeichert.
- **Teilen und Herausfordern:**
  - Jedes Rätsel (auch das Tages- und ein Zufallsrätsel) lässt sich als kurzer Code weitergeben (etwa 100 Zeichen, «DCS-R1.…»).
  - Nach dem Lösen erzeugt «Teilen» einen Text mit dem eigenen Ergebnis: «Ich habe … mit ★★★ gelöst (CHF 565). Schaffst du es besser?» und dem Code. Das ist der Duell-Link aus der Ideenliste, ohne Server: Der Code trägt alles.
  - «Code eingeben» findet den Code auch mitten in einer Nachricht.
  - Wo Toki es anbietet, lässt sich ein Rätsel als Creation teilen, mit einem Bild als Rätselkarte. In der Galerie öffnet es sich als Rätsel mit «Spielen», ein geteiltes Rechenzentrum weiterhin als Besuch; der Knopf heisst darum jetzt «Öffnen».
- **Sicherheit:** Was von aussen kommt (Code oder Creation), prüft `checkPuzzle`: nur bekannte Dienste, höchstens vier Kunden, Zahlen in Grenzen, ein Budget im erlaubten Rahmen, und das Rätsel muss baubar sein. Namen werden nur als Text gezeigt.
- **Gespeichert** wird das beste Ergebnis je Rätsel: feste nach Name, Tages-Rätsel nach Datum, eigene nach Code. Rätsel, die nicht zu den acht festen gehören, reisen im Spielstand mit; damit laufen sie auch im Koop. Koop-Protokoll 76.
- **Zwei Abzeichen:** «Tagesbauer» für ein Tages-Rätsel mit drei Sternen, «Rätselmacher» für ein auf Toki geteiltes Rätsel.
- **Geprüft:**
  - Tests für Generator, Tages-Rätsel (gleich für alle, jeden Tag neu, immer Franken), Codes (Hin und Zurück, auch mitten im Text) und das Abweisen kaputter, zu grosser und nicht baubarer Rätsel.
  - Im Browser mit nachgestelltem Toki, am PC und am Handy: Tages-Rätsel im Reiter, Werkstatt mit Live-Prüfung (auch der gesperrte Fall), Code, Teilen auf Toki, Code eingeben und lösen, Herausforderungstext, Tagesliste, Zufallsrätsel, und das geteilte Rätsel aus der Galerie gespielt.

### Sturmwache (12.5)

- **Ein kurzer Modus für zwischendurch.** Alle anderen Spielarten fangen mit einem leeren Raum an und dauern Stunden. Die
  Sturmwache stellt neun Server und zwölf Kunden fertig hin und ist nach 10 bis 20 Minuten vorbei.
- **Handarbeit statt Planung:** In jedem Sturm kommen alle paar Sekunden Störungen, die es im Spiel schon gibt (Strom,
  Netzteil, Lüfter, Disk, später Angriff, Klima, Einbrecher, Erpressung). Neu ist nur das Tempo; wer sie hier übt, kann es
  auch im normalen Spiel.
- **Vertrauen statt Verträge.** SLA, Strafen und Kündigungen sind aus. Offline-Kunden kosten Vertrauen, nach jedem Sturm
  kommt etwas zurück, bei null ist Schluss. Eine einzige Zahl, die man im Blick hat.
- **Eine von drei Verbesserungen nach jedem Sturm.** So verläuft jede Runde anders, und es gibt etwas zu überlegen, während
  man verschnauft. Die Auswahl hält die Pause an; wählt niemand, entscheidet nach einer Minute der Zufall.
- **Jeder Sturm beginnt mit einem Blitz, danach sind höchstens drei weitere Stromausfälle möglich.** In der ersten Fassung
  entschied der Zufall alles: Ein Sturm mit vier Ausfällen war verloren, egal wie gut man spielte.
- **Mit einem Test-Bot eingestellt:** Er braucht pro Handgriff 3 bis 7 Sekunden. Langsam kommt er bis Sturm 4 bis 6, normal
  und schnell bis 5 bis 7, das sind 11 bis 21 Minuten. Wer gar nichts tut, scheitert meist im dritten Sturm.
- **Die Batterie überbrückt hier Sekunden statt Stunden.** Mit den Werten des normalen Spiels hätte schon die kleinste USV
  jeden Stromausfall bedeutungslos gemacht.
- **Eigene Bestenliste «storm» auf Toki** (die sechste von höchstens zehn), nur für Solo-Runden. Erfolge und die übrigen
  Abzeichen sind in der Sturmwache aus, weil das fertige Rechenzentrum sie verschenken würde; dafür gibt es vier eigene.
- **Ein Fenster «Schnelle Runden» im Hauptmenü** für Tages-Challenge und Sturmwache, statt eines elften Knopfs.
- **Zwei Abkürzungen am Rack, auch im normalen Spiel:** «Einschalten (3)» schaltet alle ausgefallenen Server eines Racks auf
  einmal ein, und mit dem passenden Ersatzteil in der Hand tauscht man direkt, ohne das Rack zu öffnen. Vorher waren das
  nach einem Stromausfall sechs Tastendrücke pro Server.

### Kundeneinsätze (12.7)

- **Warum:** Bisher baut man immer am eigenen Rechenzentrum, und Fehler kommen mit Ansage. Hier ist es umgekehrt: Alles ist
  schon kaputt, niemand sagt genau was, und man sucht selbst. Das ist die erste Aufgabe, bei der man zuerst denkt und dann
  zugreift.
- **Nur bekannte Handgriffe.** 19 Arten von Fehlern, alle aus Dingen gemacht, die es schon gab: loses Kabel, Sicherung,
  Netzteil, Lüfter, Disk, falscher Dienst, RAID 0, fehlender Speicher, Verschlüsselung und mehr. Der Bildschirm jedes
  Servers nannte solche Fehler schon immer; er ist jetzt das Werkzeug zur Suche.
- **Der Kunde beschreibt, was er merkt, nicht was es ist** («Es hat geknallt, und seither lässt sich ein Gerät nicht mehr
  einschalten»). Störungsliste, Tablet und Meldungen, die alles verraten würden, sind beim Kunden aus; hinter der
  Tablet-Taste liegt der Auftrag. Wer nicht weiterkommt, holt einen Tipp, der ein Viertel der Sternezeit kostet.
- **Zwölf feste Einsätze und beliebig viele zufällige.** Die festen führen jede Fehlerart ein und öffnen sich nacheinander.
  Zufällige haben fünf Stufen; jede enthält mindestens einen Fehler, der erst auf dieser Stufe vorkommt.
- **Immer lösbar, geprüft statt gehofft.** Ein automatischer Techniker (`shared/test/fixer.ts`) repariert in den Tests alle
  festen und 150 zufällige Einsätze mit denselben Befehlen wie ein Mensch. An ihm hängen auch die Sterne: Wer den Fehler
  schon kennt, braucht etwa die halbe Zeit, der Rest ist fürs Suchen.
- **Jeder Kunde hat seinen Raum:** Boden, Wand, Name und ein Ding von oben (Brotregal, Tafel, Pinguin). Derselbe Grundriss
  mit derselben Werkbank, damit man sich sofort zurechtfindet.
- **Im normalen Spiel ruft etwa alle zwei Tage jemand an**, nur tagsüber und nur, wenn sonst nichts los ist. Während des
  Einsatzes steht das eigene Rechenzentrum still: Sonst käme man in ein Durcheinander zurück, und niemand ginge hin. Der
  Kunde zahlt nach Stufe und Sternen; das zählt wie ein Preis und nicht für die Bestenlisten. Abschalten kann man die
  Anrufe im Kalender des Tablets.
- **Nichts wird gespeichert.** Ein Einsatz dauert fünf Minuten und belegt keinen Speicherplatz. Schliesst man das Spiel
  mittendrin, ist das eigene Rechenzentrum gesichert, und der Anruf wartet dort noch.
- **Zu zweit** geht es über «Raum öffnen» im Pausenmenü. Der Anruf im normalen Spiel ist nur für Solo-Spiele, weil im
  Koop-Raum die Zeit für die anderen weiterläuft.
- **Nebenbei fürs ganze Spiel:** Ein zu schwaches Netzteil kann man jetzt direkt im Rack gegen ein stärkeres tauschen, statt
  den Server auszubauen.

### Geschichte in der Karriere (13.1)

- **Warum:** Die 16 Stufen der Karriere waren reine Ziellisten. Eine Geschichte wirkt ab der ersten Minute und
  braucht keine neuen Regeln, die man lernen müsste.
- **Fünf Figuren:** Ruth (geht in Pension und übergibt den Abstellraum), Toni (erster Kunde, wächst vom Velo zum
  Weltkonzern), Kim (Praktikum), Valeria Stahl (führt den Konkurrenten) und Herr Kolb (sein Verwaltungsrat). Die
  Porträts entstehen im Code (`client/src/pix/faces.ts`), 40 mal 40 Pixel mit fünf Stimmungen.
- **Kurz:** Eine Szene pro Stufe, zwei bis sechs Sätze. Dazu drei Enden und fünf Szenen für besondere Momente
  (erster verlorener Kunde, Minus in der Kasse, Mond, Mars, Einstieg für alte Spielstände).
- **Stört nicht:** Eine Szene kommt nur in einem ruhigen Moment (kein Fenster offen, nicht im Rack, kein grosser
  Vorfall) und frühestens 40 Sekunden nach der letzten. Im Solo steht die Zeit still. Jede Szene lässt sich
  überspringen, die ganze Geschichte in den Einstellungen ausschalten. Nachlesen geht im Tablet unter «Karriere».
- **Fünf Entscheidungen** mit kleinen Folgen (Ruf, etwas Geld, zwei bis drei Tage Bonus). Sie sollen sich nach
  Charakter anfühlen und nicht nach Rechnen: Keine macht die Karriere spürbar leichter oder schwerer. Wer eine Szene
  ohne Antwort beendet, bekommt keine Folge.
- **Das Ende** hängt an fünf Fragen: Kim aufgenommen, Valeria geholfen, nicht zur Zeitung gegangen, die Kundenliste
  nicht verkauft, Valeria eingestellt. Vier oder fünf Ja ergeben «Drei Schlüssel», zwei oder drei «Ein guter Name»,
  sonst «Der Zettel». Es gibt für jedes ein Abzeichen.
- **Sichtbar:** Wer Kim oder Valeria einstellt, sieht sie danach im Hauptsitz herumlaufen.
- **Koop:** Alle sehen die Szene, die erste Antwort zählt für den Raum, und die anderen lesen, was entschieden wurde.
  Wer die Geschichte ausgeschaltet hat, nimmt sie den anderen nicht weg.
- **Nur Karriere:** Endlos, Szenarien und Sandkasten bleiben ohne Geschichte, dort zählt das freie Bauen.
- **Alte Spielstände:** Eine laufende Karriere bekommt zuerst eine kurze Vorstellung der Figuren und steigt dann bei
  der nächsten Stufe ein. Verpasste Entscheidungen gelten als nicht getroffen.

### Zeitreise (13.2)

- **Was:** Drei kurze Kapitel unter «Schnelle Runden»: 1970 ein Grossrechner mit Lochkarten und Magnetbändern, 1999 die
  letzten Stunden vor dem Jahr 2000, 2007 eine Fotoseite, die über Nacht berühmt wird. Jedes dauert drei bis vier
  Minuten und gibt bis zu drei Sterne.
- **Eigener, kleiner Spielkern** (`shared/src/era.ts`) statt der grossen Simulation: Die Regeln von damals (Bänder,
  Disketten) haben mit Racks und Aufträgen nichts gemeinsam. So bleibt das Hauptspiel unverändert, es braucht keinen
  Spielstand und kein neues Koop-Protokoll.
- **Dieselbe Steuerung in allen dreien:** hinlaufen, ein Ding tragen, benutzen. Antippen oder Anklicken genügt, die Figur
  läuft selbst hin. Am PC gehen auch Pfeiltasten oder WASD und E.
- **Ein Raum, ein Bildschirm:** kein Scrollen, alles ist mindestens 20 Bildpunkte gross und auch mit dem Finger zu treffen.
  Bänder und Disketten haben neben der Farbe ein Zeichen.
- **Hilfe:** Ein Pfeil zeigt in der ersten Minute der ersten Runde den nächsten Schritt, später nur noch, wenn man
  sechs Sekunden stillsteht. Derselbe Rat steuert in den Tests die Bots.
- **Balance mit Bots gemessen** (21 Runden je Tempo): Nichtstun gibt keinen Stern, langsames Spiel einen bis zwei,
  normales zwei, schnelles drei. Kein Mensch hat die Grenzen bisher überprüft.
- **Figuren aus der Karriere:** Ruths Mutter Hedi, Ruth und Valeria im Jahr 1999, Valeria und Kolb 2007. Wer die
  Geschichte kennt, erfährt hier, wie es dazu kam; nötig ist das nicht.
- **«Wirklich wahr»:** Am Schluss steht eine kurze Tatsache aus der Zeit.
- **Keine neue Bestenliste:** Die drei Wertungen lassen sich nicht vergleichen. Die besten Ergebnisse bleiben auf dem
  Gerät (und wandern mit Tokis Speicher mit), dazu kommen vier Abzeichen.
- **Nur allein:** Die Kapitel sind für eine Person gebaut.
- **Toki-Bild 3** zeigt neu den Raum von 1970 statt der Mondbasis, weil er sich am stärksten von den anderen abhebt.

### Duell in der Zeitreise (13.7)

- **Zwei Leute, dasselbe Kapitel, gleichzeitig,** jede Person in ihrem eigenen Raum. Wer am Schluss mehr hat, gewinnt.
  Das eigene Bild ist gross, das andere läuft klein daneben mit.
- **Gleiche Bedingungen:** Wer kommt, wann, mit welchem Band und welche Karte klemmt, hängt nur noch vom Startwert und der
  Nummer ab, nicht mehr davon, was man vorher getan hat (`fate()` in `shared/src/era.ts`). Vorher hätte schon ein
  anderer Handgriff den ganzen Abend verändert.
- **Drei Wege zu einem Gegenüber:** Kim (leicht), Valeria (mittel) und Kolb (schwer) spielen nach den Tipps des Spiels,
  verschieden schnell und sorgfältig. Zu zweit an einer Tastatur (WASD gegen Pfeiltasten) teilt sich der Bildschirm.
  Online öffnet man ein Duell mit Code oder Link, die Codes beginnen mit «DU-».
- **Übertragen werden nur Handgriffe,** nie Punkte oder Bilder. Beide Browser rechnen beide Räume aus, in festen Schritten
  von einem Sechzigstel. Das braucht kaum Daten, und niemand kann sich Punkte einfach zuschreiben.
- **Abgerissene Verbindung:** Jede Seite bestätigt, was sie gehört hat, alles Unbestätigte wird wiederholt. Der Platz bleibt
  45 Sekunden frei. Wer dann nicht zurück ist oder aufgibt, verliert.
- **Online gibt es keine Pause.** Gegen das Spiel und an einer Tastatur schon.
- **Der Server** (`server/src/duels.ts`) kennt nur, wer da ist und wer bereit ist, verteilt den Startwert und leitet weiter.
  Er speichert nichts.
- **Keine Toki-Bestenliste:** Ein Duell misst sich am Gegenüber. Eigene Bestwerte der Kapitel zählen auch im Duell.

### Firewall-Dienst (13.12)

- **Neue schnelle Runde:** Datenpakete kommen auf einem Band an. Man liest ihre Papiere und entscheidet: hereinlassen oder
  sperren. Das spielt sich ganz anders als Sturmwache und Zeitreise, weil Lesen und Merken zählen statt Laufen.
- **Sechs Regeln wie in echt:** offene Türen (Ports), gebrochene Siegel (Prüfsummen), Sperrliste, Programme im Anhang, fast
  gleiche Namen und Innenadressen von aussen. Nach jeder Runde gibt es eine wahre Tatsache zu einer der Regeln.
- **Jedes Paket hat höchstens einen Fehler,** und der steht immer auf der Tafel. Ein Test rechnet das aus dem nach, was
  man auf dem Bildschirm sieht.
- **Namen und Adressen gehören niemandem:** Die Endung .example und die Netze 192.0.2, 198.51.100 und 203.0.113 sind für
  Beispiele reserviert.
- **Fünf Schichten** von 60 bis 90 Sekunden mit je einer neuen Regel. Drei Sterne nur ohne Fehler. Was hereinkommt und nicht
  darf, kostet ein Herz, eine Beschwerde oder ein Stau ein halbes.
- **Dauerdienst** ab Schicht 2: alle 24 Sekunden eine neue Regel, dann wechselnde Listen und immer mehr Tempo. Gute Augen kommen
  auf rund 3600 Punkte. Dafür gibt es die siebte Bestenliste auf Toki («firewall»).
- **Bedienung:** Pfeiltasten oder A und D, zwei grosse Knöpfe, oder die Papiere zur Seite wischen.

### Zeitreise 1986 (13.13)

- **Viertes Kapitel:** Ruth ist 16 und betreibt in ihrem Zimmer eine Mailbox mit vier Telefonleitungen. Damit hat die Zeitreise
  ein Kapitel zwischen Hedis Grossrechner und der Silvesternacht, und Ruths Weg in die Technik eine Szene mehr.
- **Neuer Handgriff:** Nach dem Abnehmen pfeift das Modem, und ein Zeiger pendelt. Wer im Grünen drückt, bekommt 2400 Bit pro
  Sekunde, sonst 1200 oder 300. Das ist die erste Stelle der Zeitreise, bei der es auf den Moment ankommt. Auch auf dem
  Handy genügt ein Tipp auf das Modem.
- **Ein Laufwerk, vier Disketten:** Alle, die dasselbe Programm wollen, laden gleichzeitig. Für jeweils 52 Sekunden ist ein Programm
  besonders gefragt, es lohnt sich also zu warten, bis mehrere dasselbe wollen.
- **Hedi in der Tür** kommt dreimal. Eine freie Leitung bringt 60 Punkte. Sind alle besetzt, muss man jemanden hinauswerfen.
  Ignoriert man sie, hebt sie selbst ab, und alle Verbindungen sind weg.
- **Sterne** bei 500, 1200 und 2050 Punkten, gemessen an 150 simulierten Runden wie bei den anderen Kapiteln.
- **Für alle Kapitel geltende Abzeichen** (alles mit drei Sternen, Kolb überall geschlagen) verlangen jetzt vier Kapitel. Wer sie schon
  hat, behält sie.

### Einsatz des Tages (13.15)

- **Jeden Tag ein Kundeneinsatz, für alle derselbe:** Raum, Pannen und Kundschaft folgen aus dem UTC-Datum (`dayCall()` in
  `shared/src/calls.ts`). Die Stufe richtet sich nach dem Wochentag: sonntags leicht, samstags schwer.
- **Es zählt die Zeit,** Tipps schlagen wie sonst eine Strafzeit drauf. Sie geht in Millisekunden an die Tagesliste «call-day» auf
  Toki, die achte von höchstens zehn Listen. Man darf so oft, wie man will, Toki behält die beste Zeit.
- **Nur solo und nur am selben Tag:** Im Koop-Raum gehört die Zeit allen, und um Mitternacht gilt der neue Einsatz.
- **Serie:** Tage in Folge werden gezählt und angezeigt. Abzeichen gibt es nach drei und sieben Tagen. Wer aussetzt, fängt ohne
  Verlust einfach wieder bei eins an.

### Das zweite Buch und der Abspann (13.17)

- **Nach dem Ende rollt ein Abspann,** der vom eigenen Spiel handelt: Fotos aus den eigenen Räumen (dieselbe Technik wie im
  Fotomodus), Zahlen aus dem Spielstand, die Kundschaft mit Namen, und die Rollen richten sich nach den Entscheidungen. Halten
  spult vor, Überspringen geht immer. Bei weniger Bewegung steht er still als Liste.
- **Die Geschichte geht weiter:** Einige Stunden danach kauft Kolb das Haus mit dem Abstellraum. Sieben Kapitel, jedes mit einer Szene
  und meistens etwas zu tun (`shared/src/book.ts`). Das Ende spiegelt den Anfang: Jetzt gibt man den Schlüssel selbst weiter.
- **Die Stimmen kommen aus dem, was man getan hat:** Ruf, Kundschaft, Tage ohne Panne, Kundeneinsätze, Team, Freundschaften,
  Fundstücke, Gemütlichkeit, Katze und grüner Strom. Eine Tabelle zeigt, was wie viel bringt. Nichts davon ist Pflicht: Vier
  Bot-Karrieren hatten am Ende zwischen 37 und 43 Stimmen, mit zwei offenen Tagen reichte es für die verlangten 52.
- **Tag der offenen Tür:** vier Stunden, höchstens dreimal. Wer in dieser Zeit sichtbare Defekte hat, gewinnt weniger Stimmen.
- **Die Turnhalle ist ein eigener Kundeneinsatz.** Wer nicht selbst fahren will (oder im Koop spielt), schickt das Team.
- **Die Entscheidungen wirken nach:** laut oder leise (mehr Gäste gegen mehr Plakate), Haus allein kaufen (keine Miete am Hauptsitz
  mehr) oder mit der Stadt zusammen (neue Aufträge zahlen 4 % mehr). Am Schluss hilft Noa, und Einrichten geht 15 % schneller.
- **Verlieren kann man nicht,** nur länger brauchen: Die Versammlung findet erst statt, wenn genug Leute dafür sind.
- Wer die Geschichte in den Einstellungen abgeschaltet hat, sieht davon nichts.

### Zeitreise 2040 (13.18)

- **Das fünfte Kapitel spielt morgen:** Noa aus dem zweiten Buch führt das Rechenzentrum, Pflanzen wachsen an der Wand, und getragen
  wird nichts mehr. Gesteuert wird eine Drohne. Sie gibt Befehle, laufen müssen die drei Roboter Bitte, Danke und Gern.
- **Andere Fragen als in den übrigen Kapiteln:** nicht «Was hole ich zuerst?», sondern «Wen schicke ich, und reicht der Strom?».
  Es fährt immer der nächste freie und geladene Roboter. Ohne Pause leeren sich die Akkus, dann muss die Drohne helfen.
- **Zu viel Höflichkeit:** Begegnen sich zwei Roboter, lassen sie einander den Vortritt, bis jemand entscheidet.
- **Orakel irrt sich nie, sagt es.** Etwa die Hälfte seiner Meldungen ist erfunden. Ob sie stimmt, zeigt die Zahl über dem Modul. Der
  Gedanke dahinter: Auch wenn vieles von allein läuft, muss jemand nachsehen.
- Mit Bots gemessen (je 41 Runden): langsame Hände 1 Stern, normale 2, gute 3. Das Duell geht auch hier, weil alles, was passiert, aus
  der Nummer der Runde folgt.

### Einsatz-Werkstatt (13.19)

- **Eigene Kundeneinsätze:** Man wählt ein Haus, einen Namen, was die Kundschaft am Telefon sagt und die Grösse des Raums. Dann tippt
  man auf Server, Racks oder den Raum und bestimmt, was dort kaputt ist (alle 19 Arten von Pannen, die das Spiel kennt).
- **Immer lösbar:** höchstens eine Panne pro Server und pro Rack, sieben im Ganzen, und die nötigen Ersatzteile liegen automatisch im
  Regal. Ein Test repariert 200 zufällig gebaute Einsätze mit den normalen Befehlen.
- **Erst selbst lösen, dann weitergeben:** So steht im Code auch eine Zeit, die es zu schlagen gibt, und niemand verschickt etwas, das
  er selbst nicht schafft.
- **Der Code (DCS-E1) wird streng geprüft** (`shared/src/owncall.ts`): unbekannte Pannen, Plätze, die es nicht gibt, und zu lange oder
  versteckte Zeichen fallen heraus. Texte werden nur als Text gezeigt. Auf Toki läuft das Teilen wie bei den Rätseln.
- **Eigene Einsätze zählen nicht** für Sterne, Rekorde und die Abzeichen der normalen Einsätze, denn jede Person könnte sich einen
  leichten bauen. Dafür gibt es zwei eigene Abzeichen.

### Kabelsalat (13.22)

- **Ein ruhiges Knobelspiel als sechster Reiter der schnellen Runden:** Stecker liegen auf einem Haufen, und man schiebt sie auseinander,
  bis kein Kabel mehr ein anderes kreuzt. Es gibt keine Uhr.
- **Immer lösbar:** Jeder Knoten entsteht aus einem aufgeräumten Plan, der danach durcheinandergebracht wird (`shared/src/knot.ts`). Ab dem
  fünften Knoten sind einzelne Stecker festgeschraubt, und zwar dort, wo sie im Plan stehen.
- **Sterne nach Zügen:** Drei gibt es, wenn man fast jeden Stecker nur einmal anfasst. Wer denselben Stecker mehrmals nacheinander
  schiebt, zahlt nur einen Zug.
- **Ein Tipp setzt einen Stecker an seinen Platz** und schraubt ihn fest. Das kostet den dritten Stern, führt aber in jedem Fall zum Ziel.
- **Täglich ein Knoten für alle,** zum Wochenende hin grösser, mit einer Serie für Tage in Folge. Bewusst ohne Toki-Bestenliste: Hier geht
  es um Ruhe, und acht Listen sind genug.
- **Ohne Farbensehen spielbar:** Verhedderte Kabel sind grau gestrichelt, auf jeder Kreuzung sitzt ein Funke. Mit Tab und Pfeiltasten geht
  es auch ohne Maus.

### Fernwartung (13.23)

- **Eine Kommandozeile zum Lernen und Knobeln:** Zehn Aufträge führen nacheinander 18 Befehle ein, die es wirklich gibt. Am Schluss steht
  der Freitagabend, an dem alles zusammenkommt.
- **Die Server antworten wie echte** (knapp und auf Englisch), und darunter steht in einem Satz, was das heisst. So lernt man beides:
  den Ton und die Bedeutung.
- **Tippen oder antippen:** Unter dem Bildschirm steht immer, was an dieser Stelle möglich ist. Am Handy setzt man den Befehl daraus
  zusammen, am PC ergänzt Tab und der Pfeil nach oben holt den letzten zurück. Ein Test prüft, dass Antippen immer reicht.
- **Fehler erlaubt, fast alle:** Ein beendetes Programm lässt sich wieder starten. Nur wer Kundendaten löscht, fängt neu an. `rm -rf /`
  wird abgelehnt und gibt ein Abzeichen.
- **Alles ist simuliert** (`shared/src/shell.ts`): Es gibt keine Verbindung nach aussen, und nichts Getipptes wird ausgeführt oder
  verschickt. Es geht um das Reparieren, Angriffe kommen nur als etwas vor, das man aussperrt.
- **Der sechste Reiter heisst jetzt «Knobeln»** und enthält Kabelsalat und Fernwartung, damit die Leiste auf dem Handy passt.

### Geister in der Zeitreise (13.25)

- **Gegen sich selbst oder gegen jemanden, der gerade schläft:** Die beste Runde jedes Kapitels bleibt als Geist auf dem Gerät. Im
  Duell-Fenster tritt man gegen sie an, am selben Abend mit denselben Pannen, und sieht den Geist nebenan spielen.
- **Verschicken geht als Code (DCS-G1) von rund 300 Zeichen.** Darin steht nur, was die Hände getan haben, keine Punktzahl. Wer den Code
  bekommt, spielt die Runde nach und sieht, was herauskommt. Eine erfundene Punktzahl ist damit nicht möglich (`shared/src/ghost.ts`).
- **Die Zeitreise läuft jetzt auch allein in gleichen Schritten** von einer Sechzigstelsekunde, wie bisher schon das Duell. Nur so ergibt
  dieselbe Runde auf jedem Gerät dasselbe Ergebnis. Am Spielgefühl ändert das nichts.
- **Aufbewahrt wird nur, was sich nachspielen lässt:** Vor dem Speichern wird die Runde einmal durchgerechnet. Ändern sich später die
  Regeln eines Kapitels, steigt `GHOST_RULES`, und alte Geister verschwinden, statt falsch zu spielen.
- **Kein Server nötig,** auch nicht für den Wettkampf mit anderen.

### Ruths Quizabend (13.27)

- **Ein Quiz zum Mitnehmen:** 110 Fragen zu Netzwerk, Hardware, Geschichte, Sicherheit, Strom und Kühlung, Zahlen, KI und Kuriosem.
  Nach jeder Antwort steht in ein, zwei Sätzen, warum es so ist. Am Ende sieht man noch einmal, was man nicht wusste.
- **Fünf Arten von Fragen** statt immer nur vier Antworten: auswählen, stimmt oder stimmt nicht, in eine Reihenfolge bringen, mit einem
  Regler schätzen, und Bilder aus den Fundstücken erkennen.
- **Das Rack ist die Punktetafel:** Zwölf Server füllen es, drei Sicherungen dürfen fliegen. Je voller das Rack, desto schwieriger die
  Fragen. Eine Uhr gibt es absichtlich nicht.
- **Joker mit Charakter:** Beim Anrufen meldet sich, wer sich im Thema auskennt. Wer «ganz sicher» sagt, hat immer recht. Wer nur glaubt,
  liegt in drei von fünf Fällen richtig. Darauf zu achten, lohnt sich.
- **Keine Wiederholungen:** Die letzten 48 Fragen kommen erst wieder, wenn es nichts anderes gibt. Was man schon gewusst hat, wird gezählt.
- **Nur gesichertes Wissen:** Zahlen, die sich ändern, werden nur ungefähr abgefragt. Die Fragen stehen zweisprachig in
  `client/src/quizbank.ts`, die Regeln in `client/src/quiz.ts`. Ein Server ist nicht nötig.

### Fünfzig Hertz (13.29)

- **Eine schnelle Runde im Leitstand des Stromnetzes:** Was die Stadt braucht, muss im selben Moment eingespeist werden. Fehlt etwas, sinkt
  die Frequenz, ist es zu viel, steigt sie. Ein Tag dauert zwei Minuten.
- **Das Diagramm ist die Hauptsache:** Gelb ist, was gebraucht wird, gestrichelt die Vorhersage, blau, was man gibt. Der Hebel links steht auf
  derselben Höhe wie die Linie im Diagramm, darum braucht es keine Zahlen.
- **Zwei Werkzeuge mit verschiedenem Charakter:** Das Pumpspeicherwerk ist stark, aber träge, und pumpt unter null Wasser zurück in den See. Die
  Batterie ist sofort da, aber nach zehn Sekunden leer. Man hält sie gedrückt, damit niemand vergisst, sie abzuschalten. Ab dem vierten Tag
  kann das eigene Rechenzentrum kurz drosseln.
- **Sechs Tage, die sich wirklich unterscheiden,** und eine freie Schicht. Je mehr Sonne und Wind, desto leichter sind die Turbinen im Netz und
  desto nervöser wird die Frequenz. Das ist in Wirklichkeit auch so.
- **Mit Bots abgestimmt:** Langsame Hände kommen auf ein bis drei Sterne, geübte überall auf drei, und hundert zufällige freie Schichten sind
  alle zu schaffen (`shared/test/grid.test.ts`).
- **Neuer Reiter «Schichten»** für Firewall und Stromnetz, damit die Zeile mit den schnellen Runden nicht länger wird.

### Hotline (13.30)

- **Ein Ratespiel mit echten Ursachen:** Sechs Beschwerden klingen immer gleich («Das Internet ist kaputt!»), dahinter stecken je vier
  verschiedene Gründe. Man fragt nach und gibt dann einen Rat. Zu jedem Fall gibt es am Schluss einen Merksatz, der auch im Alltag hilft.
- **Gut fragen zählt:** Jede Frage kostet Geduld und einen Punkt, ein falscher Rat zwei. Ein Test stellt sicher, dass sich je zwei Ursachen
  mit mindestens zwei Fragen unterscheiden lassen, es also nie reines Raten ist.
- **Wie geduldig jemand ist,** entscheidet nur, wie lange man weitermachen kann, nicht über die Punkte. So ist eine Schicht mit eiligen Leuten
  nicht weniger wert. Für den letzten Rat bleibt immer ein Rest Geduld.
- **Ungelöste Fälle kommen zuerst,** nach vier guten Schichten hat man alle 24 gehört. Danach zählt, wie viele man mit einer einzigen Frage
  löst.
- **Gesichter aus Zahlen:** Wer anruft, wird aus Haut, Haar, Kleidung und einer eigenen Sache zusammengesetzt (`client/src/pix/stranger.ts`),
  im selben Stil wie die Figuren der Geschichte. Die Vornamen lassen offen, wer spricht.

### Dreikampf des Tages (13.33)

- **Ein Grund, jeden Tag kurz vorbeizuschauen:** Drei schnelle Runden, für alle genau gleich, zusammen etwa zehn Minuten. Immer eine für den
  Kopf (Quiz, Hotline oder Kabelsalat), eine auf Schicht (Firewall oder Stromnetz) und eine am Spielautomaten.
- **Nichts Neues zu lernen:** Er benutzt die Runden, die es schon gibt, mit einem Startwert aus dem Datum (UTC, wie alles Tägliche).
- **Fair und ohne Druck:** Jeder Teil bringt bis zu 100 Punkte, das erste Ergebnis zählt. Wer eine Runde vorzeitig verlässt, darf neu anfangen,
  im Ergebnis steht dann, der wievielte Anlauf es war. Bronze gibt es ab 150, Silber ab 210, Gold ab 265 Punkten.
- **Zum Verschicken:** Das Ergebnis wird als kurzer Text mit bunten Kästchen kopiert. Es verrät nichts über Fragen und Lösungen.
- **Keine Toki-Bestenliste:** Acht von zehn Listen sind vergeben. Ob der Dreikampf die neunte bekommt, ist offen (Frage in `NACHT.md`).
- **Neuer Reiter «Heute»** für Tages-Challenge und Dreikampf. Die Regeln stehen in `client/src/trio.ts`.

### Szenario-Werkstatt (13.37)

- **Eigene Szenarien:** Unter «Szenarien» lässt sich eines bauen: eines von 16 Zielen, Frist, Startgeld, Forschung, Jahreszeit, Störungen,
  Kundschaft und bis zu drei Sonderregeln. Die Ziele zählen wie bei den Szenarien des Spiels, dadurch gibt es keine zweite Zählweise.
- **Regeln, die der Server durchsetzt:** «Kein Anbau», «Keine Forschung», «Allein im Betrieb», «Kein Kredit» und «Nur normale Post» sperren
  Befehle, «Teurer Strom», «Hitzewelle» und die Kundenregeln ändern Werte, «Null Toleranz» beendet den Versuch beim ersten verletzten
  Vertrag. Ist das Szenario vorbei, spielt man ohne sie weiter.
- **Weitergeben, auch ungeschafft:** Bei Einsätzen und Rätseln muss man das eigene Werk zuerst lösen. Ein Szenario dauert aber leicht eine
  Stunde, darum darf man es sofort verschicken, und es sagt ehrlich «noch ungeschlagen». Wer es schafft, gibt die eigene Zeit mit.
- **Schätzung aus Messwerten:** Der Testbot hat 60 Partien zu acht Spieltagen gespielt (viel und wenig Geld, wenig und viel Wissen, jeder
  Dienst einzeln). Daraus stammt die Tabelle `scenreach.ts`, und die Werkstatt nennt die Zahl, auf die ein geübter Spieler käme.
- **Codes sind fremde Daten:** `checkScen` prüft alles, was von aussen kommt, auch im Spielstand. Eigene Szenarien zählen weder für die
  Abzeichen der eingebauten Szenarien noch für eine Bestenliste.

### Kochbuch der Pannen (13.38)

- **Echte Ausfälle zum Nachspielen:** zehn Fälle, vom ARPANET 1980 über das Eichhörnchen an der Börse und den ersten Wurm bis zum blauen
  Freitag 2024. Ruth erzählt, man trifft drei Entscheidungen, danach steht da, wie es wirklich war und was dagegen hilft.
- **Zwei Masse statt richtig oder falsch:** Es zählen die Dauer des Ausfalls und das Vertrauen der Leute. Drei Sterne gibt es nahe am besten
  Weg, zwei, wenn man mindestens so schnell war wie in Wirklichkeit. Manche Entscheidung wirkt erst später (wer zuerst nachschaut, löscht
  nachher das Richtige), eine rächt sich im Nachspiel.
- **Die Antworten stehen jedes Mal anders:** Die beste stand beim Schreiben fast immer in der Mitte, deshalb wird gemischt.
- **Fakten geprüft, Namen weggelassen:** Dauer, Datum und Ursache folgen den Berichten der Betroffenen und der Presse. Wo die Quellen
  uneinig sind, steht «gilt als» oder «nach vielen Berichten». Firmen werden beschrieben und nicht genannt, Personen gar nicht.
- **Ein Test prüft alle 27 Wege** jedes Falls: Es gibt überall goldene Wege, aber nie mehr als fünf.

### Aufgeschraubt (13.45)

- **Eine schnelle Runde zum Mitdenken:** fünf Geräte je Runde, jedes mit genau einem Fehler. Das Symptom steht da, der Rest ist
  Nachschauen: Lupe, Messgerät, Wärmebild. Wer zuerst überlegt, braucht weniger Blicke und bekommt mehr Punkte.
- **Echte Fehler:** Die 24 Fehler kommen in der Praxis so vor (geplatzte Elkos, trockene Wärmeleitpaste, abgenutzte SSD, Kabel im Kreis).
  Manche sieht man schon auf dem Bild. Zu jedem gibt es einen kurzen Tipp, auch mit der Warnung, dass Netzteile nur Fachleute öffnen.
- **Hitze ist oft nur die Folge:** Bei drei Fehlern ist etwas anderes heiss als das, was kaputt ist. Das ist Absicht und steht im Tipp.
- **Die Kiste unter der Werkbank:** Was man von Hand ausbaut, sammelt sich (höchstens 20 Stück). Jede geglückte Reparatur bringt daraus
  CHF 70. Das ist ein kleiner Dank, kein Geschäft. Die Kiste ist eine Zeile im Laden und meldet sich nie von selbst.
- **Neue Fehler zuerst:** Eine Runde bevorzugt, was man noch nicht gefunden hat. Es gibt bewusst keine weitere Toki-Bestenliste.

### Datenreise (13.46)

- **Wo die Zeit bleibt:** elf Stationen vom Fingertipp bis zur Festplatte und zurück. Die Zeiten sind übliche Werte: 200 km pro
  Millisekunde im Glas, rund 10 ms pro Stelle auf einer Festplatte, 0,15 ms auf einer SSD, drei Umläufe beim ersten Aufruf.
- **Die Zeitlupe** macht aus einer Milliardstelsekunde eine Sekunde, damit man die Unterschiede fühlen kann.
- **Mit echter Kundschaft:** Auf der Vertragskarte folgt man einer Anfrage an den eigenen Server, mit seinem Standort und seinem
  Speicher. Der Wohnort wird aus dem Vertrag abgeleitet. Er ist nur Erzählung und ändert nichts an Bezahlung oder Qualität.
- **Tempo-Werkstatt:** acht Fälle, bei denen je ein anderer Balken der längste ist. Ein Test rechnet alle Möglichkeiten durch: Jeder Fall
  ist lösbar, aber weniger als ein Fünftel der Kombinationen reicht. Drei Sterne gibt es beim ersten Versuch zum kleinsten Preis.

## 4. Hardware

### Zuverlässigkeit, GPU-Ausfälle und Baupläne (seit 2.4)

- **Statt alternder Hardware gibt es Teile mit unterschiedlicher Zuverlässigkeit:** billige Teile (HDD 2 TB, SSD 0.5 TB, PowerOne 300 W) fallen öfter aus, Enterprise-Disks, das Platinum-Netzteil und die G48 Pro deutlich seltener. Störungen treffen Server und Teile gewichtet nach diesem Faktor, und wie oft Hardware-Störungen überhaupt kommen, hängt vom Durchschnitt der verbauten Teile ab – wer mehr zahlt, hat weniger zu tun.
- **Die Zuverlässigkeit steht in Worten neben jedem Teil** (sehr zuverlässig, normal, fällt öfter aus) statt als Zahl: das genügt für den Kaufentscheid.
- **Grafikkarten können ausfallen wie Disks:** mit Vorwarnung, einzeln pro Karte, und eine ausgefallene Karte rechnet nicht mehr mit. Fällt eine Karte mitten im Training aus, springt das Training auf den Zwischenstand zurück. Roboter tauschen auch Grafikkarten (gleiches Modell, sonst die günstigste mit mindestens gleich viel Speicher); GPU-Ausfälle sind seltener als Disk-Ausfälle, damit die KI nicht in Arbeit ausartet.
- **Baupläne nehmen die Fleissarbeit beim Zusammenbauen ab:** ein fertiger Server wird als Bauplan gespeichert (höchstens acht), an der Werkbank entsteht daraus mit einem Klick eine Kopie aus dem Lager, und fehlende Teile lassen sich direkt bestellen. Einbauen ins Rack und Verkabeln bleiben Handarbeit.
- **Ein Bauplan aus einem laufenden Server nimmt auch dessen Einrichtung mit:** Kopien richten RAID, Betriebssystem und Dienst nach dem ersten Einschalten selbst ein, nacheinander und mit den normalen Wartezeiten. Wer selbst etwas einrichtet, beendet die Automatik, damit sich Spieler und Automatik nie in die Quere kommen.
- **Bei vielen Tablet-Seiten zeigen die nicht gewählten nur noch ihr Symbol** (der Name steht im Tooltip), damit die Reiterzeile auch am PC nie umbricht.

### Roboter (seit 2.2)

- **Roboter übernehmen nur Routine: defekte Disks, Netzteile und Lüfter tauschen.** Bauen, Einbauen, Verkabeln, Einrichten und Ausbauen bleiben Handarbeit, weil der Spass im Ausbauen liegen soll und nur die wiederholende Arbeit wegfallen darf.
- **Sie reagieren erst auf einen Ausfall, nicht auf die Vorwarnung:** wer vorbeugend tauscht, macht das weiter selbst – so bleiben Monitoring und schnelles Eingreifen wertvoll.
- **Sichtbare Pixel-Roboter mit Ladestation:** sie fahren auf einem 25-cm-Raster mit kürzester Wegsuche (A*) zum Rack, arbeiten anderthalb Sekunden und fahren zurück; Spieler und lose Teile blockieren sie nicht, damit es im Koop keine Staus gibt.
- **Ersatzteile kommen aus dem gemeinsamen Lager:** zuerst dasselbe Modell, sonst das günstigste passende (bei laufendem RAID mindestens gleich gross); fehlt ein Teil oder ein Weg, meldet der Roboter das einmal statt laufend.
- **Freigeschaltet über die Forschung «Wartungsroboter» ab Karrierestufe 12** (CHF 40’000, setzt Monitoring voraus), höchstens drei pro Standort zu CHF 18’000 plus CHF 120 Wartung pro Tag: eine späte Belohnung, die Arbeit abnimmt, ohne die Wirtschaft zu kippen.
- **Jeder Roboter bleibt an seinem Standort und lässt sich im Tablet ausschalten;** ein ausgeschalteter Roboter bringt das mitgenommene Teil zurück ins Lager.
- **Roboter laufen mit eigenem Akku,** ein Stromausfall hält sie nicht auf – sonst würden sie gerade dann fehlen, wenn am meisten los ist.

### Volle KI-Racks (seit 2.7)

- **Ein ganzes Rack voller KI-Server ist möglich:** das Gehäuse «HyperRack 4U GPU» und das Board «Tensor G8» nehmen je acht Grafikkarten, ein redundantes 2×6500-W-Netzteil versorgt sie. Vier solche Server (16 HE) passen mit Switch in ein 20-HE-Rack. Damit das geht, gibt es zwei grössere Steckerleisten (24 Dosen/12 kW mit «Grafikkarten», 32 Dosen/30 kW mit «Grosse Grafikkarten») – sie hängen an der GPU-Forschung, weil nur KI-Server so viel Strom brauchen.
- **Flüssigkühlung pro Rack statt grösserer Raumklima-Anlagen:** ein Wasserkreislauf (15 oder 32 kW, Forschung «Flüssigkühlung» ab Stufe 12) nimmt die Wärme direkt am Rack ab; nur der Rest geht in den Raum. Die Pumpen brauchen rund ein Achtel der abgeführten Wärme als Strom (zählt zur Kühlung und damit zum PUE). So bleibt auch ein kleiner Raum mit einem vollen KI-Rack kühl, und die bestehenden Räume müssen nicht umgebaut werden. Am Rack zeigen türkise Schläuche, dass es flüssig gekühlt ist – türkis, damit sie nicht wie Netzwerkkabel aussehen.
- **Zwei weitere USV-Stufen** (250 und 600 kW) für die letzten Karrierestufen und Endlos, damit volle KI-Hallen auch einen Stromausfall überbrücken können.

### Mehr Grafikkarten (seit 3.8)

- **Zwei neue Generationen:** Vektor X120 (120 GB, Forschung «Grafikkarten der dritten Generation», Stufe 15) und Vektor X200 (192 GB, vierte Generation, Stufe 16). Damit ein Rack voller X200 möglich bleibt, bringt die vierte Generation auch ein 2×12000-W-Netzteil, eine Steckerleiste mit 48 Dosen und 60 kW und eine Flüssigkühlung bis 64 kW. Der KI-Campus bekommt diese grössten Stufen automatisch eingebaut.
- **KI Version 6** braucht Karten mit 120 GB; als Betriebs-Vorteil plant sie die Wartung (Hardware fällt 15 % seltener aus) – wieder etwas, das hilft, statt neue Arbeit zu machen.
- **Inferenz-Karte Lumen I48** (Stufe 12): günstig und sparsam (120 W). Für KI-Nutzer laufen auf ihr doppelt so viele Instanzen, weil die Modelle kompakter gespeichert werden; fürs Training bringt sie nur einen Viertel ihrer Rechenleistung. So gibt es eine echte Wahl zwischen Trainings- und Inferenz-Servern.
- **GPU-Brücke pro Rack** (Forschung ab Stufe 14, CHF 15'000 pro Rack): trainieren mindestens zwei Server im selben Rack, sind sie zusammen 25 % schneller. Sie wird im Rack-Fenster gekauft und ist am Rack als orange Leiste zu sehen.
- **Gebrauchte Grafikkarten** wurden auf Wunsch weggelassen.

### Neue Hardware (seit 5.3)

- **ARM-Server (Forschung «ARM», später «ARM-Dichte»):** Arcus 48C und 96C mit vielen sparsamen Kernen (48 Kerne bei 110 W statt 32 bei 225 W), dazu ein Dual-Board für 1U. Der Preis dafür: nur 3,0 GHz – Game-Server-Kunden mit hohem Takt gehen nicht – und kein Windows. Weil sich mehrere Verträge einen Server teilen können, sind sie ideal, um viele kleine Linux-Kunden dicht und stromsparend unterzubringen; der Referenz-Bauvorschlag nimmt sie für grosse Linux-Kunden von selbst.
- **Speicher-Arrays (Forschung «Speicher-Arrays»):** ein 4U-Gehäuse mit 60 Schächten und 24-TB-Disks (auch als Enterprise-Variante). Ein Array mit RAID 5 fasst gegen 1 PB und versorgt mehrere grosse Speicherkunden gleichzeitig. In der Rack-Ansicht stehen die Schächte in einem dichten Raster.
- **100-Gbit-Netz (Forschung «100-Gbit-Netz»):** Netzkarte und ein 32-Port-Switch mit 100 Gbit/s. Der Switch verbindet das ganze Rack mit dem Router; bei vielen Streaming- oder Speicherkunden in einem Rack war 25 Gbit/s der Engpass.
- **Keine neuen Pflichten:** alles sind zusätzliche Wege, dieselben Kunden zu bedienen; ältere Hardware bleibt gleich gut.

### Container aus Übersee (13.44)

- **Für alle, die viel auf einmal bauen:** bis 200 Teile ab Busan, 20 % unter Listenpreis, für mindestens CHF 5000. Dafür dauert es drei
  bis vier Spieltage. Es gibt ihn ab zehn gebauten Servern (Karriere ab Stufe 7).
- **Drei echte Seewege:** Suezkanal, Kap der Guten Hoffnung, Panamakanal. Die Längen (rund 21 000, 27 000 und 24 000 km) kommen aus den
  Seewegen des Rechenzentrums-Schiffs. Der kurze Weg kostet mehr Fracht, der lange ist günstig.
- **Unterwegs höchstens zwei Zwischenfälle:** einer passt zum Weg (Frachter quer im Kanal, Sturm am Kap, zu wenig Wasser in Panama), einer
  kann überall passieren. Man wählt zwischen Zeit, Geld und Risiko. Ohne Antwort gilt nach acht Stunden die geduldige Wahl, sie kostet
  nie Geld und nie Teile.
- **Kein Handel mit dem Rabatt:** Der Preis liegt so, dass sich Weiterverkaufen auf dem Gebrauchtmarkt nicht lohnt. Messe- und
  Einkaufsrabatte kommen nicht obendrauf. Das Fenster zeigt den Vergleich mit dem Laden, auch wenn der einmal günstiger ist.
- **Kein Aufspringen:** Eine kurze Meldung, wenn die Kapitänin anruft, und eine, wenn der Container da ist.

## 5. Standorte

### Zweiter Standort (seit 2.2)

- **«Standort Ost» ist ein zweites Gebäude in einer anderen Stadt, liegt aber auf demselben Grundriss weit östlich:** so braucht es keine zweite Karte, und im Koop können Spieler gleichzeitig an verschiedenen Standorten arbeiten.
- **Kauf ab Karrierestufe 15** (Serverraum, CHF 80’000) **und 16** (grosse Halle, CHF 150’000); im Endlos-Modus ist beides sofort zu haben.
- **Reisen ist sofort, am Rolltor der Zentrale bzw. am Eingang im Osten:** Fahrzeit wäre nur Warten. Was man trägt, kommt mit; ein angefangenes Kabel bleibt zurück, weil Kabel nicht von Stadt zu Stadt reichen.
- **Ein gemeinsames Lager:** der Ersatzteilschrank im Osten greift auf denselben Bestand zu wie die Werkbank; Lieferungen kommen weiter in der Zentrale an und Server werden dort gebaut – zwei getrennte Lager wären nur Buchhaltung.
- **Die gemietete Glasfaser ist im Kauf enthalten** (1 Gbit/s, 4 Ports, CHF 300 pro Tag, ausbaubar auf 10 und 40 Gbit/s) und verbindet die Switches im Osten mit dem Router der Zentrale; der Verkehr des Ostens geht über den Uplink der Zentrale, so bleibt es bei einem Internetanschluss.
- **Strom und USV sind pro Standort getrennt,** ein Stromausfall trifft immer nur einen Standort; Router und Glasfaser-Endgerät gehören dem Anbieter und laufen weiter, damit ein Ausfall nicht beide Städte mitreisst.
- **Neue Störung «Glasfaserschaden» (Bagger) mit Vorwarnung:** ohne zweite Route ist der Osten offline, mit zweiter Route (CHF 30’000, CHF 600 pro Tag) bleibt die halbe Bandbreite.
- **Georedundante Aufträge** gibt es erst, wenn der Osten mit Glasfaser steht: rund 30 % der grossen Aufträge, mindestens 99.9 % SLA, 1.9-fache Bezahlung. Sie brauchen je einen Server pro Stadt; einer allein liefert höchstens 85 % Qualität (zählt also anteilig als Ausfall), zusammen überstehen sie den Ausfall eines ganzen Standorts. Der Bereitschaftsserver trägt ein Viertel des Verkehrs als Synchronisation.
- **Der Test-Bot für das Balancing spielt nur die Zentrale:** der Osten ist ein freiwilliger Ausbau am Ende der Karriere und soll die geprüfte Grundkurve nicht verschieben. In den Szenario-Läufen baut er seit 7.7 auch Fernstandorte.

### KI-Campus (seit 2.9)

- **Der Campus ist ein drittes Gebäude direkt neben dem zweiten Standort,** erreichbar durch die Osttür des Serverraums Ost. Er teilt sich mit dem zweiten Standort Glasfaser, Ersatzteilschrank, Roboter und Zufahrt – ein eigener dritter Standort mit eigener Fahrt und eigener Leitung hätte viel Verwaltung gebracht, aber kaum Spiel.
- **Eigene Stromleitung mit eingebauter USV:** Stromausfälle am zweiten Standort treffen den Campus nicht, und seine Last zählt nicht gegen die USV des Standorts. Der Strom wird trotzdem normal bezahlt und zählt in den PUE.
- **Eingebaut statt nachgerüstet:** jedes Rack im Campus hat sofort die grösste Steckerleiste (32 Dosen, 30 kW) und die grosse Flüssigkühlung, der Raum kommt mit Klimastufe 3. Man soll dort KI-Racks füllen, nicht ausbauen.
- **Nur für KI:** im Campus laufen KI-Training, KI-Inferenz und die GPU-Cloud; andere Dienste lassen sich dort weder installieren noch mit einem Bauplan einbauen. 56 Rack-Plätze in vier Reihen.
- **Freigeschaltet auf der letzten Karrierestufe (16)** und in Endlos, Preis CHF 350'000 und CHF 3'500 Miete pro Tag. Dazu eine Herausforderung «Campus unter Volllast» (128 laufende Grafikkarten im Campus).
- **Blauer Epoxidboden,** damit man sofort sieht, dass man im Campus steht.
- **Die Spielfläche ist jetzt aus den Räumen berechnet** statt fest auf 62 Meter begrenzt – sonst hätte man den Campus nicht betreten können.

### Mehr Standorte (seit 3.3)

- **Zwei weitere Standorte, Nord und Süd,** je ein Serverraum mit 16 Rack-Plätzen, aufgebaut wie der erste Raum des Standorts Ost. Freigeschaltet auf der letzten Karrierestufe (16) und in Endlos; sie brauchen den Standort Ost nicht.
- **Jeder Standort hat etwas Eigenes, statt nur mehr Platz zu bieten:** im Norden ist es 9 °C kälter (die Kühlung braucht fast keinen Strom) und Strom aus Wasserkraft kostet 30 % weniger, dafür bringen Solardächer nur gut die Hälfte. Im Süden ist es 5 °C wärmer, Solardächer bringen 60 % mehr, Strom kostet 5 % mehr. Eigene Böden (hell-kühl im Norden, Terrakotta im Süden) zeigen, wo man steht.
- **Die Standort-Logik ist jetzt datengetrieben:** jeder Standort hat eigenen Strom, eigene USV, Roboter, Zutrittskontrolle, Solardach, Batterie und Abwärme – vorher war das alles fest auf zwei Standorte ausgelegt.
- **Jeder entfernte Standort hat eine eigene Glasfaser zur Zentrale** mit eigenem Anschluss und eigener Gebühr; die Ausbaustufe der Glasfaser gilt für alle Leitungen. Bauarbeiten, die die Leitung kappen, und die zweite Leitungsführung gibt es weiterhin nur zum Standort Ost – das hält die Störungen überschaubar.
- **Georedundante Aufträge bleiben bei Zentrale und Ost:** zwei Server in zwei Städten genügen, sonst müsste man wählen, welche zwei Standorte gemeint sind.
- **Fahren mit Zielwahl:** am Ausgang wählt man das Ziel mit E, F oder Q (Zentrale zuerst). Mit nur einem anderen Standort bleibt es bei einem Knopf wie bisher.

### Unterwasser-Rechenzentrum (seit 3.6)

- **Ein eigener Standort «See»:** eine Kapsel mit 16 Rack-Plätzen am Grund eines kalten Sees, erreichbar wie die anderen Standorte über die Fahrt am Ausgang, mit eigener Glasfaser, eigenem Strom und eigener USV. Ab Karrierestufe 14; kaufen kann sie nur, wer Roboter erforscht hat.
- **Das Wasser kühlt alles:** es gibt keine Klimaanlage und keinen Klima-Ausfall; die Pumpen brauchen nur 3 % der abgeführten Wärme als Strom. Hitzewellen spielen keine Rolle.
- **Teile fallen viel seltener aus** (etwa ein Drittel so oft) – die Kapsel ist dicht und mit trockenem Stickstoff gefüllt.
- **Nur Roboter tauschen Teile:** einbauen und verkabeln geht von Hand, defekte Teile ersetzen dort aber nur Roboter (eine Meldung sagt es, wenn man es selbst versucht). Das macht die Roboter, das automatische Gegenmittel, zur Bedingung statt zu einer neuen Last.
- **Keine Einbrecher und keine Sonne:** in die Kapsel kommt niemand, ein Solardach gibt es dort nicht.
- **Dunkler, blauer Stahlboden und Bullaugen** mit Blick in den See zeigen, wo man ist.

### Stadt, Bunker, Island und Wüste (seit 3.9)

- **Vier weitere Standorte, jeder mit einer klaren Stärke und einer Schwäche:**
  - **Stadt** (ab Stufe 10): nur eine Reihe Racks, hohe Miete und etwas teurerer Strom – aber Aufträge auf Servern hier zahlen 15 % mehr (kurze Wege zu den Kunden).
  - **Bunker** (ab Stufe 12): im Fels, kühl, ohne Sonne; keine Einbrecher und keine Stromausfälle von aussen; Aufträge mit mindestens 99.9 % SLA zahlen hier 20 % mehr.
  - **Island** (ab Stufe 15): sehr kalt und Ökostrom aus Erdwärme für weniger als die Hälfte – dafür nur halbe Glasfaser-Bandbreite.
  - **Wüste** (ab Stufe 15): die grösste Halle (40 Racks) und die stärkste Sonne, aber glühend heiss: Kühlung schafft weniger und braucht mehr Strom.
- **Eine zweite Reihe im Grundriss, aber jeder Standort für sich gezeichnet:** die neuen Standorte liegen im Plan südlich der ersten, damit das Spielbild nicht zu breit für Handys wird. Das Bild zeigt immer nur den Standort, an dem man steht – man sieht nie in eine andere Stadt.
- **Zielwahl mit Liste:** bei mehr als drei anderen Standorten öffnet der Ausgang ein Fenster «Wohin fahren?» mit allen Standorten, wie viele Server dort laufen und ob es dort warm wird oder ein Stromausfall ist.
- **Geldbonus im Auftrag sichtbar:** läuft ein Auftrag in der Stadt oder (mit strengem SLA) im Bunker, zeigt die Auftragskarte den Aufschlag.

### Echte Weltkarte und zweite Standorte (11.1)

- **Die Karte ist jetzt die Erde.**
  - Statt der erfundenen Insel zeigt sie die echte Welt als Pixelbild, 320 × 128 Pixel, von 83° Nord bis 61° Süd (ohne Antarktis).
  - Die Umrisse stammen aus den gemeinfreien Natural-Earth-Daten (1:50 Mio., Paket world-atlas) und stehen als Bitmaske im Code (`client/src/pix/worldmap.ts`). Bilddateien gibt es weiter keine.
  - `scripts/worldmap.mjs` erzeugt die Maske neu. Es prüft jeden Punkt auf der Kugel (d3-geo), weil der einfache Test in der Ebene an der Datumsgrenze ein falsches Landband über den ganzen Norden zeichnete.
  - Das Spiel färbt die Maske selbst: Eis im hohen Norden und auf Grönland, Tundra, grobe Wüstengebiete, dunkle Tropen, eine helle Küstenlinie und schwache Längen- und Breitengrade.
- **Die Standorte liegen an echten Orten**, passend zu ihrer Art:
  - Zentrale in Zürich, Ost in Istanbul, Nord in Lappland, Süd in Sevilla, die Unterwasser-Kapsel im Baikalsee, Stadt in New York.
  - Bunker in Colorado, Geothermie in Reykjavík, Wüste in Dubai, Hafen in Singapur, Bergstation in La Paz, Arktis auf Spitzbergen, Tropen in Manaus.
  - Die Namen tragen den Ort, etwa «Dubai (Wüste)». Wien und Luleå wären zu nah an Zürich und Spitzbergen gelegen, darum Istanbul und Lappland.
- **Sieben zweite Standorte derselben Art:** Québec (Nord), Tokio (Stadt), Kapstadt (Hafen), Nevada (Wüste), Neuseeland (Geothermie), Kongo (Tropen), Himalaya (Bergstation).
  - Jeder hat das Klima, die Regeln (Stadt-Zuschlag, Island-Glasfaser), den Boden, die Freischaltung in der Karriere und den Raum seiner Art, kostet aber 20'000 mehr.
  - Im Code heisst das `siteKind`: Überall, wo eine Art besondere Regeln hat, fragt das Spiel nach der Art statt nach dem einzelnen Standort.
  - Die neuen Räume stehen in freien Plätzen rechts in der zweiten und dritten Reihe des Grundrisses. Die Spielwelt wird so nicht grösser; das zählt für den Speicher am Handy.
  - Es sind sieben, weil für die Rack-Bezeichnungen (ein Buchstabe pro Raum) genau sieben Buchstaben frei waren.
  - Neue Arten mit eigenen Regeln habe ich bewusst noch nicht gebaut; die zweiten Standorte bringen mehr Welt, ohne neue Regeln zu lernen.
- **Megaprojekte an echten Orten**, je in der Nähe von dem, worum es geht und ohne einen Standort zu verdecken: Fusion in Culham, Solarpark in der Sahara mit Batteriepark daneben, Windpark in Patagonien, Gezeitenkraftwerk in der Bay of Fundy, Observatorium in der Atacama, Chipfabrik in Taiwan, Supercomputer bei Chicago, Arena in Buenos Aires, Funkstrecke in Sibirien, der Satellit über dem Pazifik und weitere. Das Seekabel führt von Zürich über den Atlantik nach New York, das CDN verbindet Zürich mit São Paulo, Mexiko-Stadt, Sydney und Moskau.
- **Beschriftung ohne Überlappung:** Die Namen gekaufter Standorte stehen unter, über, rechts oder links der Markierung, wo sie keine andere verdecken. Mit allen 20 Standorten findet jeder Name Platz.
- **«Weltreise»** verlangt Server an jeder Art von Standort, nicht an allen 20. Die Herausforderung «Auf allen Kontinenten» heisst im Text jetzt «13 Standorte besitzen», weil es mehr als 13 gibt.
- **Spielstand-Format 33:** Ältere Spielstände bekommen die sieben neuen Standorte ungekauft dazu. Koop-Protokoll 77.
- **Geprüft:**
  - Ein Test prüft, dass die Karte die Erde ist (Land und Meer an bekannten Orten, Landanteil), dass jeder Standort auf Land steht und dass keine zwei Markierungen sich überdecken.
  - Ein zweiter prüft die zweiten Standorte: eigener Raum ohne Überlappung, Ausstattung im Raum, alte Standorte unverändert, Klima und Freischaltung wie ihre Art, kaufbar, Migration.
  - Im Browser: Tokio kaufen, auf der Karte anklicken und dort ankommen, am PC und am Handy.

### Mondbasis (12.0)

- **Ein letzter Standort mit eigenen Regeln.** Die anderen 20 Standorte unterscheiden sich in Klima und Preis; der Mond
  dreht die Grundregeln um. So gibt es im Spätspiel noch einmal etwas Neues zu lernen, statt nur mehr vom Gleichen.
- **Offen nach dem Satelliten und mit Robotern.** Die Basis kostet 1,5 Millionen und braucht das fertige Megaprojekt
  «Satelliten-Rechenzentrum» und die Wartungsroboter. Vorher zeigt die Karte den Mond, sobald Megaprojekte offen sind,
  damit man weiss, worauf man spart. In Szenarien und Rätseln kommt er nicht vor, in der Sandbox ist er sofort offen.
- **Kein Stromnetz, aber auch kein Stromausfall.** Strom kommt von Solarpanels (ein Spieltag Sonne, ein Spieltag dunkel),
  einer Batterie und einem Reaktor, der ab dem ersten Tag 3 kW liefert (rund ein Dutzend Server; seit 12.2, vorher 10 kW). Reicht es nicht, fährt der Basiscomputer Server
  sauber herunter und weckt sie wieder: zuerst die ohne Kunden, Kundenserver erst, wenn gar nichts mehr geht. Eine zu
  dunkle Nacht ist so eine Pause und kein Absturz. Zwei Spielstunden vor Sonnenuntergang kommt eine Meldung, aber nur,
  wenn in der Nacht wirklich etwas schlafen wird.
- **Keine Luft.** Radiatoren statt Klimageräte (im Dunkeln 15 % besser, in der Sonne 20 % schlechter), fast ohne Strom.
  Lüfter gibt es nicht, also fallen auch keine aus.
- **Über eine Sekunde Verzögerung.** Nur Backup, Storage, Wetter-Simulation und KI-Training sind erlaubt, dafür zahlen
  Kunden dort 50 % mehr. Ein abgelehnter Dienst wird mit dem Grund erklärt.
- **Eigenes Lager und Rakete.** Ersatzteile für den Mond fliegen mit der Rakete (20 Teile, CHF 12'000 in vier Stunden oder
  Express). Der automatische Nachschub hält von jedem verbauten Teil zwei bereit, damit niemand Listen führen muss. Fertige
  Server und einzelne Teile kann man weiterhin selbst in der Hand mitnehmen. Was vor Ort gebaut wird, kostet das Dreifache.
- **Zwei Gefahren, ein Schild.** Sonnenstürme drücken die Verbindung und können ohne Schild bis zu zwei Server abstürzen
  lassen, Meteoriten reissen ein Loch in den Radiator. Beide kündigen sich drei Spielstunden vorher an. Mit dem Schild
  passiert fast nichts mehr, und ein Roboter auf dem Mond flickt den Radiator von selbst.
- **Aufbauplan statt Handbuch.** Fünf Schritte mit Prämien (erster Server, eigener Strom, drei Kunden, eine ganze Nacht,
  fertige Basis) zeigen immer nur, was als Nächstes dran ist.
- **Alles in einem Fenster.** Strom, Schild, Rakete und Aufbauplan stehen im Fenster «Mondbasis» (über Karte, Ausbau,
  Reaktor oder Teileschrank). Die Seiten im Tablet bleiben dadurch, wie sie waren.
- **Der Flug dauert zwei Sekunden und lässt sich wegklicken.** Wer «Ruhige Bilder» eingeschaltet hat, sieht ihn gar nicht.
- **Rack-Schilder mit zwei Buchstaben.** Alle 26 Buchstaben sind vergeben, darum heissen die Racks auf dem Mond MO1 bis MO24.

### Rechenzentrums-Schiff (12.4)

- **Warum ein Schiff:** Alle anderen Standorte liegen fest; ihre Vor- und Nachteile kennt man nach dem Kauf. Das Schiff
  stellt immer wieder eine Frage: bleiben oder weiterfahren? Es ist der erste Standort, bei dem man nach dem Bauen noch
  entscheidet.
- **Elf Häfen, jeder mit Strompreis, Wetter, Liegegebühr und einem Wunsch.** Jeder Hafen sucht drei Tage lang eine Art von
  Kunden, die an Bord dann 30 bis 60 % mehr zahlen. Die Wünsche folgen aus Kalendertag und Hafen: Alle im Koop sehen
  dasselbe, nichts muss gespeichert werden, und man kann vorausplanen. Gesucht wird nur, was schon freigeschaltet ist.
- **Die Tabelle zeigt die Ankunft, nicht die Abfahrt.** Entscheidend ist, was gesucht ist, wenn das Schiff da ist. Die
  Spalte «Mehr pro Std.» rechnet Liegegebühr und Strompreis gleich ein, damit niemand selbst rechnen muss.
- **Auf See ist es unbequem, aber nie gefährlich:** teurer Strom aus den Motoren, ein Zehntel der Bandbreite über Satellit
  (mit dem Satelliten-Rechenzentrum mehr) und keine Zuschläge, dafür keine Strafen für eine langsame Verbindung, keine
  Stromausfälle und keine Einbrecher. Sonst wäre Ablegen ein Risiko, das niemand eingeht.
- **Autopilot für alle, die sich nicht kümmern wollen** (anfangs aus). Er fährt nur, wenn es sich über zwei Tage rechnet,
  und seine Fahrten stehen nur im Verlauf. In einer Rechnung über 20 Tage brachten 12 gleichartige Kunden damit 26 % mehr
  als zu Hause, gemischte 16 %, bei sieben bis acht Überfahrten und ohne verlorenen Kunden.
- **Seewege von einem Skript statt von Hand.** Meine ersten, geschätzten Routen führten über Land. `scripts/searoutes.mjs`
  sucht jetzt auf der Weltkarte des Spiels den kürzesten Weg übers Wasser, mit Ärmelkanal, Gibraltar, Suez, Malakka und
  Panama als erlaubten Engstellen; ein Test prüft, dass kein Weg über Land geht.
- **Ein Standort wie jeder andere, wo es geht:** gleiche Racks, gleiche Kühlung, gleiches Lager. Teile bekommt man auch auf
  See aus dem Regal; eine eigene Fracht wie beim Mond hätte dasselbe noch einmal gefragt.
- **Zahlen:** 400'000 Franken, ab Karriere-Stufe 16, im Endlos-Modus sofort.

### Auf See (12.6)

- **Begegnungen statt Wartezeit:** Eine Überfahrt dauert bis zu 14 Spielstunden, und bisher passierte darin nichts. Auf
  Fahrten ab drei Stunden kommt jetzt in drei von vier Fällen genau eine Karte: Wale, Notruf, Container im Wasser, blinder
  Passagier, Sturmtief, Zugdrachen, Fracht, Äquatortaufe.
- **Zeit ist die Währung.** Anhalten kostet Minuten und bringt Ruf, Teile oder Geld; Wind und Sturmtief sparen Zeit. Das
  Schiff bleibt dabei auf der Karte, wo es ist, nur die Restzeit ändert sich.
- **Dieselbe Karte wie bei allen Entscheidungen:** gleiche Stelle auf dem Bildschirm, gleiche Einstellung zum Ausschalten,
  Schweigen kostet nichts. Danach wartet die nächste Karte an Land etwas länger, damit nicht zwei aufeinander folgen.
- **Mit Autopilot kommen keine.** Wer ihn einschaltet, will sich nicht kümmern.
- **Zuschläge werden gezählt:** Das Fenster des Schiffs zeigt, was die Häfen bisher gebracht haben. Darauf bauen zwei der
  acht neuen Herausforderungen und das Szenario «Handelsreise» auf (5'000 Franken Zuschläge in sieben Tagen, bis
  12.7 waren es 12'000; das Schiff gehört einem von Anfang an).
- **Ein Test gegen einen Fehler aus 12.4:** Das Fenster des Schiffs stürzte ab, wenn man es öffnete, nachdem man das
  Schiff gekauft hatte. `test/windows.test.ts` findet solche Stellen jetzt in allen Fenstern.

### Sonnensystem und Marskolonie (13.0)

- **Anlass:** «vielleicht weiter ins sonnensystem expandieren». Nach der Mondbasis kam nichts mehr. Eine zweite Mondbasis auf jedem Planeten wäre viel Arbeit für wenig Neues gewesen. Darum gibt es drei Teile, die sich je anders spielen.
- **Karte mit wandernden Planeten:**
  - Neun Ziele von Merkur bis Pluto. Sie laufen mit ihren echten Umlaufzeiten zueinander, aber im Zeitraffer: Ein Erdjahr dauert drei Spieltage. So kommt jedes Startfenster nach spätestens sieben Tagen wieder.
  - Die Entfernung bestimmt Flugzeit und Preis. Zum Mars dauert der Flug im besten Moment halb so lang wie im schlechtesten. Wer nicht warten mag, fliegt sofort; wer nicht aufpassen mag, bestellt den Start zum nächsten Fenster und kann ihn bis dahin gratis absagen.
  - Die Bahnen stehen im Bild in gleichen Abständen. Massstäblich sässen die inneren Planeten alle in der Sonne.
- **Expeditionen:**
  - Vor dem Start wird der Frachtraum gepackt: Energie, Funk, Schutz und Rechner. Solarzellen lohnen sich nur nahe bei der Sonne. Überall passt genau das Nötige hinein und ein Platz bleibt übrig, für einen Reparaturroboter (Sicherheit) oder einen Tank (Tempo). Das ist dieselbe Lehre wie im Rechenzentrum: Redundanz. Ein Test prüft das für alle Ziele.
  - Auf jedem zweiten Flug geht ein Modul kaputt. Ohne Roboter kostet das Sterne, aber nie den Aussenposten: Ein zweiter Flug bessert nach.
  - Der Knopf «Vorschlag» packt sinnvoll. Niemand muss rechnen.
  - Unterwegs kommt höchstens eine Karte (fünf verschiedene). Alle sind Gelegenheiten, keine Gefahren.
- **Aussenposten:** Jeder Stern bringt CHF 300 pro Stunde und je nach Ziel etwas anderes: Ökostrom, billigere Kühlung, eine günstigere Marsbasis, billigere Hardware, schnellere Forschung, kürzere Flüge, weniger Ausfälle, frühere Warnungen oder ein Ruf, der nicht unter eine Grenze fällt.
- **Mars mit Kolonie:**
  - Ein begehbarer Standort. Neu ist die Stadt daneben: Sie fragt nach Diensten, und solange alle laufen, wächst sie von 12 auf 20'000 Menschen. Hinter den Fenstern der Halle sieht man ihre Kuppeln.
  - Fehlt ein Dienst, wartet die Kolonie. Es gibt keine Strafen, und niemand kommt zu Schaden.
  - Ihre Aufträge brauchen keine Leitung zur Erde. Kunden auf der Erde nehmen den Mars nur für Dienste, denen Minuten Verzögerung nichts ausmachen, und zahlen dafür 30 % mehr.
  - Staubstürme sind die Stromausfälle des Mars. Sie nutzen dieselben Regeln, also hilft eine USV wie überall.
- **Damit es nicht zu viel wird:**
  - Alles öffnet erst nach drei Schritten der Mondbasis (im Sandkasten sofort) und passiert nur, wenn man es startet.
  - Es gibt ein einziges neues Fenster, erreichbar über die Karte und die Mondbasis. Der Kalender nennt Starts und Ankünfte.
  - Die Dienste der Kolonie stehen in der Meldungsspalte in einer Zeile, nicht in zehn. Kolonie und Katastrophennacht stören sich nicht.
- **Szenario «Rote Stadt»:** Wer noch weit vom Mond entfernt ist, kann den Mars dort ausprobieren. Bots, die alle 150 bis 340 Minuten einen Server bauten, schafften die 1200 Menschen in 2,1 bis 2,5 von 4 Tagen.
- **Balance (gerechnet, nicht von Menschen ausprobiert):** Alle neun Aussenposten mit drei Sternen kosten rund 4 Mio. nach Abzug der Prämien und bringen CHF 8100 pro Stunde. Die Kolonie zahlt auf der höchsten Stufe rund CHF 11'000 pro Stunde.
- **Behoben beim Bauen:** Wurde dasselbe Fenster zweimal direkt hintereinander geöffnet, malten zwei Zeichenschleifen in dasselbe Bild.
- **Bilder für Toki:** Bild 4 zeigt jetzt das Sonnensystem statt des Schiffs.
- **Spielstand:** Version 41 (`space`, `mars`, Standort `mars`). Protokoll 86.

## 6. Strom und Umwelt

### Strom, Wetter und Statistik (seit 2.5)

- **Nichts davon ist Pflicht:** ohne eigenes Zutun bleibt der Strom beim festen Preis wie bisher, und das Wetter verschiebt die Kühlkosten nur leicht. Alles Neue ist ein Angebot zum Sparen, kein zusätzliches Problem – und der Energiemanager nimmt die Tarifwahl ganz ab.
- **Jahreszeiten mit je sechs Spieltagen:** die Aussentemperatur folgt Jahreszeit und Tageszeit. Ist es draussen kühl, braucht die Kühlung weniger Strom (bis 35 % weniger), ist es heiss, mehr; erst über 30 °C verliert sie auch etwas Leistung.
- **Hitzewellen nur im Sommer und erst ab Karrierestufe 7,** mit Vorwarnung des Wetterdienstes und mit höchstens einem Viertel weniger Kühlleistung: wer Reserve hat, merkt kaum etwas.
- **Zwei Stromverträge:** ein Fixpreis und ein dynamischer Tarif (Nacht 55 %, Abendspitze 160 % des Fixpreises). Der Energiemanager (CHF 6’000, Forschung «Energietechnik») nimmt jede Stunde den günstigeren – das ist bewusst ein Komfort-Upgrade, damit niemand den Tarif von Hand verfolgen muss.
- **Solardach und Batterie pro Gebäude, beide ohne Bedienung:** die Sonne liefert tagsüber (im Sommer am meisten, je nach Bewölkung des Tages), die Batterie lädt mit Sonnenüberschuss und billigem Nachtstrom und gibt den Strom ab, sobald er teuer ist. Preise so, dass sich alles in wenigen Spieltagen zurückzahlt.
- **Abwärme ans Fernwärmenetz:** einmal gekauft, bringt jede Kilowattstunde Wärme Geld, im Winter am meisten.
- **Effizienz als PUE** (Gesamtstrom durch IT-Strom) und ein **Grün-Label:** ein Tag mit PUE höchstens 1.30 macht neue Aufträge am nächsten Tag 5 % teurer und bringt etwas Ruf. Das belohnt Winter, Abwärme-taugliche Kühlung und die KI-Version 4.
- **Statistik als eigene Tablet-Seite:** ein Wert pro Spielstunde (letzte 48) und pro Tag (letzte 30) wird im Spielstand mitgeführt. Diagramme mit einer Achse und einem Fadenkreuz, das alle Werte an der Stelle zeigt; dieselben Tageswerte gibt es als Tabelle. Einnahmen und Kosten tragen dieselben geprüften Farben wie das Finanzdiagramm.

### Eigenes Kraftwerk (seit 3.5)

- **Anteile statt eigener Bau:** man kauft Anteile an einem Windpark (300/900/2500 kW, günstig, schwankt mit dem Wind) und an einem Wasserkraftwerk (150/500/1500 kW, teurer, Tag und Nacht gleich). Ab Karrierestufe 8, mit der Energie-Forschung. Es gibt nichts zu warten und keine neue Gefahr.
- **Der Strom der Anteile ersetzt Netzstrom an allen Standorten zusammen** (wie eine Verrechnung über das Netz); Überschuss wird für 40 % des Strompreises eingespeist und zählt als Einnahme.
- **Der Wind eines Tages hängt nur von der Tagesnummer ab,** nicht von den Zufallszahlen des Spiels – so verschieben sich durch das Kraftwerk keine anderen Zufälle (Angebote, Störungen).
- **CO2-Bilanz:** Netzstrom zählt mit 0.13 kg pro kWh, Sonne und eigene Kraftwerke mit null. Der Ökostrom-Anteil eines Tages ist der Anteil von Sonne und Kraftwerk am Verbrauch.
- **Ökostrom-Kunden:** lag der Anteil gestern bei mindestens 50 %, will ein Teil der neuen Kunden Ökostrom und zahlt 20 % mehr. Fällt der Anteil darunter, zahlen sie vorübergehend ohne Aufpreis – kein Vertragsbruch, kein Ruf-Verlust. Dazu die Herausforderung «Grün wie die Alpen» (ein Tag mit 90 %).

### Jahreszeiten (seit 5.6)

- **Deko, die mit der Spielzeit wechselt:** Blumenkästen unter den Fenstern und ein Tulpenkübel im Frühling, Sonne im Fenster und eine Topfpalme im Sommer, fallende Blätter und ein Kürbis mit flackernder Kerze im Herbst, Schnee auf den Fenstersimsen, Schneeflocken, Lichterketten an den Aussenwänden und ein Tannenbaum im Winter. Rein optisch, gezeichnet direkt aus der Spielzeit, und mit «Leben im RZ» abschaltbar.
- **Zwei Kunden-Anstürme der Saison:** das Weihnachtsgeschäft (Webshops, im Winter) und ein Sommer-Sportturnier (Streaming, im Sommer). Sie gehören zum bestehenden Ansturm-System mit einem Tag Vorwarnung, kommen nur in ihrer Saison und dort öfter als die anderen.

### Katastrophennacht (12.1)

- **Eine Prüfung, die man annimmt.** Etwa einmal pro Woche kündigt sich mittags ein schwerer Sturm an. Wer nichts
  antwortet oder ablehnt, verliert nichts: Der Sturm zieht vorbei. So stört die Nacht niemanden, der gerade in Ruhe bauen
  will, und die Ankündigung lässt sich im Fenster ganz abschalten.
- **Vier Wellen, die jeder schon kennt.** Stromausfall, DDoS, defekte Kühlung und zum Schluss noch einmal Strom oder
  Glasfaser. Neu ist nur die Reihenfolge und das Tempo, nicht die Bedienung. Der Zufall pausiert in dieser Nacht, damit
  nicht noch mehr dazukommt.
- **Gezählt wird, wer online bleibt.** Der Anteil der Kunden vom Abend, die über die ganze Nacht erreichbar sind, gibt ein
  bis drei Sterne (60, 85, 95 %) und eine Prämie von 2, 5 oder 10 Stunden Einnahmen. Kunden, die im Zorn kündigen, zählen
  als offline; wessen Vertrag einfach endet, zählt nicht mit.
- **Vorbereiten statt Glück.** Von Mittag bis 20 Uhr kann man Generator, Filter und Techniker mieten, jede Massnahme hilft
  gegen eine Welle. Das Fenster sagt vorher, ob die eigene USV für den ersten Ausfall reicht. In einer Simulation mit dem
  grossen Beispielstand fiel ohne USV beim ersten Blitz alles aus; darum überbrückt der Generator den Ausfall sofort.
- **Halbe Strenge.** Ausfälle zählen während des Sturms nur halb gegen die SLA: Kunden haben Verständnis, und ein
  misslungener Versuch kostet nicht die Firma.
- **Sturmstärke 1 bis 5.** Nach einer Nacht mit drei Sternen wird der nächste Sturm stärker: längere Ausfälle, mehr
  Angriffe, zwei defekte Kühlungen, dafür 15 % mehr Prämie pro Stufe. Auch der stärkste erste Ausfall (155 Minuten) ist
  kürzer, als eine USV bei voller Last hält (200 Minuten).
- **Blitz, Regen und Donner.** Fenster im Regen, ein heller Doppelblitz alle paar Sekunden und Donner aus Rauschen. Mit
  «Ruhige Bilder» blitzt nichts.
- **Erst ab einem grösseren Betrieb:** Karrierestufe 10 oder im Endlos-Modus, wenn die späten Systeme offen sind, und nur
  mit mindestens acht Kunden. In der Sandbox, in Szenarien, in Rätseln und ohne Störungen kommt kein Sturm.

### Wetterstation (13.39)

- **Das Wetter ist jetzt vorhersehbar:** Die Sonne eines Tages kommt wie der Wind aus der Nummer des Tages statt aus dem Zufall. Darum
  trifft ein, was für morgen angesagt ist. Weiter voraus wird die Vorhersage ungenauer, und das steht mit Prozent dabei.
- **Nicht nur schön, sondern nützlich:** Zu jedem Tag steht, wie viel Strom das Kühlen kostet und was Solardach und Windpark liefern. Dazu
  höchstens drei Hinweise, der dringendste zuerst, zum Beispiel ein Raum, dessen Kühlung in der Mittagshitze nicht reicht.
- **Kein neuer Reiter und keine Meldung:** Die Station steht zuoberst auf der Seite «Energie». Wer sie nicht braucht, überliest sie.
- **Wetterhäuschen:** Fürs Büro gibt es das alte Häuschen mit den zwei Figuren. Wer draussen steht, zeigt das Wetter von morgen.
- **Bestehende Spiele laufen gleich weiter:** Die frühere Zufallszahl wird weiter gezogen, damit sich sonst nichts verschiebt.

## 7. Kunden und Aufträge

### Kunden-Ereignisse, Ausschreibungen, GPU-Cloud und Sicherheit (seit 2.6)

- **Grundsatz für alles Neue: es soll nicht überfordern.** Jede neue Gefahr kommt mit Vorwarnung und mit einem Gegenmittel, das automatisch wirkt (Sicherheits-Abo, Zutrittskontrolle); Chancen wie Ereignisse und Ausschreibungen sind freiwillig.
- **Kunden-Ereignisse** (Black Friday für Webserver, Spielstart für Game-Server, Quartalsabschluss für Datenbanken) stehen einen Spieltag vorher im Kalender: der Verkehr des Dienstes steigt auf das 2.5- bis 3-fache, und wer volle Qualität hält, bekommt 50–60 % mehr Geld. Während eines Ereignisses zählen Engpässe bei keinem Kunden als Ausfall – auch nicht bei denen, die sich den Uplink mit dem Ansturm teilen –, nur ein echter Ausfall zählt. Der Kalender sagt, ob der Uplink reicht. Ab Karrierestufe 6.
- **Ausschreibungen:** ab Stufe 7 hin und wieder ein Grossauftrag über drei bis acht gleiche Server, offen für einen Spieltag, mit Mindestruf. Nach der Zusage gibt es eine lange Vorbereitungszeit (6 Stunden plus eine pro Server), in der fehlende Server nicht als Ausfall zählen; laufen alle rechtzeitig, gibt es einen Bonus von einem halben Tagesumsatz und Ruf. Wer die Frist verpasst, verliert nur den Bonus. Baupläne machen das Nachbauen leicht.
- **GPU-Cloud als Kundendienst:** Kunden mieten funktionierende Grafikkarten mit genug Speicher; mehrere Aufträge teilen sich die Karten eines Servers wie Kerne und RAM. Angebote gibt es, sobald Grafikkarten erforscht sind, und sie bleiben wie alle Aufträge mit dem Erforschten erfüllbar. Der Karriere-Bot nimmt sie nicht an; in den Szenario-Läufen baut er seit 7.7 GPU-Server.
- **Trainingsaufträge von Kunden** laufen auf denselben Trainingsservern wie die eigene KI: jede Karte rechnet zuerst für den Kundenauftrag mit der frühesten Frist, den sie halten kann, dann für die eigene KI. Bezahlt wird bei Abschluss; die Fristen sind grosszügig, eine verpasste kostet ein Viertel als Strafe und etwas Ruf. Seit 8.0 kommen sie mit eigenen Trainingsservern häufiger und zahlen mehr (siehe «Quantencomputer und Trainingsaufträge»).
- **Ransomware ab Stufe 9:** verdächtige Anmeldungen werden angekündigt; «Konten sperren» oder ein gezogenes Netzwerkkabel verhindern den Angriff, das Sicherheits-Abo (CHF 300 pro Tag) wehrt ihn immer ab. Ein verschlüsselter Server läuft nicht, bis er aus einem laufenden Backup-Server wiederhergestellt (20 Sekunden) oder neu aufgesetzt wird. Lösegeld zahlen gibt es bewusst nicht.
- **Einbrecher ab Stufe 8:** die Alarmanlage meldet Bewegung, dann läuft ein sichtbarer Einbrecher zum Lager, nimmt Teile bis höchstens 15 % des Lagerwerts und geht wieder. Wer ihm auf drei Meter nahe kommt, verscheucht ihn; eine Zutrittskontrolle (CHF 9’000 pro Gebäude) hält ihn ganz draussen. Ohne Teile im Lager kommt keiner.
- **Ein DDoS gilt als überstanden, wenn der angegriffene Kunde sein SLA hält;** Probleme bei anderen Kunden zählen nicht dagegen. Zählt ein Angriff nicht, sagt die Meldung am Ende warum.
- **Angriff und Stromausfall für ein Karriereziel sind Pflicht, nicht Glückssache** (ab Version 2.6.2): auf Stufe 8 (Stromausfall) und 9 (DDoS) wird die Störung etwa anderthalb Minuten nach Erreichen der Stufe angekündigt, und nach jedem missglückten Versuch wieder, auch wenn gerade eine andere grosse Störung läuft. Die Karriere-Ansicht zeigt, wann. Angegriffen wird ein gesunder, laufender Auftrag, der länger dauert als der Angriff – jeder Dienst kann es treffen, damit niemand ohne Ziel bleibt.
- **Drei Wege durch einen DDoS:** «Traffic filtern» (geht schon während der Vorwarnung), der Schutzdienst, oder den angegriffenen Server drosseln – gedrosselt bleibt der Kunde im SLA und zahlt nur weniger. Vorher empfahl der Hinweis das Drosseln, liess den Kunden dabei aber sein SLA verletzen.
- **Ein Klimagerät, das auf die Reparatur wartet,** blockiert keine anderen grossen Störungen mehr.
- **Der Test-Bot sperrt Konten bei einer Warnung** und stellt verschlüsselte Server wieder her, wie es ein aufmerksamer Spieler tun würde – so prüft der Karriere-Test weiterhin das Grund-Balancing.

### Neue Kunden, Messe und Gebrauchtmarkt (seit 2.8)

- **E-Mail-Hosting ab Stufe 5:** kleine Firmen (Bäckerei, Garage, Verein …) mit 1–4 Kernen und wenig Speicher. Mehrere teilen sich einen Server, darum zählt die Mindestvergütung nur rund einen Viertel eines Servers. Sie bleiben doppelt so lange und verlängern ohne SLA-Verstoss von selbst auf demselben Server – «treu» heisst hier: keine Arbeit mit Verlängerungen. Für Ausschreibungen gibt es keine E-Mail-Kunden, ein Grossauftrag über mehrere Mailserver wäre unsinnig. Läuft auch unter Windows.
- **Video-Streaming ab Stufe 7:** viel Bandbreite (bis 4.5 Gbit/s) und viel Speicher mit RAID-Pflicht ab der dritten Stufe, nur unter Linux. Dazu ein eigenes Kalender-Ereignis «Cup-Final». Stufe 7 wurde gewählt, weil ab dort die Uplink-Stufe für die mittleren Streaming-Kunden erreichbar ist.
- **Hardware-Messe ab Stufe 4, etwa jede Woche:** einen Spieltag vorher angekündigt (Meldung, Kalender und Shop), sechs Spielstunden lang 15 % Rabatt auf alles und 35 % auf eine Teilart. Sie ist eine reine Chance – wer sie verpasst, zahlt den normalen Preis.
- **Gebrauchtmarkt statt Sofortverkauf allein:** an der Werkbank gibt es sofort 50 %, im Gebrauchtmarkt nach 1.5 bis 5.5 Spielstunden 70–80 % des Neupreises. Inserate lassen sich zurückziehen, höchstens 12 gleichzeitig. Wie der Sofortverkauf zählt der Erlös nicht als Betriebseinnahme, damit die Bestenliste nicht durch Teilehandel verzerrt wird.

### Tägliche Aufträge und Spotmarkt (seit 3.0)

- **Drei Tagesaufträge pro Spieltag,** gezogen aus einem Pool, der nur anbietet, was dieses Rechenzentrum schaffen kann: Tagesumsatz, neue Aufträge annehmen, einen Server bauen, mehr Server gleichzeitig laufen lassen, eine Forschung abschliessen, Teile im Gebrauchtmarkt verkaufen; ein defektes Teil tauschen erst ab acht laufenden Servern und nicht im friedlichen Modus (sonst fällt vielleicht nichts aus); «kein SLA-Verstoss bis Mitternacht» erst ab zwei Kunden; KI-Nutzer nur mit laufender KI. Roboter-Tausche zählen mit – der automatische Helfer soll nicht bestrafen.
- **Belohnung:** jeder Auftrag etwa eine Stunde Einnahmen, alle drei zusammen nochmals so viel und +2 Ruf. Ab Karrierestufe 2, in Endlos immer. Unerledigte Aufträge verfallen um Mitternacht ohne Strafe.
- **Prämien zählen nicht als Betriebsgewinn:** Tagesaufträge und Herausforderungen erhöhen die Kasse, aber nicht die Einnahmen im Kassenbuch – sonst hätte eine Prämie von 500'000 die Bestenliste «bester Tagesgewinn» verzerrt. Stufenprämien der Karriere bleiben wie bisher, weil sie für alle gleich sind.
- **Spotmarkt mit nur einem Schalter** (ab Stufe 6, unter Finanzen): freie Kerne und Grafikkarten laufender, erreichbarer Server werden stundenweise vermietet. Aufträge und die eigene KI gehen immer vor. Der Preis schwankt über den Tag (nachts tief, nachmittags hoch) mit etwas Zufall. Vermietet wird nur, was mindestens 25 % mehr bringt als der zusätzliche Strom – so kann der Schalter nie Geld kosten. Er bringt bewusst nur einen kleinen Zusatz (etwa 5 % der Einnahmen), damit Aufträge das Wichtigste bleiben.
- **Zwei neue Herausforderungen:** zehn Tage mit allen drei Tagesaufträgen und 100'000 vom Spotmarkt.

### Kunden-Geschichten und Firma (seit 3.4)

- **Fünf Stammkunden mit Geschichte** (heute 70) (Postkarten-Start-up, Spielestudio, Filmstudio, Klinik, Robotik-Start-up), je drei bis vier Kapitel. Jedes Kapitel ist ein ganz normales Angebot mit einem kurzen Text, das 15 % mehr zahlt und mit jedem Kapitel 5 % mehr; am Ende gibt es eine Prämie und +3 Ruf. Die Geschichten beginnen je nach Karrierestufe und warten, bis der nötige Dienst gefragt ist.
- **Höchstens zwei Geschichten gleichzeitig,** damit die Auftragsliste nicht voll davon ist. Statt einer normalen Verlängerung kommt zwei Spielstunden später das nächste Kapitel.
- **Kein Druck:** wird ein Kapitel abgelehnt, verloren oder mit SLA-Verstoss beendet, kommt es nach einem halben Spieltag wieder. Die Geschichte geht nie verloren.
- **Firma gestalten ist reine Freude, kein Zwang:** Name, eine von acht Farben und eines von vier Logos. Deko gibt es pro Raum in vier Arten (Leuchtschild mit Name und Logo, Hängepflanzen, Boden-Logo, Lichtband in der Firmenfarbe); die erste Deko eines Raums bringt +1 Ruf, sonst ist sie nur schön. Im Koop teilen sich alle die Firma.
- **Ruf-Titel** vom «Hinterhof-Bastler» (0 %) über «Kleiner Hoster», «Regionaler Anbieter», «Landesweiter Anbieter» und «Internationaler Konzern» bis zum «Hyperscaler» (95 %). Ein neuer Titel wird gemeldet; der höchste erreichte bleibt gespeichert, auch wenn der Ruf wieder sinkt.

### Banken und Wetter-Simulationen (seit 5.4)

- **Banken (ab Karrierestufe 9):** schnelle, redundante Disks (SSD/NVMe, ein Ausfall erlaubt), SLA von 99,9 % oder 99,99 %, oft Windows – und 30 % mehr Geld. Sie kommen nur, solange das Sicherheits-Abo läuft: so bekommt das Abo einen klaren Nutzen, ohne Pflicht zu werden.
- **Wetter-Simulationen (ab Karrierestufe 8, mit der grossen Plattform):** sehr viele Kerne und viel RAM für nur ein bis zwei Tage, Linux, lockere SLA, 25 % mehr Geld für die Eile. Sie passen besonders zu den neuen ARM-Servern; der Referenz-Bauvorschlag nimmt ARM von selbst.
- **Freigeschaltet wird nur, was baubar ist** (Forschung vorhanden), damit nie ein Angebot erscheint, das sich mit dem Erforschten nicht erfüllen lässt.

### Kundenbewertungen (seit 5.5)

- **Jeder Kunde bewertet am Vertragsende mit 1–5 Sternen und einem kurzen Satz.** Massgebend ist, wie viel vom erlaubten Ausfall (SLA-Budget) er im schlimmsten Moment verbraucht hat: unter 20 % fünf Sterne, unter 60 % vier, bis 100 % drei, ein SLA-Verstoss zwei, ein verlorener Kunde einen.
- **Gute Bewertungen bringen etwas Ruf** (fünf Sterne +1, vier +0,5). Schlechte kosten nichts zusätzlich – der Verstoss oder Verlust wird schon bestraft; so bleibt es eine Belohnung.
- **Im Tablet unter «Firma»** stehen der Schnitt und die fünf neuesten Bewertungen; jede zehnte Bewertung meldet den Schnitt (seit 7.8 nur noch im Protokoll). Keine Meldung pro Bewertung, damit es im grossen Rechenzentrum nicht zu viele werden.

### Die Stadt (13.28)

- **Jeder Vertrag ist ein Haus:** Bäckerei, Bank, Bibliothek, Spielhalle, Fernsehturm, Wetterstation und so weiter, je nach Dienst und
  Grösse. Die Fenster leuchten, solange der Dienst läuft, flackern, wenn er zu langsam ist, und bleiben dunkel, wenn er ausfällt.
  So sieht man, für wen man arbeitet, statt nur eine Liste.
- **Unter der Strasse** ist der Boden aufgeschnitten: Lichtpunkte laufen vom Rechenzentrum durch die Glasfaser zu jedem Haus.
- **Alles kommt aus dem Spielstand:** Tageszeit, Jahreszeit, Sturm, Firmenfarbe und Logo, Grösse der Firma, Konkurrenz. Wer neu dazukommt,
  zieht ins erste leere Haus und bleibt dort.
- **Nützlich ist es auch:** Ein Knopf springt von einer Störung zur nächsten, und ein Tippen zeigt, wie es jemandem geht.
- **Etwa einmal am Spieltag winkt jemand.** Wer hingeht, hört ein paar nette Worte und bekommt Kuchen fürs Team, ein Trinkgeld in Höhe von
  vier Stunden dieses Vertrags, etwas Ruf oder ein kleines Möbelstück. Es gibt keine Meldung dazu, nur eine Zeile bei den Kunden. Wer nicht
  hingeht, verpasst nichts, es wird einfach weiter gewinkt.
- **Der Zufall des Spiels bleibt unberührt** (`shared/src/city.ts` rechnet mit eigenen Zahlen), damit Tages-Challenges für alle gleich sind.

## 8. KI und Quantenrechner

### Eigene KI (seit 2.3)

- **Die KI ist beides: ein Produkt und eine Assistentin.** Fertige Versionen bringen als eigener Dienst laufend Geld; ab Version 2 hilft sie zusätzlich im Betrieb – so lohnt sich jede neue Version doppelt.
- **Drei Grafikkarten statt einer abstrakten «KI-Leistung»:** Vektor G16 (16 GB), G48 (48 GB) und X80 (80 GB) werden wie alle Teile an der Werkbank eingebaut. Wie viele passen, bestimmen Mainboard und Gehäuse (eine pro Höheneinheit); das neue Mainboard Tensor G4 nimmt vier. Sie ziehen viel Strom und machen viel Wärme, damit PDUs, Netzteile, Kühlung und USV wieder eine Rolle spielen.
- **Zwei neue Dienste unter Linux: «KI-Training» und «KI-Inferenz».** Sie brauchen mindestens eine Grafikkarte und die Forschung «Eigene KI» (Karrierestufe 11); die Grafikkarten kommen eine Stufe früher, die grossen X80 ab Stufe 13.
- **Training läuft über Spielzeit auf allen Trainingsservern zusammen.** Gezählt wird Rechenleistung (TFLOPS) – aber nur von Karten, in die das ganze Modell passt; grössere Versionen verlangen also grössere Karten. Jede Version kostet beim Start Geld für Daten und Lizenzen.
- **Zwischenstände alle zwei Minuten:** stürzt ein Trainingsserver ab (Stromverlust, Überhitzung, hart ausgeschaltet), geht nur die Arbeit seit dem letzten Zwischenstand verloren; sauberes Herunterfahren kostet nichts. Das macht USV und Kühlung beim Training wichtig, ohne Stunden Arbeit auf einen Schlag zu vernichten.
- **Inferenz auf beliebig vielen Servern, mit mehreren Instanzen pro Server:** jede Instanz braucht den Speicher der Version auf einer Karte und einen Teil ihrer Rechenleistung; ein Server fährt so viele, wie passen, oder weniger, wenn man ihn begrenzt (spart Strom und Wärme).
- **Nutzer kommen langsam (etwa anderthalb Minuten) und gehen schnell (etwa eine Viertelminute),** wenn kein Platz für sie ist; die Nachfrage wächst mit jeder Version und mit dem Ruf. Jeder Nutzer bringt pro Stunde einen festen Betrag und braucht 0.2 Mbit/s – die Inferenz belastet also auch das Netzwerk.
- **Die Live-Version wählt man selbst:** eine neue Version braucht grössere Karten; wer die Hardware noch nicht hat, lässt die alte weiterlaufen.
- **Fünf Versionen, vier Hilfen im Betrieb:** v2 warnt 30 s früher vor Hardware-Ausfällen, v3 sagt bei Warnungen, ob der Ersatz im Lager ist, und bestellt ihn auf Knopfdruck, v4 senkt den Strom der Kühlung um 15 %, v5 handelt 10 % bessere Aufträge aus. Die Hilfen bleiben, auch wenn gerade keine Version live ist.
- **Zwei neue Achievements** (erste Version fertig, 5000 Nutzer gleichzeitig) füllen die 30 Plätze von Toki.

### Quantenrechner (seit 3.1)

- **Ein Quantenrechner steht auf einem Rack-Platz** (Forschung «Quantenrechner» ab Stufe 14, CHF 600'000, höchstens zwei). Er ist kein Server, den man zusammenbaut, sondern eine fertige Maschine – sonst wäre er nur ein weiterer Servertyp.
- **Abkühlen statt Einbauen:** nach dem Kauf kühlt er vier Spielstunden lang auf 15 mK ab (35 kW), danach braucht er 22 kW. Fehlt der Strom (Stromausfall ohne USV), ist er nach 20 Minuten warm und muss neu abkühlen. Wird ein Stromausfall angekündigt und es gibt keine USV, warnt eine Meldung; die USV ist das automatische Gegenmittel. Im KI-Campus hat er die eigene Stromleitung.
- **Ein kühler Raum zählt:** bis 25 °C rechnet er voll, bei 32 °C nur noch mit 30 %. 30 % seiner Leistung geht als Wärme in den Raum, den Rest gibt die eigene Kälteanlage nach draussen ab.
- **Aufträge wie bei der KI:** Forschungsinstitute fragen an (bis 8.0 alle sechs bis zwölf Spielstunden, höchstens drei offen; seither häufiger, siehe unten). Angenommene Aufträge rechnet er selbständig ab, der mit der frühesten Frist zuerst. Die Frist ist grosszügig (doppelte Rechenzeit plus Warteschlange plus sechs Stunden); wer sie verpasst, zahlt einen Viertel als Strafe.
- **Lohnt sich spät:** ein Auftrag bringt etwa CHF 110 pro Rechenminute, eine Maschine also rund CHF 6'600 pro Stunde, wenn sie voll ausgelastet ist. Gemessen waren es nur rund 5200; seit 8.0 sind es 150 pro Rechenminute (siehe unten). Dazu die Herausforderung «Quantensprung» (fünf Aufträge).

### Quantencomputer und Trainingsaufträge (8.0)

- **Gemessen** in der Simulation über 10 Spieltage, jeder Auftrag angenommen, gut gekühlt:
  - Ein **Quantencomputer** (600 000) brachte rund 5200 pro Stunde bei 74 % Auslastung und hatte sich nach knapp 5 Spieltagen bezahlt gemacht. Ein **zweiter brachte gar nichts**: beide teilten sich dieselben wenigen Aufträge (einer alle 6–12 Spielstunden).
  - Ein **Trainingsserver** für Kunden (vier 48-GB-Karten, rund 28 000) bekam nur 4–8 Aufträge in 10 Tagen, war zu 6–14 % beschäftigt und brachte 70–190 pro Stunde – bezahlt nach 6–17 Tagen. Die Bezahlung pro Rechenleistung war in Ordnung, es kamen schlicht zu wenige Aufträge (einer alle 1–2 Tage).
- **Geändert:** Quanten-Aufträge kommen alle 4–8 Spielstunden, geteilt durch die Zahl der Quantencomputer; die Warteschlange wächst mit; die Bezahlung pro Rechenminute steigt von 110 auf 150. Ergebnis: rund 9000 pro Stunde je Rechner, bezahlt nach knapp 3 Spieltagen, und der zweite bringt gleich viel. Trainingsaufträge kommen mit einem Trainingsserver alle 6–12 Spielstunden, mit mehr Servern öfter (bis zum Vierfachen); ohne Trainingsserver wie bisher selten. Die Bezahlung steigt von 0,05 auf 0,07 pro TFLOPS-Minute. Ergebnis: rund 580 pro Stunde, bezahlt nach etwa 2 Spieltagen – zusätzlich zum eigenen KI-Training, das die übrige Zeit nutzt. Die Herausforderungen «10/40/100 Trainingsaufträge» werden damit erreichbar.
- **Kein Meldungs-Spam dadurch:** Neue Trainings- und Quanten-Aufträge springen nicht mehr einzeln auf. Stattdessen eine ruhige Zeile links («Trainingsaufträge warten: 2») und eine Zahl am Tablet-Reiter. Ein Test hält Auslastung und Bezahlung fest.

## 9. Firma und Spätspiel

### Büro und Team (seit 3.2)

- **Das Büro ist ein neuer Raum der Zentrale** im bisher freien Platz nördlich der Halle, mit einer Tür zum Serverraum A (ab Stufe 5, CHF 25'000, CHF 150 Miete pro Tag). Es hat keine Rack-Plätze, sondern vier Schreibtische, eine Kaffeebar, ein Sofa und eine Pflanze. Ein Holzboden zeigt, dass hier keine Server stehen.
- **Vier Leute, jede mit einer klaren Wirkung und einem Tageslohn:** Technikerin (Einrichtung von RAID, Betriebssystem und Dienst 50 % schneller, Klimareparaturen doppelt so schnell, CHF 450), Verkäufer (Aufträge zahlen 8 % mehr, ein Angebot mehr offen, CHF 600), Einkäuferin (Teile 5 % günstiger, Standardversand gratis, CHF 350), Forscher (Forschung 25 % schneller, CHF 700). Alles wirkt automatisch; man kann jederzeit einstellen und entlassen. Keine Moral, keine Krankheit – das Team soll helfen, nicht beschäftigen.
- **Löhne sind eine eigene Zeile im Kassenbuch** und zählen zum Betriebsgewinn wie Miete und Gebühren. Wie Miete und Gebühren hängen sie vom Schwierigkeitsgrad ab.
- **Wer eingestellt ist, steht sichtbar am Schreibtisch,** der Bildschirm leuchtet.
- **Kaffee:** an der Kaffeemaschine gibt es Kaffee, danach geht man zwei Spielstunden lang 30 % schneller. Ein kleiner Grund, das Büro zu besuchen; jede Person im Koop hat ihren eigenen Kaffee.

### Entscheidungs-Karten (seit 4.7)

- **Alle 5 bis 9 Spielstunden (seit 7.8 alle 7 bis 11) eine Karte mit zwei Möglichkeiten**, links im HUD: Werbekampagne, Überstunden, Restposten-Händler, Startup-Anteile, Kunden-Wette, Spende, Praktikantin, Spartarif, Hackathon, Reportage (heute 96, siehe «Mehr Inhalt»). Jede hat einen klaren Preis und Nutzen; es gibt keine «falsche» Antwort, nur Abwägungen.
- **Nicht antworten kostet nichts:** die Karte verfällt nach 2½ Spielstunden ohne Folgen, und sie lässt sich in den Einstellungen ausblenden. Damit bringt sie Abwechslung, ohne Druck zu machen.
- **Beträge in Stunden-Einnahmen** (z. B. Kampagne = 3 Stunden Einnahmen): so bedeutet eine Entscheidung früh und spät gleich viel.
- **Zwei Glücksspiele:** das Startup zahlt in 30 % der Fälle das Dreifache zurück, sonst die Hälfte (leicht positiver Erwartungswert, aber ein echtes Risiko); die Wette gewinnt, wer einen Tag lang keinen SLA-Verstoss hat. Der Ausgang des Startups wird beim Investieren gezogen, damit Koop-Spieler denselben sehen.
- **Der Spartarif bringt eine angekündigte Gefahr:** einen Testausfall am Hauptsitz mit normaler Vorwarnung – wer eine USV hat, verdient daran.
- **Ab Karrierestufe 3 und im normalen Endlosspiel,** nicht im Tutorial, Sandkasten oder in Szenarien (dort würden sie das Rennen verfälschen). Im Koop kann jeder antworten, wer zuerst klickt, entscheidet.
- **Ausgaben zählen als Investition** (nicht im Tagesgewinn der Bestenliste), Gewinne aus Wette und Startup ebenfalls nicht als Betriebseinnahmen.

### Rechenzentrums-Preis (seit 4.8)

- **Die Jury kommt am Ende jeder Saison** (alle 6 Spieltage, rund 2½ Stunden) statt jede Woche: so passt sie in den Kalender des Spiels, und eine Medaille bleibt etwas Besonderes. Vier Saisons hintereinander mit durchschnittlich 75 Punkten machen das «RZ des Jahres».
- **Vier Noten zu je 100 Punkten:** Verfügbarkeit (Abzug pro SLA-Verstoss und verlorenem Kunden), Effizienz (durchschnittliche PUE der Saison, 1,3 = volle Punkte), Grünstrom (durchschnittlicher Anteil) und Ordnung (Dinge am Boden, eingebaute defekte Teile, ausgelöste Stromverteiler – im Moment der Bewertung). Ab 55 Bronze, ab 70 Silber, ab 85 Gold. Ohne Grünstrom ist Silber möglich, Gold verlangt alle vier.
- **Belohnt gutes Spielen statt mehr Arbeit:** Preisgeld in Stunden-Einnahmen (Bronze 3, Silber 6, Gold 12, Jahr 24) und etwas Ruf. Das Preisgeld zählt wie die anderen Prämien nicht als Betriebseinnahme.
- **Der Zwischenstand steht im Tablet unter «Firma»,** mit dem schwächsten Bereich als Tipp – so weiss man, worauf es ankommt. Das Ergebnis erscheint als Fenster, wenn gerade keines offen ist, sonst als Meldung.
- **Pokale im Regal neben dem Shop-Terminal,** direkt aus dem Spielstand gezeichnet.
- **Nur für echte Betriebe:** ab Karrierestufe 5 und im normalen Endlosspiel, mit mindestens drei bedienten Kunden; nicht im Tutorial, Sandkasten oder in Szenarien.

### Megaprojekte (seit 4.9)

- **Ein Ziel für das viele Geld im Spätspiel:** vier grosse Vorhaben (heute 30) in je drei Etappen – eigenes Unterseekabel, Anteil am Fusionsreaktor, Satelliten-Rechenzentrum, Supercomputer-Zentrum. Zusammen kosten sie rund 13 Mio. und dauern pro Etappe 8 bis 36 Spielstunden.
- **Jede fertige Etappe bringt sofort ein Drittel des Bonus,** damit sich Sparen lohnt, bevor alles fertig ist: Uplink +15 % pro Etappe (am Ende volle Bandbreite nach Island), 2 MW Ökostrom pro Etappe (Überschuss wird verkauft, zählt für Grünstrom und CO2), CHF 1'500 pro Stunde pro Etappe, Forschung +30 % und KI-Training +15 % pro Etappe.
- **Gebaut wird von selbst, ohne Gefahren:** man bezahlt eine Etappe, die Bauzeit läuft, fertig. Keine neue Pflicht, keine neue Störung – es soll belohnen, nicht beschäftigen.
- **Sichtbar auf der Karte:** das Kabel übers Meer, die Fusionskuppel, der Satellit mit Funkstrecke zur Zentrale, der Supercomputer-Turm; was im Bau ist, leuchtet orange. Im Tablet unter «Firma» stehen Etappen, Bonus und Bauzeit.
- **Ab Karrierestufe 14 und im Endlosspiel** (auch im Sandkasten, dort zum Ausprobieren); nicht in Szenarien.

### Konkurrent (seit 5.0)

- **Ein Rivale ohne Strafen:** eine andere Rechenzentrums-Firma (Name zufällig) wächst stündlich mit. Sie nimmt dem Spieler nichts weg – Spass soll das Rennen machen, nicht Angst.
- **Gummiband:** liegt der Spieler vorne, wächst der Rivale etwas schneller; liegt er klar vorne, bremst er und baut nicht aus. Sein Ertrag pro Server steigt mit der Zeit wie beim Spieler (am Anfang langsam). Mit dem Karriere-Bot wechselte die Führung im Test mehrmals.
- **Marktführer = wer pro Stunde mehr einnimmt.** Wer führt, bekommt 5 % mehr auf neue Angebote; das erste Überholen bringt Ruf. Die Führung wechselt erst bei 5 % Abstand, damit sie nicht flackert.
- **Nachrichten alle 7–12 Spielstunden:** Ausbau, Werbekampagne, ein Ausfall (zwei seiner Kunden wollen wechseln und zahlen 20 % mehr – gekennzeichnet mit «Wechsel») oder ein Preiskampf (ein Tag lang 5 % weniger für neue Angebote – wirkungslos, wenn der eigene Ruf besser ist).
- **Abschaltbar** im Tablet unter «Firma»; ab Karrierestufe 4 und im normalen Endlosspiel, nicht im Tutorial, Sandkasten oder in Szenarien.

### Übernahme des Rivalen (seit 5.2)

- **Ein Ziel für das Rennen:** wer 50 % mehr pro Stunde einnimmt als der Rivale, kann ihn kaufen. Der Preis entspricht 60 Stunden seiner Einnahmen (mindestens CHF 50'000); danach bringen seine Kunden 40 % davon jede Stunde – die Übernahme hat sich also nach rund sechs Spieltagen bezahlt, dazu gibt es Ruf.
- **Danach kommt ein neuer Rivale,** bei rund 70 % der eigenen Grösse und mit jedem Mal etwas schneller (Wachstum +25 %, Ertrag pro Server +10 % pro Generation). So bleibt das Rennen offen, statt nach der ersten Übernahme zu enden.
- **Im Tablet unter «Firma»** zeigt ein Balken, wie weit man von der Übernahme entfernt ist; gekaufte Firmen stehen als Tochterfirmen mit ihren Einnahmen darunter.

### Leben im Rechenzentrum (seit 5.1)

- **Nur Atmosphäre, keine Regeln:** eine Katze streift durch den Hauptsitz und schläft zwischendurch, ein Hausmeister wischt (sobald die Firma mehr als einen Raum hat), und ab Ruf 30 führt alle paar Minuten eine Führerin eine Besuchergruppe durch die Räume – sofort auch nach der Entscheidung «Führung geben».
- **Alle Figuren existieren nur im eigenen Browser:** nichts wird gespeichert oder an den Koop-Server geschickt, damit das Spiel gleich bleibt und kein Netzverkehr entsteht. Sie gehen die Wege der Roboter, also nicht durch Wände.
- **Fenster in den Aussenwänden** zeigen den Himmel der Spielzeit: Morgenrot, blauer Tag, Abendrot, Nacht mit Sternen; nachts wird die Halle leicht dunkler und bläulicher, die Server-Lämpchen bleiben hell.
- **Abschaltbar** in den Einstellungen («Leben im RZ»), z. B. für sehr langsame Geräte; gemessen kostet es rund 0,2 ms pro Bild.
- **Nur in eigenen Räumen** (seit 8.1.2): Dieselben Figuren laufen im Titelbild durch die Beispielhalle und bei einem Besuch durch fremde Rechenzentren. Steht eine danach ausserhalb der eigenen Räume oder ist dorthin unterwegs, kommt sie sofort in einen eigenen Raum; der Hausmeister geht, solange es nur einen Raum gibt. Eine Prüfung pro Bild ist billiger und sicherer, als jeden Wechsel zwischen Titelbild, Besuch und Spiel einzeln abzufangen.

### Team mit Charakter (13.3)

- **Warum:** Mara, Luca, Nina und Dr. Jonas waren vier Schalter im Tablet. Seit der Geschichte in der Karriere haben alle
  anderen Figuren ein Gesicht, nur das eigene Team nicht.
- **Niemand verliert etwas:** Am ersten Tag hilft jede Person genau so viel wie bisher. Erfahrung und gute Laune legen
  etwas drauf (auf der höchsten Stufe rund die Hälfte mehr), schlechte Laune nimmt ein wenig weg.
- **Fünf Stufen** nach 0, 1, 3, 6 und 10 Arbeitstagen. Der Lohn steigt je Stufe um 10 %. Wer entlassen wird, behält die
  Erfahrung; die anderen sind danach etwas bedrückt.
- **Eigene Launen:** Mara liebt Tage ohne Störung, Luca einen guten Ruf, Nina eine volle Kasse (und hasst Express), Jonas
  braucht etwas zu forschen. Das Fenster sagt immer, warum die Laune gerade so ist. Ein Gespräch und ein Bonus pro Tag
  helfen, ebenso Karten wie Ausflug oder Pizza. Vernachlässigen ist erlaubt: Es kostet wenig.
- **Spezialisierung ab Stufe 3**, zwei je Person, eine davon jeweils Bequemlichkeit statt Prozente (Mara repariert
  Klimaanlagen selbst, Nina bekommt Express ohne Aufpreis). Umschulen kostet drei Tageslöhne.
- **16 kurze Szenen** im selben Fenster wie die Geschichte, in allen Spielarten mit Büro. Zwischen zwei Szenen liegen
  mindestens zweieinhalb Minuten, damit vier Neue nicht gleichzeitig reden. Der Schalter «Geschichten und Szenen» stellt
  beides ab; die Spezialisierung wählt man dann im Tablet.
- **Ist alles erforscht,** hätte Dr. Jonas nichts mehr zu tun. Dann unterrichtet er, und die anderen lernen 50 % schneller.
- **Sichtbar:** Alle haben ein eigenes Aussehen, stehen ab und zu auf (Kaffee, Rundgang) und zeigen sehr gute oder
  schlechte Laune über dem Kopf. Wer am Schreibtisch E drückt, redet mit der Person statt ins Tablet zu springen.
- **Balance:** Ein Bot spielte dreimal elf Tage mit lernendem und dreimal mit eingefrorenem Team. Die Einnahmen
  schwankten von Partie zu Partie weit stärker, als das Team ausmacht.
- **Alte Spielstände:** Wer schon angestellt ist, hat sich vorgestellt und beginnt mit etwas Erfahrung, alle
  verschieden viel, damit die Szenen nicht auf einmal kommen.

### Einrichten (13.5)

- **Warum:** Bisher gab es vier Deko-Schalter pro Raum. Ein eigenes Rechenzentrum soll aber auch nach einem selbst
  aussehen, erst recht, wenn man es auf Toki teilt.
- **38 Dinge in sieben Gruppen**, alle im Code gezeichnet (`client/src/pix/furn.ts`), manche mit sechs Farben oder acht
  Motiven. Einige leben: Fische schwimmen, der Zug fährt, die Anzeigetafel zeigt die echten Zahlen, die Uhr die Spielzeit.
- **Frei aufstellen:** Raster von einem Achtelmeter. Das Stück schwebt grün oder rot vor der Figur, darunter steht der
  Grund, wenn es nicht passt. Die Maus oder ein Fingertipp zeigt die Stelle, sonst gilt die Blickrichtung.
- **Nichts kann den Betrieb stören:** Rackplätze mit ihrem Gang, Türen (auch zu Räumen, die man noch nicht hat), Rampe,
  Werkbank und Schreibtische bleiben frei. Zusätzlich prüft das Spiel, ob danach noch alles erreichbar ist, sonst
  heisst es «Das würde den Weg versperren».
- **Gemütlichkeit:** Jede Sorte zählt einmal voll und einmal halb. So lohnt sich Vielfalt statt zwanzig Kakteen. Fünf
  Herzen pro Raum; im Büro hebt jedes Herz die Ziellaune des Teams um 2. Jedes neue Herz bringt einmalig +1 Ruf (höchstens
  20), Verkaufen und Neukaufen bringt nichts.
- **Verkaufen bringt 70 %.** Umstellen ist gratis, man soll ausprobieren dürfen.
- **Teppiche** zeigen ihren Knopf nur, wenn man auf sie zeigt. Man läuft ständig darüber.
- **Teilen:** Möbel sind im geteilten Rechenzentrum zu sehen und kommen beim Nachbauen mit, soweit sie Platz haben. Ältere
  Versionen des Spiels übergehen sie.
- **Nicht dabei** in Rätseln, Kundeneinsätzen und der Sturmwache: Dort zählt jede Sekunde und jeder Franken.

### Spielautomat (13.6)

- **Drei echte kleine Spiele** statt einer ausgewürfelten Punktzahl (`client/src/arcade/games.ts`). Jedes hat einen Dreh,
  der zum Thema passt: Beim «Kabelsalat» räumt ein Switch die Hälfte des Kabels auf, wenn man ihn rechtzeitig erreicht.
  Bei der «Firewall» fallen Patches aus Viren. Beim «Rackturm» machen drei perfekte Treffer den Turm wieder breiter.
- **Drei verschiedene Steuerungen, alle für den Finger gemacht:** wischen (oder Pfeiltasten auf dem Schirm), ziehen, tippen.
- **Im Browser gerechnet:** Nur die Punktzahl geht ins Spiel zurück. Sie steht in keiner Bestenliste auf Toki, deshalb genügt
  eine Obergrenze gegen Unsinn. Die Rekordliste (drei Namen pro Spiel) gehört zum Automaten und gilt im Koop für alle.
- **Allein steht das Rechenzentrum still,** solange man spielt. Im Koop läuft es weiter, und ernste Meldungen erscheinen
  oben am Automaten.
- **Ein Franken pro Runde**, weil es auf dem Automaten so steht. Spürbar ist das nicht.
- **«Gemeistert»** ist ein Spiel ab 700, 1500 oder 400 Punkten. Einfache Automaten-Spieler erreichen das in einem Teil der
  Runden, Menschen haben es noch nicht geprüft.

### Die Serverpost (13.9)

- **Eine Zeitung aus dem eigenen Spiel:** `shared/src/paper.ts` vergleicht einige Zahlen mit denen der letzten Ausgabe und
  sucht die grössten Neuigkeiten heraus, vom neuen Raum bis zur Mondbasis. Es wird nichts erfunden, was als Nachricht zählt.
- **Alle zwei Spieltage um 7 Uhr,** ab dem dritten Tag und dem ersten Auftrag. Einmal pro Saison wäre alle 2,4 Stunden, das
  bekämen viele nie zu sehen. Mehr als eine kurze Meldung und eine Zahl am Knopf gibt es nicht.
- **Ruhige Tage** füllen Katze, Drucker, Kaffeemaschine und andere stille Heldinnen und Helden, nie zweimal hintereinander.
- **Die Titelseite wählt man selbst** aus den drei wichtigsten Geschichten. Je nach Art gibt es +1 Ruf, bessere Laune im Büro
  oder bald ein Angebot. Wer nicht wählt, verpasst nichts Wichtiges.
- **Daneben:** Wetter mit echter Aussentemperatur, zwei von 20 Kleinanzeigen, eine von 14 echten Zahlen aus der Technik,
  Horoskop für Server und Leserbriefe. Die Reihenfolge ist so gemischt, dass sich lange nichts wiederholt.
- **Das Titelfoto** kommt aus dem Fotomodus: schwarz-weiss, dort aufgenommen, wo die Geschichte spielt.
- **Nicht** in Tutorial, Rätseln, Szenarien, Kundeneinsätzen und Sturmwache. Speicherversion 45.

### Live-Auktion (13.11)

- **Bieten in Echtzeit:** Alle zwei bis drei Tage ist im Shop acht Stunden lang eine Auktion offen. Sie beginnt erst, wenn jemand
  eintritt. Wer nicht will, verpasst nur eine Gelegenheit, es gibt eine einzige Meldung.
- **Fünf Lose,** so gross wie die Firma (rund sieben Stunden Einnahmen je Los): zweimal geprüfte Teile, einmal ungeprüfte (drei
  von zehn defekt), eine Kiste ohne Etikett (vom Fünftel bis zum Dreifachen der Schätzung) und ein Möbelstück.
- **Drei von sechs Mitbietenden** mit geheimer Grenze und offener Gewohnheit: Rita Rost erschrickt bei Sprüngen, Familie Lüthi
  freut sich darüber, Kolb wird mit jedem fremden Gebot sturer. Wer etwas gewonnen hat, hat danach 30 Prozent weniger Geld.
  So lohnt es sich, andere früh gewinnen zu lassen.
- **Nina** (Einkauf) gibt zwei Hinweise pro Auktion, ab Stufe 3 drei: wie viel Luft die stärkste Konkurrenz noch hat und wie eine
  Kiste klingt. Damit hat die Stelle einen zweiten Nutzen.
- **Der Simulator entscheidet,** auch im Koop. Ein Gebot nennt den gesehenen Preis, darum zahlt niemand mehr als gedacht, wenn
  jemand schneller war.
- **Ausbalanciert** mit 350 simulierten Auktionen: Mit einer Grenze von 80 Prozent gewinnt man im Schnitt gut zwei Lose und
  spart etwa sechs Stunden Einnahmen. Wer jeden Preis zahlt, verliert Geld.
- **Ersteigerte Möbel** stellt man später gratis auf. Im Solo schaltet der Zeitraffer beim Eintreten aus.

### Eigene Servermarke (13.20)

- **Vom Betreiben zum Bauen:** Wer 15 Server gebaut und die neue Plattform erforscht hat (Karriere ab Stufe 12), gründet für 30'000 Franken
  eine Marke. Bis zu drei Modelle stehen gleichzeitig im Verkauf (`shared/src/brand.ts`).
- **Am Zeichenbrett sieht man sofort, was eine Änderung bringt:** Kosten, fünf Schulnoten (6 ist das Beste) und die geschätzten Käufe pro
  Tag. Es stehen nur Teile zur Wahl, die erforscht sind.
- **Vier Arten von Kundschaft wollen Verschiedenes:** Start-ups günstig, kleine Firmen zuverlässig, Grosskunden schnell und sparsam, und
  zu Hause zählt auch, was gerade in Mode ist. Der beste Preis liegt dazwischen, weder zuunterst noch zuoberst (ein Test prüft das).
- **Modelle altern:** Die Konkurrenz holt jeden Tag auf, nach gut einer Woche lohnt sich eine Neuauflage (Kolibri II, III …).
- **Grossaufträge** haben zwei oder drei Wünsche und zahlen 22 % mehr. Sie melden sich mit einem einzigen Hinweis und warten drei Tage.
- **Geld in Massen:** Drei gute, gepflegte Modelle bringen in der Simulation 25'000 bis 50'000 Franken am Tag, etwa ein Viertel dessen,
  was ein spätes Rechenzentrum verdient. Vernachlässigt sinkt es deutlich darunter.
- **Keine neuen Reiter und keine Pflicht:** Alles liegt hinter einer Karte auf der Firmenseite. Dafür steht das neuste Modell auf Wunsch als
  Ausstellungsstück im Raum, und die Serverpost testet jedes neue Gerät.

### Szenen zu zweit (13.24)

- **Das Team redet miteinander:** Acht neue Szenen, sechs davon zu zweit (jede mögliche Paarung einmal) und zwei zu viert. In fünf muss man
  sich entscheiden, wem man recht gibt. Das hebt oder senkt die Laune der beiden und bringt manchmal Ruf oder bessere Aufträge.
- **Sie drängen sich nicht auf:** Eine Szene kommt erst, wenn alle Beteiligten angestellt sind und Stufe 2 bis 4 erreicht haben, dann
  frühestens alle 1,7 Spieltage. Sie halten sich an dieselben Pausen wie die übrige Geschichte.
- **Nachlesen** kann man sie auf der Seite von jeder der beteiligten Personen unter «Zusammen».
- **Plaudern an der Kaffeemaschine:** Wer aufsteht, nimmt oft jemanden mit. Stehen zwei zusammen, wechseln sich kleine Sprechblasen ab. Das
  ist nur fürs Auge und kostet keine Arbeitszeit.

### Chronik (13.31)

- **Ein Buch, das sich selbst schreibt:** Der erste Server, der erste Vertrag, neue Standorte, der erste überstandene Stromausfall,
  Medaillen, Megaprojekte und so weiter werden mit Tag und Uhrzeit festgehalten, jedes genau einmal. Dazu gibt es keine Meldung, das Buch
  liegt einfach da.
- **Eine Seite pro Jahreszeit** mit Einnahmen, Gewinn, Kunden, Servern, Ruf und bestem Tag, dazu ein Bild der Stadt, wie sie damals war. Das
  Bild wird aus den Zahlen neu gemalt und braucht keinen Platz im Spielstand.
- **Randnotizen vom Team** stehen nur beim ersten Eintrag einer Art, ein Witz wird einmal erzählt.
- **Ältere Spielstände** bekommen eine Seite «Was davor war» ohne Datum, denn erfundene Daten wären gelogen.
- **Zum Mitnehmen** lässt sich alles als Text kopieren.
- **Klein gehalten:** höchstens 260 Einträge und 80 Jahreszeiten (`shared/src/chron.ts`). Auf den Spielverlauf hat die Chronik keinen
  Einfluss.

### Schnuppertag (13.40)

- **Jemand läuft mit:** Alle vier bis sechs Spieltage steht eine Schülerin oder ein Schüler beim Eingang. Wer Ja sagt, wird einen halben
  Spieltag lang begleitet. Die Fragen passen zu dem, was man gerade tut (Rack, Kabel, RAID, Bestellung, Kaffee, Katze), in ruhigen
  Momenten kommen allgemeine.
- **Drei Arten zu antworten:** eine gute Erklärung, eine kurze Antwort, ein Witz. Nur die gute bringt viel Wissen, aber auch der Witz hat
  seine eigene Reaktion und seinen eigenen Abschiedsbrief. Die guten Erklärungen stimmen fachlich.
- **Nichts drängt:** Es gibt keinen Verlust, wenn man Nein sagt oder nicht antwortet, und kein Fenster öffnet sich von selbst. Man sieht
  eine Sprechblase über der Figur. Besuche lassen sich ganz abschalten.
- **Etwas bleibt:** Eine Zeichnung fürs Büro, ein Album auf der Seite «Angestellte» mit dem, was später aus den Leuten wurde, und nach drei
  gelungenen Tagen eine Lehre. Der Vorteil ist mit 5 % absichtlich klein.
- **Namen und Texte sind neutral:** Es sind Namen, die nichts über das Geschlecht sagen, darum brauchen die Texte keine Fürwörter.

### Nachtrunde (13.43)

- **Licht aus:** Nachts kann man in der Zentrale das Licht löschen und mit der Taschenlampe herumgehen. Der Kegel folgt der Maus, auf dem
  Handy der Blickrichtung, und endet an Wänden. Laufende Racks, Aquarium und Lampen glimmen im Dunkeln.
- **Fünf Begegnungen pro Nacht:** aus einer Sammlung von 28, neue zuerst. Manche gibt es erst mit bestimmten Leuten, Räumen oder Möbeln.
  Was man gesehen hat, steht im Nachtbuch auf dem Gerät.
- **Ein kleiner echter Nutzen:** Einmal pro Nacht gibt es CHF 120 Zulage, etwas Ruf, und die nächste Störung kommt drei Stunden später, weil
  Lockeres vor der Panne auffällt. Eine Nacht zählt von Mittag bis Mittag, damit Mitternacht sie nicht teilt.
- **Ruhe:** Während der Runde sind Anzeigen, Meldungen und Karten ausgeblendet, nichts Neues drängt sich vor. Bei Tagesanbruch oder mit
  Escape geht das Licht wieder an.
- **Das Spiel läuft weiter:** Auch zu zweit kann eine Person die Runde machen, die andere sieht normales Licht.

## 10. Belohnungen

### Offline-Einnahmen (seit 2.3)

- **Offline verdient das Rechenzentrum 10 % der Einnahmen pro Stunde** (die Zahl «/h» oben links), höchstens für 8 Stunden und erst ab 10 Minuten Pause: wenig, aber spürbar, und ohne dass Wegbleiben besser ist als Spielen.
- **Abgerechnet wird beim Laden eines Spielstands und beim Zurückkehren in ein lange verstecktes Browserfenster;** der Stand wird sofort gespeichert, damit dieselbe Pause nicht zweimal zählt. Im Koop und im Tutorial gibt es keine Offline-Einnahmen – den Koop-Raum betreibt der Server.
- **Die Strafe ist eine Rechnung des Wartungsdienstes:** für die laufenden Server wird ausgewürfelt, welche Disks, Netzteile, Lüfter und Grafikkarten in der Zeit verschlissen sind; jedes Teil kostet Preis plus Zuschlag und Arbeit, dazu Anfahrten. Im Spiel ist danach nichts kaputt, weil der Dienst alles ersetzt hat.
- **Die Rechnung frisst mindestens 20 % und höchstens 50 % der Offline-Einnahmen** (Bereitschaftspauschale bzw. Kulanzrabatt), damit Offline-Zeit nie ein Verlust ist, aber immer etwas kostet. Die Offline-Einnahmen zählen nicht in die Tagesabrechnung und damit nicht in die Bestenliste.

### Herausforderungen (seit 2.7)

- **Herausforderungen sind eine zweite, freiwillige Zielliste:** 14 grosse Ziele (mit dem Campus 15, heute 150; z. B. ein Rack mit 32 laufenden Grafikkarten, KI v5, 10'000 KI-Nutzer, eine grüne Woche, 10 Mio. in der Kasse), jedes mit einer einmaligen Prämie und +2 Ruf. Sie zählen in Endlos immer und in der Karriere ab Stufe 12 – vorher hätten sie neben den Stufenzielen nur abgelenkt. Neue Achievements gibt es dafür keine, weil Toki höchstens 30 erlaubt und alle vergeben sind.
- **Bereits erreichte Ziele zählen sofort:** wer einen weit fortgeschrittenen Stand lädt, bekommt die schon erfüllten Herausforderungen beim nächsten Prüfen gutgeschrieben. Zähler, die es vorher nicht gab (Ausschreibungen, Ereignisse, Kunden-Trainings, Roboter-Tausche, grüne Tage), beginnen bei null.
- **10'000 statt 20'000 KI-Nutzer:** mit der grössten Version und vollem Ruf gibt es höchstens 15'000 Interessenten; 20'000 wären unerreichbar gewesen.

### Abzeichen (seit 5.7)

- **Toki erlaubt höchstens 30 Erfolge, und das Spiel hat alle 30 schon vergeben** (Uploads löschen alte Erfolge nie). Neue Erfolge gibt es darum als **Abzeichen im Spiel**: 15 Stück (heute 146) für die neuen Systeme – Zeitraffer, Entscheidung, Gold-Medaille, RZ des Jahres, Megaprojekte, Überholen und Übernahme des Rivalen, Bewertungen, ARM, Petabyte-Speicher, Bank, Wetter-Simulation, Weihnachtsgeschäft und alle Szenarien.
- **Sie gelten über alle Spielstände auf dem Gerät** (localStorage, den Toki zwischen Geräten mitnimmt), melden sich mit eigener Meldung und stehen im Hauptmenü und im Pausenmenü mit Fortschritt («7 von 15»). Nicht gesammelte sind grau mit dem Hinweis, was zu tun ist.
- **Nicht im Sandkasten und nicht im Tutorial,** wie die Toki-Erfolge. Will der Entwickler einige davon zu Toki-Erfolgen machen, muss er zuerst alte Erfolge in den Spiel-Einstellungen auf Toki entfernen.

### Fundstücke (13.10)

- **24 Dinge aus der Computergeschichte** in vier Reihen (Rechnen, Speichern, Verbinden, Bedienen), alle im Code gezeichnet
  (`client/src/pix/finds.ts`). Jede Geschichte ist wahr und kurz, dazu kommt eine Erinnerung von Ruth. So lernt man etwas,
  ohne dass es nach Schule riecht.
- **Immer nur eines auf einmal,** in einem eigenen Raum der Zentrale, wo es niemandem im Weg liegt und nicht direkt vor der
  Nase. Es glitzert, mehr nicht: keine Meldung, keine Frist. Im Tablet steht, in welchem Raum gerade etwas liegt.
- **Tempo:** das erste nach sechs Spielstunden, danach alle 13 bis 22 Stunden (13 bis 22 Minuten). Alle 24 brauchen rund 17
  Spieltage. Angefangene Reihen werden bevorzugt, damit man sie voll bekommt.
- **Belohnung klein halten:** ein halber Punkt Ruf pro Fund, eine volle Reihe bringt 2500 Franken und 2 Ruf. Es geht ums Finden.
- **Vitrine** im Möbelkatalog: zeigt je nach «Farbe» eine der vier Reihen, Fehlendes nur als Schatten.
- **Keine Marken und Firmennamen,** auch wo sie bekannt wären.

### Die Katze (13.16)

- **Aus der Figur im Hintergrund wird jemand:** Man geht hin und streichelt sie, gibt ihr einen Namen und eines von sechs Fellen.
  Ohne Namen heisst sie wie in Maras Geschichte «Gerät 0».
- **Vertrauen in fünf Herzen:** dreimal am Tag Streicheln zählt, dazu ein voller Napf und ein eigener Platz. Bis fünf Herzen dauert es
  acht bis elf Spieltage. Es sinkt nie: Wer die Katze vergisst, wird nicht bestraft.
- **Was sie dafür tut:** Ab zwei Herzen bringt sie alle anderthalb bis zweieinhalb Tage etwas mit (meistens Unsinn, selten ein kleines
  Ersatzteil) und schläft auf warmen Racks. Ab drei läuft sie nach und setzt sich vor Racks, in denen ein Teil defekt ist oder bald
  wird. Ab vier hebt sie die Laune im Büro um 4.
- **Wo sie ist, bestimmt jeder Bildschirm selbst,** wie bisher. Im Spielstand (und im Koop für alle gleich) stehen nur Name, Fell,
  Vertrauen und Geschenke (`shared/src/cat.ts`). Gestreichelt sieht man sie überall schnurren.
- **Vier neue Dinge für sie** (Korb, Karton, Napf, Wollknäuel) in einer eigenen Gruppe im Möbelkatalog, der Kratzbaum zieht dorthin um.
  Der Karton kostet zehn Franken und ist ihr Lieblingsplatz.

### Feste an echten Feiertagen (13.26)

- **Neun Tage im Jahr:** Silvester mit Neujahr, Pi-Tag, 1. April, Ostern (Karfreitag bis Ostermontag), Tag der Systemadministration
  (letzter Freitag im Juli), 1. August, Halloween, Samichlaus und Weihnachten. Es zählt das Datum auf dem Gerät. Ostern wird berechnet
  (`shared/src/feasts.ts`).
- **Ein Paket von jemandem aus der Geschichte,** darin ein neues Möbelstück und eine wahre Begebenheit aus der Computergeschichte. Es kommt
  pro Firma und Jahr einmal, in einem ruhigen Moment und nicht in den ersten Spielstunden.
- **Man kann nichts verpassen:** Alle neun Stücke stehen das ganze Jahr im Katalog unter «Feste». Am Festtag sind sie bloss geschenkt. Wer
  das Paket wegklickt, bekommt den Inhalt trotzdem. Wer die Geschichte abgeschaltet hat, sieht nur eine kurze Meldung.
- **Fürs Auge:** Das Team trägt passende Mützen, in den Fenstern sieht man Feuerwerk, Fledermäuse, Sterne oder Ostereier. Das hängt am
  Schalter für das Leben im Rechenzentrum.
- **Das Datum entscheidet das Gerät, die Regeln der Server:** Er nimmt jedes Fest pro Jahr nur einmal an.

### Pokale aus den schnellen Runden (13.34)

- **Eine Brücke zwischen den schnellen Runden und dem eigenen Rechenzentrum:** Bisher blieb von einer gewonnenen Runde nur ein Abzeichen.
  Jetzt gibt es zu zwölf schweren Abzeichen je ein Stück zum Aufstellen, jedes mit eigener Zeichnung, viele bewegen sich.
- **Einmal gewonnen, überall da:** Das Abzeichen gehört dem Gerät, der Pokal lässt sich in jedes eigene Rechenzentrum einmal holen, auch in
  Koop-Räume. Kaufen und verkaufen kann man ihn nicht. Verkaufte Pokale kommen zurück in den Katalog.
- **Was noch fehlt,** steht im Katalog unter «Pokale» als Schatten, mit dem Hinweis, wofür es ihn gibt.
- **Gemütlichkeit:** drei Punkte pro Pokal, so viel wie ein Sessel. Wer alle hat, bekommt damit ein Büro mit fünf Herzen fast geschenkt, hat
  dafür aber lange gespielt.

### Lebendige Anzeigen (13.35)

- **Möbel, die etwas wissen:** Acht Stücke lesen den echten Zustand der Firma. Die Leitstand-Wand zeigt jeden Server als Licht, die
  Einnahmen der letzten Stunden und die Zahl der laufenden Dienste. Die Weltkarte leuchtet, wo ihr einen Standort habt.
- **Mit Augenzwinkern:** In der Ameisenfarm krabbelt für jeden Kunden, dessen Dienst läuft, eine Ameise, nachts schlafen sie. Der Geldbaum trägt
  Münzen nach dem Kassenstand und verdorrt bei Schulden. «Tage ohne Panne» beginnt nach jeder Vertragsverletzung wieder bei null.
- **Laufschrift zum Selberschreiben:** bis zu 48 Zeichen, für alle im Raum sichtbar, leer zeigt sie den Firmennamen. Der Server säubert den
  Text, er kommt über das einzige Feld, in dem freier Text überhaupt erlaubt ist.
- **Kein neues Fenster nötig:** Man sieht im Vorbeigehen, wie es steht, ohne das Tablet zu öffnen.

### Hausmuseum (13.41)

- **Das Gesammelte bekommt einen Ort:** Fundstücke, Pokale, Zeichnungen, Gestein von Aussenposten und Stücke der Firmengeschichte stehen in
  einem Saal mit zehn Plätzen. Er öffnet ab fünf Ausstellungsstücken und kostet einmal CHF 1500.
- **Einrichten ist ein kleines Rätsel:** Punkte gibt es für drei und mehr vom selben Thema nebeneinander, für vier Fundstücke von alt nach
  neu, für viele Themen und für ein Glanzstück in einem der zwei beleuchteten Plätze. Das eine geht auf Kosten des anderen. Eine
  Rechnung neben dem Saal zeigt, woher die Punkte kommen.
- **Wer nicht tüfteln will, lässt Luca machen:** ordentlich nach Themen, aber mit den Jahren durcheinander. Das gibt drei Sterne, für fünf
  muss man selbst ran.
- **Kleine Beträge:** höchstens ein paar hundert Franken am Tag. Der Eintritt zählt nicht als Betriebseinnahme und damit nicht für die
  Bestenliste. Es gibt keine tägliche Meldung, nur das Gästebuch.
- **Jahre als Näherung:** Für die Reihenfolge braucht jedes Fundstück ein Jahr. Wo die Karte «1950er-Jahre» sagt, steht eine Zahl aus der
  Mitte, der Abakus liegt vor allem anderen.

## 11. Teilen auf Toki

### Rechenzentren teilen (seit 5.8)

- **Über Toki-Creations, ohne eigenen Server:** im Pausenmenü «Rechenzentrum teilen» veröffentlicht ein Schaufenster mit Namen und einem Bild des Hauptsitzes; die Galerie im Hauptmenü zeigt «Neu», «Freunde» und «Meine». Toki kann das Spiel auch direkt mit einem geteilten Rechenzentrum öffnen. Der Knopf zum Veröffentlichen erscheint nur, wenn Toki meldet, dass Teilen gerade geht (angemeldet, eingeschaltet); ausserhalb von Toki sagt die Galerie, dass es sie nur dort gibt.
- **Geteilt wird ein Schaufenster, kein Spielstand:** Räume, Racks, Server (Gehäuse, Platz, Grafikkarten, Disks, an/aus), Switches, Leitungen zwischen den Racks, Firmenname, Farbe, Logo, Deko, Pokale, Megaprojekte und ein paar Kennzahlen. So bleibt es klein (das grosse Vorführ-Rechenzentrum mit 231 Servern braucht rund 13 000 der erlaubten 100 000 Zeichen) und gibt nichts preis, was nicht zu sehen ist.
- **Besuchen heisst herumlaufen:** man geht wie im eigenen Spiel durch die Hallen der anderen (mit Katze und Besuchern), springt zwischen ihren Standorten und kann nichts ändern. Esc oder «Verlassen» führt zurück. Ein laufendes Spiel wird vorher gespeichert und verlassen.
- **Fremde Daten werden streng geprüft:** jeder Wert wird begrenzt, nur bekannte Räume, Teile und Rack-Plätze werden übernommen, überlappende Geräte weggelassen, Schlüssel nur als eigene Eigenschaften gelesen (kein «__proto__» oder «toString»), Namen nur als Text angezeigt und Bilder nur von Toki-Adressen geladen. Kaputte Daten zeigen eine kurze Meldung statt eines Fehlers.
- **Melden und Zurückziehen** laufen über Toki (`toki.report`, `toki.unshare`). «Nachbauen» (Remix) kam mit 8.1, siehe unten.

### Nachbauen (8.1)

- **Was «Nachbauen» ist:** Beim Besuch eines geteilten Rechenzentrums startet «Nachbauen» einen neuen **Sandkasten** in einem freien Speicherplatz, mit demselben Aufbau: Räume, Racks samt Steckdosenleisten und Flüssigkühlung, Server mit ihren Teilen, Switches, Leitungen, USV, Kühlung, Farben und Deko. Teilt man ihn wieder, bekommt Toki die Kennung des Originals (`remixOf`), und die Galerie zeigt «Nachbau». Entschieden für den Sandkasten statt eines normalen Spiels, weil ein fertig übernommenes Rechenzentrum in einem Spiel mit Wertung den ganzen Aufbau überspringen würde.
- **Was beim Original bleibt:** Kunden, Geld, Ruf, Auszeichnungen, Roboter, Megaprojekte und Quantencomputer. Der Nachbau soll ein Baukasten sein, keine Kopie eines Spielstands.
- **Das geteilte Format** bekommt pro Server die Bestückung (Board, Prozessoren, Speicher, Netzteil, Netzwerkkarte, Grafikkarten, RAID, System, Dienst) sowie Kühlstufen und Leitungsstufen. Ältere Spielversionen lesen davon nur, was sie kennen, und Besuche funktionieren weiter. Wird ein Rechenzentrum zu gross für Toki (100 000 Zeichen), fallen zuerst die Bestückungen weg, dann die Leitungen zwischen den Racks.
- **Ältere geteilte Rechenzentren** (vor 8.1) enthalten nur Gehäuse, Platten und die Zahl der Grafikkarten. Ihre Server bekommen beim Nachbau eine **Standard-Bestückung** (günstigstes passendes Board, Prozessor, zwei Speichermodule, ein Netzteil, das alles trägt), mit RAID und Linux eingerichtet; den Dienst wählt man selbst.
- **Der Nachbau soll laufen, nicht piepsen:** Alles, was nicht passt, wird beim Bauen passend gemacht: zu kleine Steckdosenleisten und Switches werden grösser, Internet- und Glasfaserleitung bekommen genug Anschlüsse, ein Rack ohne Switch bekommt einen, ein Switch ohne Verbindung wird an den Router oder einen verbundenen Switch gehängt, und zu warme Räume bekommen Flüssigkühlung und mehr Kühlung (mit Reserve für heisse Tage). Geprüft mit drei vom Test-Bot gebauten Rechenzentren (bis 231 Server, vier Standorte) und einer Halle voller GPU-Server ohne Switches: danach jeweils alle Server online, keine ausgelöste Sicherung, kein warmer Raum.
- **Alles aus fremden Daten wird geprüft:** Eine Bestückung wird nur übernommen, wenn jedes Teil existiert, alles ins Gehäuse passt und der Server startet; sonst bekommt er die Standard-Bestückung. Die Kennung des Originals wird nur als einfache Zeichenfolge gespeichert.
- **Kein freier Speicherplatz:** Dann sagt eine Meldung, dass man zuerst einen Spielstand löschen muss; der Besuch läuft weiter.
- **Neues Abzeichen** «Weitergebaut» für das Teilen eines Nachbaus (66 Abzeichen).
- **Nebenbei:** Der Sandkasten startet mit dem Titel, der zu seinem Ruf passt, statt gleich mit der Meldung «Neuer Titel».
- **Spielstand und Protokoll** bleiben bei Version 32 und 52: das neue Feld ist optional, und die Simulation rechnet gleich.
- **Wort «Sandkasten»** wie im Menü (bis 8.1 sagten die Texte zum Nachbauen «Spielwiese»): ein Name für eine Sache.

### Fotomodus (13.8)

- **Sucher statt Bildschirmfoto:** Der Fotomodus malt einen eigenen Ausschnitt der Welt in Spielpixeln, ohne Anzeigen, Namen,
  freie Plätze und Markierungen. Das fertige Foto wird nur um eine ganze Zahl vergrössert und bleibt darum scharf.
- **Drei Formate** (quer, quadratisch, hoch), sieben Abstände, sechs Stimmungen Licht, vier Filter («Hosentasche 1989» hat vier
  Grüntöne) und vier Rahmen (Sofortbild, Postkarte mit Briefmarke, Filmstreifen, Holzfernseher).
- **Posieren:** Fünf Posen, Blickrichtung, Sprechblase. Die Figur zieht man dorthin, wo sie stehen soll, auch in ein Rack: Es
  ist nur ein Foto. Beim Gruppenfoto stellen sich alle aus dem Büro dazu, und die Katze setzt sich davor.
- **Allein steht das Spiel still,** im Koop läuft es weiter.
- **Album in der Browser-Datenbank** (`client/src/album.ts`), höchstens 30 Fotos. Bewusst nicht im `localStorage`: Dort liegen
  die Spielstände, und Toki gleicht ihn zwischen Geräten ab. Fotos bleiben auf dem Gerät.
- **Weitergeben:** Als PNG speichern, über das Teilen-Menü des Handys verschicken, oder beim Veröffentlichen auf Toki das eigene
  Foto statt des automatischen Bilds verwenden.

## 12. Mehr Inhalt

### Szenarien, Karten, Anstürme und mehr (5.9 bis 9.9)

Von 5.9 bis 9.9 kam in dreissig Runden vor allem mehr vom Bestehenden dazu. Hier nach Art geordnet; die Zahl in Klammern ist die Version.

- **Grundsatz:** Neue Inhalte nutzen bekannte Wirkungen und Systeme, keine neuen Spielregeln. So gibt es mehr Abwechslung, ohne dass man Neues lernen muss.
- **Szenarien (heute 52):**
  - (5.9) Speicher-Riese (150 TB für Speicher- und Backup-Kunden), Bankenplatz (12 Banken gleichzeitig in 3 Tagen, Sicherheits-Abo läuft), Wetterfront (8 Wetter-Simulationen gleichzeitig), Sparfuchs (4 Tage am Stück Grün-Label bei 8 Kunden), GPU-Vermietung (4 GPU-Kunden). Jedes hat einen **Schwerpunkt-Dienst**: 45 % der Angebote fragen danach, sonst müsste man auf Glück warten. Die Ziele sind mit dem Bot gemessen; GPU-Vermietung konnte er damals nicht spielen, dort war das Ziel bewusst mild (seit 7.7 geprüft).
  - (6.3) Streaming-Festival (10 Streams gleichzeitig), Mail-Anbieter (12 Mail-Kunden), Spiele-Wochenende (10 Spieleserver, mehr Ausfälle), Datenbank-Profi (8 Datenbanken), Umsatz-Jagd (100 000 Einnahmen in sechs Tagen). Beim Mail-Anbieter scheitert der Bot auf einem von drei Seeds, weil er nie mehrere Kunden auf einen Server legt – das bleibt die Aufgabe für Menschen. Der Bot bevorzugt in Szenarien mit eigenem Dienst seither diese Kunden.
  - (6.6) Sicherungs-Dienst (10 Backup-Kunden), Webhoster (10 Web-Kunden), Serverfarm (30 Server), Guter Name (40 Ruf), Kundenliebling (10 gute Bewertungen). Beim Webhoster schafft der Bot zwei von vier Seeds, aus demselben Grund wie beim Mail-Anbieter.
  - (6.9) Volle Auftragsbücher (20 Kunden), Grosskunden (5 Kunden ab Stufe 3), Forschungssprint (14 Forschungen in drei Tagen), Allrounder (6 verschiedene Dienste gleichzeitig), Hochleistung (1500 pro Stunde). **Verworfen:** «Ersatzteil-Profi» (defekte Teile tauschen), weil es fast nur davon abhing, wie viele Ausfälle zufällig kommen.
  - (7.3) Datenflut (80 TB), Sparbudget (300 pro Stunde aus 6000 Startgeld), Wintergeschäft (800 pro Stunde, Start im Winter), Stammkundschaft (3 Geschichten-Kapitel), Pflichtbewusst (3 Tage mit allen Tagesaufträgen; der Bot schafft es selten, weil er Aufträge wie «Teile verkaufen» nie erledigt, der Text weist darauf hin). **Verworfen:** «Marathon» (viele Kunden über zehn Tage): der Bot blieb weit unter jedem sinnvollen Ziel, und das Ziel hätte sich nicht nach Marathon angefühlt.
  - (8.3) Kaltstart (10 Kunden in zwei Tagen aus 30 000), Immer erreichbar (5 Kunden mit mindestens 99,9 % SLA), Rechenkraft (220 Prozessorkerne in laufenden Servern), Sparsame Kerne (8 Kunden auf ARM-Servern, Schwerpunkt Wetterdienste, weil ARM dort am meisten bringt). Der Bot schafft alle vier auf vier Seeds. **Verworfen:** «Ansturm-Saison» (Anstürme kommen alle 2–3 Tage und zählen nur beim passenden Dienst – reines Glück), «Doppelt gesichert» (Kunden mit Ausfalltoleranz) und «Spotmarkt-Händler»: diese beiden kann der Bot nicht spielen, ein Ziel ohne Messung wäre geraten.
  - (8.6) GPU-Farm (16 Grafikkarten in laufenden Servern, 300 000 Startgeld, 5 Tage), Datenautobahn (4000 Mbit/s Verkehr aller Kunden zusammen), Fehlerfrei (14 Kunden, die letzten zwei Tage ohne SLA-Verstoss), Medienhaus (je 4 Streams und Spieleserver gleichzeitig). Gemessen auf vier bis sechs Seeds: Datenautobahn zuerst mit 8000 (unerreichbar), Fehlerfrei mit 12 (nach zwei Tagen erledigt, also kein Ziel) und mit 24 bzw. 15 (zu schwer); GPU-Farm mit 4 Tagen schaffte der Bot auf vier von sechs Seeds, mit 5 auf allen. Medienhaus schafft er auf fünf von sechs.
  - (8.8) Plattenfarm (100 Festplatten in laufenden Servern, Schwerpunkt Speicher), Liefertreu (10 Verträge bis zum Ende erfüllt, 6 Tage), Arbeitsspeicher (1200 GB in laufenden Servern, Schwerpunkt Datenbanken, 6 Tage). Der Bot schafft alle drei auf vier bis sechs Seeds, je nach 4,3 bis 5,4 Tagen; Plattenfarm war mit 60 nach drei Tagen erledigt, Liefertreu mit 12 und Arbeitsspeicher mit 3000 in fünf Tagen unerreichbar. **Verworfen:** «Bürokunden» (je 3 Web-, Mail- und Datenbank-Kunden): Datenbank-Angebote kamen in fünf Tagen nur zwei- bis sechsmal, das Ziel hing am Zufall. «Archiv» (Speicher- und Backup-Kunden) aus demselben Grund. «Ausbau» (Server in drei Räumen): für Menschen zu leicht (zwei Räume kaufen, je einen Server hineinstellen), und der Bot kauft Räume erst, wenn alles voll ist.
  - (9.1) Mittelstand (12 Kunden ab Stufe 2), Rekordtag (17 000 Einnahmen an einem Spieltag), Langzeitkunden (9 Kunden mit Verträgen ab 5 Tagen). Rekordtag zuerst mit 20 000: Weil ein Szenario um 8 Uhr beginnt, zählt der letzte Tag nur zu einem Drittel, und der Bot kam an Tag 4 auf 17 800 bis 19 400. Jetzt schafft er Rekordtag auf sechs von sechs Seeds, Mittelstand und Langzeitkunden auf fünf von sechs (lange Verträge gibt es erst ab Kundenstufe 2, das hängt am Ruf).
  - (9.3) Fünf-Sterne-Haus (8 Bewertungen mit fünf Sternen; dafür zählt das Spiel jetzt auch die Fünf-Sterne-Bewertungen), Dicht gepackt (3 Racks mit je mindestens 10 laufenden Servern, was stärkere Stromleisten und Kühlung verlangt). Der Bot schafft das erste auf sechs von sechs Seeds, das zweite auf fünf von sechs, beide ohne Nachjustieren.
  - (9.5) Spitzenkunden (3 Kunden ab Stufe 4 gleichzeitig, 6 Tage), Flash-Speicher (32 SSDs und NVMe-Laufwerke in laufenden Servern, Schwerpunkt Datenbanken, 6 Tage). Flash-Speicher zuerst mit 40 in 5 Tagen: zwei von vier Seeds; jetzt sechs von sechs. Spitzenkunden schafft der Bot auf fünf von sechs, jeweils spät (4,6 bis 6 Tage).
  - (9.7) Kleine Firmen (je 6 Web- und Mail-Kunden gleichzeitig, 70 000 Startgeld, 5 Tage), Datenhüter (je 5 Datenbank- und Backup-Kunden gleichzeitig, 5 Tage). Ein Szenario kann dafür jetzt zwei Dienste bevorzugen, jeder kommt halb so oft wie ein einzelner Schwerpunkt. Mit nur einem Schwerpunkt kam der zweite Dienst in rund 8 % der Angebote, und der Bot schaffte keines der beiden Szenarien. Zudem legt der Bot in Szenarien jetzt wie ein Spieler mehrere Mail-Kunden auf einen Mail-Server (ein Mail-Kunde zahlt für ein Viertel einer Maschine); vorher baute er jedem einen eigenen Server und ging dabei das Geld aus. Danach schafft er Kleine Firmen auf fünf von sechs Seeds (1,7 bis 3,7 Tage), Datenhüter auf sechs von sechs (2,5 bis 3,9 Tage). Das alte Szenario Mail-Anbieter schafft er so in 1,3 bis 2,7 statt in 5 Tagen. Es bleibt unverändert als leichtes Szenario.
  - (9.9) Online-Shops (je 5 Web- und Datenbank-Kunden gleichzeitig, 130 000 Startgeld, 4 Tage), Archivzentrum (je 6 Speicher- und Backup-Kunden gleichzeitig, 5 Tage), beide mit zwei bevorzugten Diensten. Online-Shops zuerst mit je 6 und 100 000 Startgeld in 5 Tagen: Der Bot schaffte nur einen von sechs Seeds, weil ihm das Geld ausging und Datenbank-Kunden seltener kommen. Danach schafft er sechs von sechs in 1,7 bis 3,7 Tagen, darum 4 statt 5 Tage. Das Archivzentrum mit je 5 war mit 2 bis 3,6 Tagen zu leicht; mit je 6 sind es 2,5 bis 3,9 Tage, sechs von sechs.
  - Alle Ziele sind mit dem Bot auf drei Seeds eingestellt, mit den genannten Ausnahmen.
  - Nachjustiert: Blitzstart 350 statt 400 pro Stunde (6.4: der Bot kam mit dem kleinen Startkapital auf 300–360 und blieb bei zwölf Servern stehen; mit mehreren Kunden pro Server sind 350 in drei Tagen gut zu schaffen), dann 320 (7.5); Streaming-Festival 9 und Bankenplatz 11 (7.5, siehe «Qualitätsrunde»); Allrounder 6 statt 5 Tage (8.2: nach den neuen Inhalten schaffte der Bot ihn nur noch auf zwei von vier Seeds, jeweils mit 5 von 6 Diensten, jetzt auf drei); Spiele-Wochenende 5 statt 4 Tage und darum neu «Spiele-Turnier» (8.6: der Bot scheiterte schon in 8.5 auf zwei von sechs Seeds mit 6 bzw. 9 von 10, jetzt auf keinem); Datenautobahn 6 statt 5 Tage (9.5: nach den neuen Inhalten nur noch drei von sechs Seeds, die geschafften knapp vor der Frist; jetzt sechs von sechs); Fehlerfrei 13 statt 14 Kunden (9.1, in 9.2 auch auf dem schwierigsten Seed geschafft: nach den neuen Inhalten kam der Bot auf zwei von vier Seeds nie zu zwei Tagen ohne Verstoss – auch mit dem alten Bot, es lag also an den verschobenen Zufallszahlen; ein siebter Tag half nicht. Mit 13 schafft er es auf sechs von sechs Seeds nach 4,6 bis 4,9 Tagen).
- **Entscheidungskarten (heute 96):**
  - (5.9) Fachkonferenz, TV-Werbespot, Teamausflug, Cloud-Gutschriften (Geld jetzt, teurerer Strom), Restposten Arbeitsspeicher, Solar-Förderprogramm (nächste Solarstufe zum halben Preis), Spendenlauf, Nachtschicht.
  - (6.2) Tech-Podcast, Hochschul-Zusammenarbeit (Forschung 40 % weiter), Kühlungs-Wartung (Strom 15 % günstiger), E-Sport-Sponsoring, Förderprogramm (Geld sofort, Forschung kurz langsamer), Fernwärme (sichere, langsame Investition), Bug-Bounty, Prozessor-Restposten.
  - (6.5) Grafikkarten- und Festplatten-Restposten, Energieberatung (Strom zwei Tage 20 % günstiger), Patent verkaufen (Geld sofort, −3 Ruf), Open Source (+3 Ruf, Forschung kurz langsamer), Lernende (Arbeiten zwei Tage schneller), Messestand, Zertifizierung.
  - (6.8) Netzwerkkarten-Restposten, Teamausflug (Forschung schneller), Mentoring (+2 Ruf, Arbeiten kurz langsamer), Klimaschutz-Projekt, Team-Bonus, Velorennen-Sponsoring, Wetterprognosen (Strom günstiger), Zeitungsinterview.
  - (7.2) Gehäuse-Restposten, Ökostrom-Versprechen (+3 Ruf, Strom einen Tag teurer), Schulklassen-Führung (die Besucher laufen sichtbar durchs Rechenzentrum), Fachkonferenz (Forschung schneller), Rechenzeit spenden (+4 Ruf, Arbeiten langsamer), Treueprogramm.
  - (8.2) Netzteil-Restposten, Tag der offenen Tür (+2 Ruf, Besucher laufen durchs Rechenzentrum, Arbeiten kurz langsamer), Entwickler-Treffen (Forschung 25 % schneller), Kunden-Workshop (Angebote 5 % teurer, Arbeiten kurz langsamer), Aussenluft-Kühlung (Strom einen Tag 12 % günstiger; nicht im Sommer, weil warme Luft nicht kühlt), Referenzkunde (+2 Ruf, Angebote 3 % teurer).
  - (8.5) Switch-Restposten, Sommerfest (Arbeiten einen Tag 10 % schneller), Öko-Audit (+2 Ruf, Strom 5 % günstiger), Kunden-Newsletter (Angebote 3 % teurer), Wartungsnacht (Strom 12 Stunden 15 % günstiger, danach 3 Stunden 10 % langsamer), Geräte an Schulen spenden (+3 Ruf).
  - (8.7) Mainboard-Restposten, Kaffeemaschine (Arbeiten zwei Tage 5 % schneller), Ideentag (Forschung 8 Stunden 30 % schneller, danach 3 Stunden Arbeiten 10 % langsamer), Solarpanels reinigen (Strom einen Tag 8 % günstiger; nur mit Solaranlage), Lagerraum vermieten (Geld sofort, Arbeiten einen Tag 10 % langsamer), Gastvorlesung (+2 Ruf, Forschung 8 Stunden 15 % schneller). **Verworfen:** eine «Branchen-Gala» mit +2 Ruf und 3 % teureren Angeboten, weil der «Referenzkunde» aus 8.2 genau das schon tut.
  - (8.9) Firmenlauf (+1 Ruf, Arbeiten einen Tag 5 % schneller), Pizza für die Spätschicht (Arbeiten 4 Stunden 15 % schneller), Exklusiv-Partnerschaft (Angebote einen Tag 6 % teurer, Forschung so lange 10 % langsamer), Forschungs-Zusammenarbeit (Forschung einen Tag 20 % schneller, Angebote so lange 3 % billiger), Regenwasser-Kühlung (Strom zwei Tage 7 % günstiger), Reparatur-Café (+1 Ruf und zwei Ersatzteile). Firmenlauf, Exklusiv-Partnerschaft, Forschungs-Zusammenarbeit und Reparatur-Café verbinden bekannte Wirkungen auf eine Art, die es noch nicht gab; Pizza und Regenwasser sind kleinere, billigere Abwandlungen bekannter Karten (Kaffeemaschine, Energieberatung).
  - (9.2) Abwärme ans Hallenbad (Geld sofort und Strom einen Tag 5 % günstiger; nur im Winter), Hardware testen (eine Grafikkarte der meistgebrauchten Sorte, Forschung einen Tag 5 % langsamer), Lehrstelle (+2 Ruf, Forschung schneller, Arbeiten langsamer), Betriebsdaten veröffentlichen (+2 Ruf, Angebote einen Tag 2 % billiger), Altgeräte recyceln (Geld und +1 Ruf); der Rückenkurs (Arbeiten drei Tage 4 % schneller) ist eine längere, schwächere Abwandlung der Kaffeemaschine.
  - (9.4) Spitzenlast-Vertrag (6 Stunden 8 % teurere Angebote, aber 10 % teurerer Strom), Ersatzteil-Tausch mit dem Nachbarn (zwei Ersatzteile, Arbeiten kurz langsamer), Live-Stream aus dem Rechenzentrum (+2 Ruf, Angebote 2 % teurer, Arbeiten kurz langsamer), Beratungsauftrag (Geld sofort, einen Tag Arbeiten und Forschung langsamer), Lüfter-Nachttest (Strom 12 Stunden 10 % günstiger, −1 Ruf); das Stipendium (+3 Ruf, Forschung zwei Tage 5 % schneller) ist eine Abwandlung der Gastvorlesung.
  - (9.6) Server verkaufen und zurückmieten (Geld sofort, zwei Tage 3 % billigere Angebote), Kühlung im Sparmodus (Strom 8 % günstiger, Forschung 5 % langsamer), Einarbeitungstag (Arbeiten 4 Stunden langsamer, danach den Rest des Tages schneller), Forschungspreis (Geld und Forschung einen Tag schneller), Büro kühlen (Arbeiten 5 % schneller, Strom 8 % teurer); das Kundenaudit (+2 Ruf, Angebote teurer, Arbeiten kurz langsamer) ist eine Abwandlung des Live-Streams.
  - (9.8) Brandschutzübung (+2 Ruf, Arbeiten 3 Stunden langsamer), Jury eines Startup-Preises (+3 Ruf, Forschung einen Tag langsamer), höhere Preise testen (Angebote einen Tag 6 % teurer, −2 Ruf; nur ab etwas Ruf), Kundendienst ausbauen (+1 Ruf, Angebote zwei Tage 3 % teurer), Gastforscherin (Forschung einen Tag 8 % schneller), Maskottchen Bit (+3 Ruf). Das Maskottchen ist eine Abwandlung der Spende für die Schule: Ruf gegen Geld.
- **Anstürme (heute 81):**
  - (5.9) Steuererklärungs-Endspurt (Datenbanken, Frühling), Semesterstart (Web, Herbst), Wahlabend (Streaming), E-Sport-Turnier (Spiele).
  - (6.2) Damit jeder Kundendienst mindestens einen hat: Lohnzahltag (Bank), Unwetterwarnung (Wetter), KI-Wettrennen (GPU), Newsletter-Woche (Mail); saisonal Welt-Backup-Tag, Ferienfotos-Welle, Rollenspiel-Erweiterung, Skirennen live.
  - (6.5) Konzert-Vorverkauf (Web), Lotto-Jackpot (Datenbank), Filmfestival-Endspurt (GPU); saisonal Game Jam, Hitzewelle (Wetter), Herbstputz im Archiv (Backup), Festtagsgrüsse (Mail).
  - (6.8) Stadtlauf live (Streaming), Start-up-Launch (Web), Live-Quizshow (Spiele), Digitalisierungs-Offensive (Speicher), Jahresabschluss-Prüfung (Bank, Winter).
  - (7.2) Sonnenfinsternis live (Streaming), Spam-Welle (Mail), Neue Satellitenbilder (Speicher), Osterverkauf (Web, Frühling), Schneesturm-Warnung (Wetter, Winter).
  - (8.2) Fotowettbewerb (Speicher), Liga-Finale (Spiele), Prüfungswoche (Datenbank), Sommerschlussverkauf (Web, Sommer). Der fünfte, «Stadtmarathon live», hatte dieselbe Kennung wie der «Stadtlauf» aus 6.8; das Doppel ist seit 8.5 entfernt, und ein Test verbietet doppelte Kennungen in allen Inhaltslisten.
  - (8.5) Podcast-Start (Streaming), Volkszählung (Datenbank), Trickfilm-Abgabe (GPU), Pollenwarnung (Wetter, Frühling), Buchmesse (Web, Herbst), Valentinstag (Web, Winter).
  - (8.7) Vor allem für Dienste mit wenigen Anstürmen: Warnung vor Erpressersoftware (Backup), Bewerbungsfrist (Mail), Konferenz-Abgabe (GPU); saisonal Dividenden-Tag (Bank, Frühling), Fussball-Final live (Streaming, Sommer), Erntewetter (Wetter, Herbst).
  - (8.9) Filmarchiv digitalisiert (Speicher), Protein-Wettbewerb (GPU), Abstimmungs-Unterlagen (Mail); saisonal Segelregatta (Wetter, Sommer), Rabattschlacht (Bank, Herbst), Jahresend-Sicherung (Backup, Winter).
  - (9.2) Hypotheken-Ansturm (Bank), Grosser Server-Umzug (Backup), KI-Hackathon (GPU); saisonal Frühlings-Inventur (Datenbank), Drohnenbilder im Sommer (Speicher), Retro-Spieleabend (Spiele, Winter).
  - (9.4) Vereinsversand (Mail), Jahrbuch-Fotos (Speicher); saisonal Steuerjahr-Archiv (Backup, Frühling), Festival-Tickets (Datenbank, Sommer), Föhnsturm (Wetter, Herbst), Dreizehnter Monatslohn (Bank, Winter).
  - (9.6) Versicherungs-Stichtag (Bank), Werbefilm-Endspurt (GPU), Schach-Olympiade online (Spiele); saisonal Hochzeitseinladungen (Mail, Frühling), Halbjahres-Sicherung (Backup, Sommer), Saisonstart im Skigebiet (Streaming, Winter).
  - (9.8) Hagelwarnung (Wetter), neue VR-Brille (Spiele), Rentenauszahlung (Bank); saisonal Gartenmesse (Web, Frühling), Ferienbuchungen (Datenbank, Sommer), Fasnacht (Streaming, Winter).
- **Tagesaufträge (heute 37 Arten):**
  - (6.2) Mehrere Kunden gleichzeitig, eine Stundeneinnahme erreichen, eine gute Bewertung, einen Trainings- oder Quanten-Auftrag abschliessen, einen Ökostrom-Anteil erreichen. Jeder kommt nur, wenn er an diesem Tag machbar ist (z. B. die Bewertung nur, wenn heute ein Vertrag endet).
  - (6.5) Einen Ansturm mit Gewinn überstehen, eine Ausschreibung pünktlich liefern, eine Megaprojekt-Etappe fertigstellen – nur, wenn das an diesem Tag auch endet.
  - (6.8) Speicher für Kunden im Einsatz, ein Geschichten-Kapitel abschliessen. **Bewusst nicht:** «Entscheidungskarte annehmen», weil sich die Karten in den Einstellungen ausblenden lassen und der Auftrag dann unlösbar wäre.
  - (8.3) Heute am Spotmarkt verdienen (ein halber Tag seiner jetzigen Einnahmen, nur wenn er läuft), zwei Grafikkarten mehr gleichzeitig im Betrieb (ab zwei laufenden), einen grossen Kunden (Stufe 3 und mehr) mehr gleichzeitig (nur, wenn es solche gibt oder Angebote dafür da sind).
  - (8.6) Zwei Verträge bis zum Ende erfüllen (nur, wenn heute mindestens zwei enden), etwas mehr Verkehr gleichzeitig (15 % über dem jetzigen, auf 50 Mbit/s gerundet, ab 100 Mbit/s).
  - (8.8) 10 % mehr Prozessorkerne gleichzeitig am Laufen (ab 16), eine Ausbaustufe kaufen (Kühlung, USV, Uplink oder Stromleiste; nur, wenn eine offen ist und höchstens ein Drittel der Kasse kostet).
  - (9.1) 10 % mehr Arbeitsspeicher (ab 64 GB) und 10 % mehr Festplatten (ab 10) gleichzeitig am Laufen, wie bei den Prozessorkernen.
  - (9.3) Ein Kunde ab Stufe 2 mehr gleichzeitig (wie der grosse Kunde, eine Stufe tiefer), zwei Punkte Ruf gewinnen (nur bis 95 Ruf und nur, wenn heute mindestens zwei Verträge enden und Bewertungen bringen).
  - (9.5) Drei Ersatzteile mehr auf Lager (ab vier laufenden Servern und mit etwas Geld), eine Dekoration für einen Raum kaufen (nur, wenn in einem eigenen Raum noch eine fehlt und sie höchstens ein Drittel der Kasse kostet).
  - (9.7) Kunden aus einem Dienst mehr gleichzeitig bedienen (wenn ein Angebot einen neuen Dienst bringt), ein neues Rack aufstellen (ab zwei Racks, wenn ein eigener Raum noch Platz hat und die Kasse mindestens drei Racks bezahlen könnte).
  - (9.9) Ein Kunde mehr mit mindestens 99,9 % SLA gleichzeitig (wenn es solche Kunden oder Angebote gibt), zwei SSDs oder NVMe-Laufwerke mehr in laufenden Servern (ab zwei).
- **Kunden-Geschichten (heute 70, mit 278 Kapiteln):** (6.0) Bäckerei Sonnenkorn, FC Seeblick, Landesmuseum, Meteo Alpin, Zahlwerk Fintech; (6.3) Hotel Alpenblick, Team Gipfelsturm, Paketblitz Logistik, Hochschule Seetal, Bergland Versicherung; (6.6) Tierpark Waldhaus, Kino Sternenhimmel, Gemeinde Seewil, Pixelzwerg Studio, Orbitlab Raumfahrt; (6.8) Hof Sonnenmatt, Stadttheater Seeufer, Lernfix App, Genlabor Vitalis, Alpenflug; (7.2) Brauerei Hopfenquelle, Skiclub Gipfelwind, Seetaler Zeitung, Pharma Lumina, Stadtwerke Rheinau; (8.2) Tierarztpraxis Pfotenglück, Musikschule Allegro, Bibliothek Lindenhof, Velowerk Rheintal, Solargenossenschaft Sonnenhang; (8.5) Imkerei Goldwabe, Fahrschule Spurwechsel, Reisebüro Fernweh, Bergbahnen Hohgant, Netzbetreiber Alpstrom; (8.7) Spieleverlag Würfelglück, Uhrenmanufaktur Tempus, Architekturbüro Linthplan, Hochwasserschutz Aaretal, Übersetzungsbüro Babel – vier davon für spätere Stufen (7 bis 12), weil es dort bisher wenige gab; (8.9) Schachclub Springer, Feuerwehr Seetal, Gemüsebau Grünfeld, Privatbank Löwenstein und Klimaforschung Gletscherblick, die letzten beiden als erste Geschichten für die Stufen 13 und 14; (9.2) Zirkus Sternenzelt, Apotheke Kräutergarten, Flugplatz Talwiesen, Handelsplatz Merkur (Stufe 15) und Teilchenlabor Quantenfeld (Stufe 16); (9.4) Baumschule Eichenhain, Kammerorchester Lindenblatt, Verkehrsbetriebe Talstadt, Fahrzeugwerk Voltera und Spielestudio Drachenfels; (9.6) Kletterhalle Gipfelglück, Tierheim Sonnenwiese, Volkssternwarte Orion, Kraftwerk Grünsee und Online-Versand Blitzkiste; (9.8) Blumenladen Rosenhag, Radio Alpenwelle, Eishockeyclub Seebären, Lawinenwarndienst Firnblick und KI-Startup Neurofalke. Neue Dienste kommen darin vor; ein Kapitel wartet, bis sein Dienst angeboten werden kann.
- **Herausforderungen (heute 150):**
  - (6.0) 150 Server, 100 Kunden, 8 Geschichten, 10 Banken, 10 Wetter-Simulationen, 1 Petabyte, neun Standorte, drei Gold-Medaillen, 50 Bewertungen, drei Megaprojekte. Fertige Wetter-Simulationen werden dafür neu gezählt.
  - (6.3) Alle Geschichten, 100 gute Bewertungen, 15 Anstürme, 15 Ausschreibungen, 30 Tage mit allen Tagesaufträgen, 25 Quanten-Aufträge, 40 Trainingsaufträge, 20 Streams gleichzeitig, 250 Roboter-Tausche, zwei Übernahmen.
  - (6.6) 250 Server, 150 Kunden, 30 Spieleserver, 50 Mail-Kunden, 100 Grafikkarten, alle acht Megaprojekte, 25 Millionen, 250 gute Bewertungen, 25 Banken, 30 Grün-Tage am Stück.
  - (6.9) Alle 25 Geschichten, alle elf Standorte, 50 Web-Kunden, 5 Petabyte, 30 Anstürme, 30 Ausschreibungen, 60 Quanten-Aufträge, 100 Trainingsaufträge, 100 Millionen, 400 Server.
  - (7.3) Alle 30 Geschichten, alle 13 Standorte, 250 Kunden, 10 Petabyte, 50 Anstürme, 50 Entscheidungskarten, 100 Kapitel, 500 gute Bewertungen, zwölf Megaprojekte, 60 Tage mit allen Tagesaufträgen.
  - (8.2) Alle 35 Geschichten, 130 Kapitel (zuerst 150, doch es gibt nur 138 Kapitel und jede Geschichte läuft einmal; seit 8.4 korrigiert), 100 Entscheidungskarten, 75 Anstürme, 40 Streams, 40 Datenbanken und 30 Backups gleichzeitig, 30 Wetter-Simulationen, 1000 gute Bewertungen, 100 Quanten-Aufträge. Die älteren Geschichten-Ziele sagten «Alle 15/25/30»; seit es mehr Geschichten gibt, nennen sie nur noch die Zahl (in 8.7 ebenso «Alle 40»; seither prüft ein Test, dass «alle» nur dort steht, wo die Zahl wirklich alle sind).
  - (8.5) Alle 40 Geschichten, 150 Entscheidungskarten, 100 Anstürme, 500 Server und 300 Kunden gleichzeitig, 200 Grafikkarten, 250 Millionen, 2000 gute Bewertungen, 20 Petabyte, 200 Quanten-Aufträge.
  - (8.7) Alle 45 Geschichten, 170 Kapitel (von 178), 200 Entscheidungskarten, 150 Anstürme, 100 Mail-Kunden, 60 Spieleserver und 50 Banken gleichzeitig, 50 Ausschreibungen, 200 Trainingsaufträge, 18 Megaprojekte (zuerst «alle 18»; seit 8.8 gibt es 20, der Texttest hat es gemeldet). Ein Test prüft, dass Geschichten-, Kapitel- und Megaprojekt-Ziele nicht mehr verlangen, als es gibt.
  - (8.9) Alle 50 Geschichten, 190 Kapitel (von 198), 250 Entscheidungskarten, 200 Anstürme, 100 Web-Kunden, 60 Streams, 60 Datenbanken und 50 Backups gleichzeitig, 50 Wetter-Simulationen, 300 Grafikkarten. «45 Geschichten» sagt seither nicht mehr «Alle».
  - (9.2) Alle 55 Geschichten, 210 Kapitel (von 218), 300 Entscheidungskarten, 250 Anstürme, 100 Spieleserver, 150 Mail- und 150 Web-Kunden gleichzeitig, 3000 gute Bewertungen, 300 Trainingsaufträge, 75 Ausschreibungen. «50 Geschichten» sagt nicht mehr «Alle». Dabei fiel auf, dass zehn Herausforderungen, zwei Abzeichen und eine Karte (in mindestens einer Sprache) denselben Titel wie eine andere trugen (etwa zweimal «Chefsache», zweimal «Ansturm-Legende», zum Teil aus früheren Runden); alle haben jetzt eigene Titel, und ein Test verbietet doppelte Titel bei Herausforderungen, Abzeichen, Szenarien, Megaprojekten, Anstürmen und Karten.
  - (9.4) Alle 60 Geschichten, 230 Kapitel (von 238), 350 Entscheidungskarten, 300 Anstürme, 80 Streams, 80 Datenbanken und 75 Backups gleichzeitig, 75 Wetter-Simulationen, 400 Grafikkarten, 300 Quanten-Aufträge. «55 Geschichten» sagt nicht mehr «Alle»; der Titeltest fand einen neuen englischen Doppel-Titel («Database giant») vor dem Commit.
  - (9.6) Alle 65 Geschichten, 250 Kapitel (von 258), 400 Entscheidungskarten, 350 Anstürme, 150 Spieleserver, 200 Mail- und 200 Web-Kunden gleichzeitig, 4000 gute Bewertungen, 400 Trainingsaufträge, 100 Ausschreibungen. «60 Geschichten» sagt nicht mehr «Alle».
  - (9.8) Alle 70 Geschichten, 270 Kapitel (von 278), 450 Entscheidungskarten, 400 Anstürme, je 100 Streaming-, Datenbank- und Backup-Kunden gleichzeitig, 100 Wetter-Simulationen, 500 Grafikkarten, 400 Quanten-Aufträge. «65 Geschichten» sagt nicht mehr «Alle»; drei Titel waren schon vergeben und heissen anders.
- **Abzeichen (heute 146):**
  - (6.1) 100 Server, GPU-Farm, Quantenrechner im Einsatz, Server in Island, 100 % Grünstrom, 50 Millionen, drei Übernahmen, 100 Bewertungen, alle Geschichten, zehn Herausforderungen.
  - (6.4) 10 Streams gleichzeitig, Server im KI-Campus, unter Wasser und in der Wüste, alle Tagesaufträge an einem Tag, fünf Roboter, erste Ausschreibung, erstes Szenario, eine Million an einem Tag, 100 Ruf.
  - (6.7) Hafen, Bergstation, Server an allen Standorten, 100 000 extra in einem Ansturm, zehn Szenarien, «Quantenlabor» (bis 8.1 verlangte es drei Quantencomputer, obwohl höchstens zwei gehen; seit 8.1.1 zwei), volles Team, Firmenname, eigenes Rechenzentrum geteilt, ein fremdes besucht.
  - (6.9) 20 Entscheidungskarten, 50 Kapitel, sieben Tage mit allen Tagesaufträgen, Grüne Woche, 1000 KI-Nutzer, ein volles Rack, ein Szenario in unter einem Spieltag, Rückkehr nach einer Pause, zu zweit spielen, 100 Ersatzteile.
  - (7.0) Arktis und Tropen. «Weltreise» verlangt seither Server an allen Standorten (Text ohne feste Zahl).
  - (7.3) Extra-Verdienst bei Sonnenfinsternis, Osterverkauf und Schneesturm, Schulklassen-Führung, sechs Megaprojekte, zehn Geschichten, 100 TB, sechs Dienste gleichzeitig.
  - (8.2) Extra-Verdienst bei Stadtmarathon und Sommerschlussverkauf, Tag der offenen Tür, 20 Geschichten, 20 Datenbanken und 10 GPU-Kunden gleichzeitig.
  - (8.3) 1000 Prozessorkerne am Laufen, 10 Kunden mit 99,9 % SLA gleichzeitig, Gezeitenkraftwerk und Sternwarte fertig.
  - (8.5) Extra-Verdienst an Valentinstag und bei der Trickfilm-Abgabe, 30 Geschichten, 30 Streams und 20 Backups gleichzeitig, Sommerfest.
  - (8.6) Pumpspeicherwerk und Bahnhofs-Rechenzentrum fertig, 10 Gbit/s Verkehr gleichzeitig, 100 Verträge bis zum Ende erfüllt.
  - (8.7) Extra-Verdienst beim Fussball-Final und am Dividenden-Tag, 40 Geschichten, 30 Mail-Kunden und 20 Spieleserver gleichzeitig, Kaffeemaschine gekauft.
  - (8.8) Richtfunkstrecke und Arena-Rechenzentrum fertig, 500 Bewertungen, 100 Geschichten-Kapitel.
  - (8.9) Extra-Verdienst bei der Segelregatta und beim Protein-Wettbewerb, 45 Geschichten, 30 Web- und 20 Speicher-Kunden gleichzeitig, Pizza bestellt.
  - (9.1) Innovationszentrum und KI-Rechenpark fertig, 1 TB Arbeitsspeicher und 100 Festplatten in laufenden Servern.
  - (9.2) Extra-Verdienst beim Retro-Spieleabend und bei den Drohnenbildern, 50 Geschichten, eine Lehrstelle, 20 Banken und 25 GPU-Kunden gleichzeitig.
  - (9.3) Umspannwerk und Daten-Knotenpunkt fertig, 20 Racks, ein Kunde der Stufe 5. Dabei fiel auf, dass acht Abzeichen aus den Runden 8.8 bis 9.2 ihr Symbol mit einem älteren teilten; jedes hat jetzt ein eigenes, und ein Test prüft eigene Kennung, eigenes Symbol und Texte in beiden Sprachen.
  - (9.4) Extra-Verdienst beim Föhnsturm und beim Dreizehnten Monatslohn, 55 Geschichten, ein Live-Stream, 60 Mail- und 60 Web-Kunden gleichzeitig.
  - (9.5) Flusswasser-Kühlung und Messezentrum fertig, 10 Dekorationen, 50 SSDs und NVMe-Laufwerke in laufenden Servern.
  - (9.6) Extra-Verdienst beim Saisonstart im Skigebiet und bei der Schach-Olympiade, 60 Geschichten, ein Forschungspreis, 50 Spieleserver- und 40 Backup-Kunden gleichzeitig.
  - (9.7) Spital-Rechenzentrum und Biogasanlage fertig, 10 Switches in Betrieb, Uplink auf der höchsten Stufe.
  - (9.8) Extra-Verdienst an der Fasnacht und bei der neuen VR-Brille, 65 Geschichten, das Maskottchen eingestellt, 50 Streaming- und 40 Datenbank-Kunden gleichzeitig.
  - (9.9) Chipfabrik und Batteriepark fertig, 25 Kunden mit mindestens 99,9 % SLA gleichzeitig, 20 NVMe-Laufwerke in laufenden Servern.
- **Megaprojekte (heute 30),** alle mit bekannten Boni, kleiner und günstiger als die ersten vier, alle auf der Karte: (6.0) Glasfaserring (Uplink +10 % pro Etappe), Wasserstoff-Speicher (0,8 MW Ökostrom); (6.4) Offshore-Windpark (1,2 MW), Funkturm (700 pro Stunde); (6.7) Erdwärme-Kraftwerk (1 MW), Rechenzentrums-Akademie (Forschung +15 %); (7.0) Content-Delivery-Netz (Uplink +8 %), Technologiepark (900 pro Stunde); (7.3) Solarpark mit Speicher (0,9 MW), Computermuseum (450 pro Stunde); (8.3) Gezeitenkraftwerk (1,1 MW, ein Damm in der Bucht im Südwesten), Sternwarte (Forschung +10 %, eine Kuppel im Osten); (8.6) Pumpspeicherwerk (1 MW, Stausee mit Staumauer in den Hügeln), Bahnhofs-Rechenzentrum (600 pro Stunde, Gleise mit Güterbahnhof im Nordwesten, mit jeder Etappe mehr Wagen); (8.8) Richtfunkstrecke (Uplink +6 %, ein Mast mehr pro Etappe östlich der Zentrale), Arena-Rechenzentrum (750 pro Stunde, ein Stadion südlich vom Bunker, ein Flutlicht pro Etappe); (9.1) Innovationszentrum (Forschung +8 %, ein Glashaus im Norden), KI-Rechenpark (KI-Training +10 %, wie der Supercomputer; eine Halle mehr pro Etappe im Osten); (9.3) Umspannwerk (Strom 3 % günstiger pro Etappe, ein umzäunter Hof mit Transformatoren zwischen Bergstandort und Stausee), Daten-Knotenpunkt (Uplink +7 %, ein Gebäude mit Mast südlich der Arena); (9.5) Flusswasser-Kühlung (Strom 2 % günstiger, ein Pumpenhaus am Flussufer westlich der Stadt; zuerst stand es im Meer, die Kartenprüfung hat es gezeigt), Messezentrum (650 pro Stunde, eine Halle mit Fahnen im Nordosten); (9.7) Spital-Rechenzentrum (550 pro Stunde, ein weisser Bau mit rotem Kreuz am nördlichen Stadtrand), Biogasanlage (0,8 MW Ökostrom, grüne Kuppeln auf den Höfen östlich der Berge). Geplant war zuerst eine Fernwärme-Anlage; die gibt es aber schon in der Energie-Forschung (Abwärme ans Fernwärmenetz), darum das Spital; (9.9) Chipfabrik (KI-Training +8 % pro Etappe, eine Halle mit Reinraum-Turm im Norden), Batteriepark (Strom 2 % günstiger pro Etappe, Container am Rand der Wüste; zuerst lag er auf der Verbindungslinie zur Wüste, die Kartenprüfung hat es gezeigt).
- **Hardware-Teile (heute 86):**
  - (6.1) Zwölf Teile ohne neue Forschung: Vertex 16C, Apex 24C und 48C, Arcus 64C, DDR5 256 GB, SSD 8 TB, NVMe 8 TB, HDD 32 TB, Netzteile 1600 W (einfach und redundant), Netzkarte 50 GbE, Vektor G32. Sie füllen Lücken zwischen den Stufen; die Bauvorschläge nehmen sie, wo sie am günstigsten sind.
  - (6.4) Sechs Lückenfüller: Vertex 6C, DDR4 64 GB, HDD 4 TB, SSD 1 TB, Switch 16×10G, Lumen I24. Pro Kern, GB oder TB sind sie nicht günstiger als ihre Nachbarn, damit Bauvorschläge und Karriere-Tempo gleich bleiben.
- **Standorte (heute 13),** in einer dritten Reihe, aufgebaut wie Bunker und Island (16 Rack-Plätze, eigene Glasfaser) und nur durch das Klima unterschieden, ohne neue Spielregel:
  - (6.7) **Hafen** (milde Seeluft, günstige Miete und Strom, blaugrüner Plankenboden) und **Bergstation** (kalt und sonnig, Strom aus dem Stausee günstig und meist grün). In der Karriere mit Island und Wüste (Stufe 15). Spielstand-Format 30 fügt sie älteren Ständen hinzu. Die Herausforderung «Überall zuhause» verlangt weiter neun.
  - (7.0) **Arktis** (eiskalt, Kühlung fast umsonst, teurer Strom, kaum Sonne; Eisboden) und **Tropen** (heiss, viel Sonne, sehr günstiger und meist grüner Strom vom Flusskraftwerk; grüner Steinboden). In der Karriere zuletzt, mit Nord und Süd (Stufe 16). Spielstand-Format 31. «Weltkonzern» verlangt weiter elf.
- **Karriere-Tempo nach den neuen Inhalten:** (6.4) 14–17 Spieltage für den Bot; (6.6) auf fünf Seeds 14, 14, 14, 17 und 19. Der langsame Seed hing in einer Stufe an 600 Einnahmen pro Stunde fest – Zufall bei den Angeboten, keine neue Hürde, darum nicht geändert. (8.6) auf vier Seeds 13, 13, 14 und 15; (8.7) 13, 13, 16 und 16; (8.8) 13, 13, 14 und 14; (8.9) 13, 14, 14 und 14; (9.1) 13, 14, 15 und 17; (9.2) ebenso; (9.3) 14, 14, 15 und 15; (9.4) 13, 14, 15 und 16; (9.5) ebenso; (9.6) 13, 13, 15 und 15; (9.7) 13, 13, 14 und 17; (9.8) 13, 13, 14 und 18 (der langsame Seed brauchte nur für die letzte Stufe einen Tag länger als in 9.7: Zufall bei den Angeboten); (9.9) 13, 14, 14 und 16.
- **Texte:** (6.1) fünf statt drei Bewertungssätze pro Sternzahl, acht Konkurrenz-Namen, neue Kundennamen-Teile und Auftraggeber; (6.2) mehr Namen für Ausschreibungen, Trainings- und Quanten-Aufträge; (6.5) acht Bewertungssätze pro Sternzahl, zwölf Konkurrenz-Namen; (8.8) zwölf Bewertungssätze pro Sternzahl, sechzehn Konkurrenz-Namen; (9.1) 60 statt 48 Namensanfänge für Kunden und zwei bis drei Namensendungen mehr pro Dienst.

### Feierabend (13.21)

- **Ein Modus, in dem nichts zu tun ist:** Die Kamera gleitet langsam durch die eigenen Räume, gesehen durch ein Fenster mit Regen, Schnee,
  Sommerabend oder Kaminschein. Auf dem Fensterbrett schläft die Katze, streicheln darf man sie.
- **Alleine steht das Spiel solange still.** Leute, Lämpchen und Katze bewegen sich weiter, Geld und Pannen nicht. Im Koop spielen die
  anderen normal weiter.
- **Fünf Geräusche zum Mischen** (`client/src/ambience.ts`), alle aus Rauschen und ein paar Schwingungen gerechnet, dazu ein ruhiges
  Musikstück. Hier läuft der Ton als einziger Ort auch in einem verdeckten Tab weiter, denn dafür ist der Modus da.
- **Ein Timer für 15, 25 oder 45 Minuten.** Er rechnet mit der echten Uhr und meldet sich mit einem Gong. Es gibt genau ein Abzeichen
  dafür und sonst keine Belohnung: Ausruhen soll keine Pflicht werden.
- **30 Bilder pro Sekunde** reichen und schonen den Akku. Wer weniger Bewegung eingestellt hat, sieht kein Wetter und eine langsamere
  Kamera.

## 13. Qualität

### Leistung und Flüssigkeit (4.5)

Gemessen im Browser mit dem grossen Vorführ-Spielstand (231 Server), einmal normal und einmal mit 6-fach gedrosselter CPU als Ersatz für ein langsames Handy:

- **Ein Hintergrundbild pro Standort statt eines für die ganze Welt.** Das alte Bild war 7408 × 1496 Pixel gross (rund 44 MB) und breiter als viele Handys eine Textur erlauben; gezeichnet wird aber immer nur der Standort, an dem man steht. Das Bild entsteht beim Ankommen neu, das dauert einen Augenblick und spart dauerhaft Speicher und Zeichenzeit.
- **Gerade Kabel sind ein Rechteck statt eines Pixels nach dem anderen,** und was ausserhalb des Bildschirms liegt (Racks, Kabel, freie Plätze, lose Teile), wird gar nicht erst gezeichnet.
- **Jedes Rack hat ein fertiges Bild pro Blinkphase der Lämpchen.** Vorher wurde bei jedem Blinken jedes aktive Rack neu gemalt.
- **Das Tablet ändert nur, was sich geändert hat** (statt bei jeder Auffrischung den ganzen Inhalt neu einzusetzen): Bildlauf und Eingabefokus bleiben, das Layout langer Listen entfällt. Server- und Vertragslisten zeigen 40 bzw. 30 Einträge und «Weitere anzeigen»; der Filter «Probleme» bleibt der schnelle Weg. Braucht ein Fenster lange zum Aufbauen, wird es entsprechend seltener aufgefrischt (höchstens rund ein Achtel der Zeit).
- **Ergebnis:** mit 6-fach gedrosselter CPU 4,4 statt 16,3 ms pro Bild und 58 statt 36 Bilder pro Sekunde; am PC 0,8 statt 1,9 ms. Die Übersicht im Tablet baut sich gedrosselt in 68 statt 416 ms auf.
- **Bewusst nicht geändert:** die Simulation selbst braucht mit 231 Servern rund 1 ms pro Schritt (4 Schritte pro Sekunde); ein Zwischenspeicher für Serverwerte brächte wenig und könnte kurz veraltete Werte zeigen.

### Qualitätsrunde (7.5)

- **Handy-Querformat geprüft** (Pixel 7: 863 × 360, iPhone SE: 568 × 320) mit einem grossen Spielstand: Spielansicht, alle Tablet-Reiter, Karte, Menü, Szenarien, Abzeichen, Einstellungen. Nichts ragt über den Rand. Auf kleinen Bildschirmen (die Oberfläche setzt dort ohnehin die Klasse `compact`) stehen jetzt höchstens **drei Meldungen** und **drei Warnzeilen** (dazu «+N»), und solange eine **Ereigniskarte** offen ist, wartet der Freischalt-Hinweis darunter. Vorher reichte die linke Spalte bis unter den Bildschirmrand, und fünf Meldungen verdeckten die Mitte.
- **Shop:** Die Liste des automatischen Nachschubs ist eingeklappt, solange er aus ist («Mengen einstellen» klappt sie auf). Auf dem Handy kamen die Teile und Filter sonst erst nach langem Scrollen.
- **Leistung gemessen:** Ein Simulationsschritt braucht mit 231 Servern rund 2 ms, mit allen 13 Standorten gleich viel; selbst im dreifachen Zeitraffer sind das etwa 26 ms Rechenzeit pro Sekunde. Im Browser 60 Bilder pro Sekunde (1,1 ms pro Bild), mit vierfach gedrosselter CPU 57.
- **Spielstand:** Der grosse Testspielstand ist 215 KB gross, weit unter dem Speicherlimit des Browsers.
- **Code-Prüfung der Versionen 5.9–7.4** (rund 2200 Zeilen, unabhängig gegengelesen). Behoben:
  - Der Tagesauftrag **«Ökostrom-Anteil erreichen» war nie lösbar:** er mass den Anteil von gestern, der erst um Mitternacht neu berechnet wird – und um Mitternacht kommen zuerst die neuen Aufträge. Er misst jetzt den laufenden Tag.
  - Die Karte **«Solar-Förderung»** kassierte, wenn man die Stufe inzwischen selbst gekauft hatte, ohne etwas zu bringen (oder gab die nächste, teurere Stufe zum alten Preis). Sie merkt sich jetzt ihre Stufe und verfällt sonst ohne Kosten.
  - Der Tagesauftrag **«Einnahmen pro Stunde»** war bei manchen Werten sofort erfüllt; er verlangt jetzt immer mehr als den aktuellen Stand.
  - Tagesaufträge nehmen nur noch, was **vor** Mitternacht endet (genau um Mitternacht wären sie verloren gegangen), und die Bewertung nur, wenn der Vertrag **heute** endet.
  - Ältere Spielstände behalten beim Laden ihre bereits verdienten **«sauberen Tage»** (die Umstellung in 5.9 hatte sie auf 0 gesetzt).
  - Die RAM-Karte übergeht unbekannte Teile; die Spielstand-Prüfung verlangt die Stromdaten und Zutrittskontrolle **aller 13 Standorte** (ein kaputter Stand wird abgelehnt, statt später abzustürzen).
  - Die Geschichten werden pro Schritt in einem Durchgang statt 30 einzelnen geprüft.
- **Alle 30 Szenarien erneut mit dem Bot gespielt:** Spätere Inhalte hatten bei drei Szenarien die Zufallsfolge so verschoben, dass der Bot sie fast nie mehr schaffte. Blitzstart (320 statt 350 pro Stunde), Streaming-Festival (9 statt 10) und Bankenplatz (11 statt 12) schafft er jetzt auf drei von vier Seeds. KI-Rennen, Ökostrom, Städte-Netz und GPU-Vermietung spielt er nicht (keine Grafikkarten, kein Solar, nur die Zentrale) – dort fehlt weiter eine Prüfung durch Menschen.

### Gesamtprüfung (8.4)

- **Geprüft:** alle 72 Browser-Prüfskripte gegen den aktuellen Stand, eine unabhängige Durchsicht aller Ziele (Herausforderungen, Abzeichen, Toki-Erfolge, Szenarien, Tagesaufträge, Karten, Geschichten, Megaprojekte) auf Erreichbarkeit und passende Texte, ein 40-Tage-Spiel mit dem Bot und Leistungsmessungen.
- **Behoben, weil es nicht ging oder keinen Sinn ergab:**
  - Die Herausforderung «150 Kapitel» war unerreichbar: Es gibt 138 Kapitel, und jede Geschichte läuft einmal. Jetzt 130.
  - Neue Tagesaufträge entstanden um Mitternacht, bevor der Tag abgerechnet war, und richteten sich darum nach dem Vorvortag. Ein Umsatzziel konnte so geschenkt oder unerreichbar sein, ebenso das Ökostrom-Ziel. Jetzt kommen sie nach der Tagesabrechnung.
  - «Mehr KI-Nutzer» wurde auch angeboten, wenn die Live-Version gar nicht mehr Nutzer anzieht. Jetzt nur noch, wenn das Ziel mit etwas besserem Ruf erreichbar ist.
  - Trainings- und Quanten-Tagesaufträge kommen nur noch, wenn ein Auftrag bis Mitternacht fertig werden kann.
  - «Ein defektes Teil tauschen» zählte nur Disks in laufenden Servern. Jetzt zählt jedes getauschte Teil, wie der Text sagt. Die Statistik «Hot-Swaps» bleibt wie bisher.
  - «Georedundant» zählt nur noch Aufträge, die in beiden Städten einen laufenden Server haben, wie es im Text steht.
  - In der Auftragsliste standen Aufträge ohne Server ganz unten statt oben. Bei mehr als 30 Aufträgen waren sie ausgeblendet. Ein Vergleich war verkehrt herum.
  - «Vorschlag übernehmen» für den Ersatzteil-Nachschub ist wieder mit einem Klick erreichbar, auch wenn die Liste eingeklappt ist.
  - Texte: «Alle acht Megaprojekte» (es sind 16), «fünfte und grösste KI-Version» (es gibt sechs), «grösste PDU» für das volle KI-Rack (eine grosse reicht), keine Abzeichen im Sandkasten (ausser fürs Teilen und Nachbauen).
- **Drei Szenarien einen Tag länger:** Weil das Umsatz-Tagesziel jetzt den richtigen Tag ansieht, gibt es früh im Spiel weniger leichte Prämien. Ökostrom (9 statt 8 Tage), Bankenplatz (4 statt 3) und Guter Name (7 statt 6) schaffte der Bot danach nur noch auf zwei von vier Seeds, jetzt auf allen vier.
- **Test-Bot:** Im 40-Tage-Spiel hing der Bot ab Tag 19 mit einem Netzwerkkabel in der Hand, das nirgends passte. Er tat danach nichts mehr und verlor bei einem Klimaausfall alle Kunden. Jetzt legt er so ein Kabel zurück. Zudem versucht er keine Ausbauten über die Höchststufe mehr (13 000 Fehlermeldungen pro Tag). Danach hält er 40 Tage durch. Die Kundenzahl schwankt in Wellen zwischen 66 und 130, weil viele Verträge gleichzeitig regulär auslaufen (10–33 pro Tag, verloren nur 3–9). Einnahmen (30 000–47 000 pro Stunde), Ruf (60–100) und Kasse (15 auf 28 Mio.) bleiben gesund, kein Raum wird zu warm. Gegen Ende nimmt der Bot weniger neue Kunden, obwohl genug kommen (36 Angebote pro Tag) und im Hauptsitz Platz ist: In 95 % seiner Takte warten schon zwei angenommene Aufträge auf einen Server, und mehr nimmt er absichtlich nicht an, er baut wie ein einzelner Spieler einen nach dem anderen. Seine alten, kleinen Server passen nicht zu den grösseren späten Kunden. Der Engpass ist also der Bot, nicht das Spiel.
- **Flüssig:**
  - Der Spielstand wächst nur mit dem, was gebaut wird (175 KB nach 40 Tagen, kein Leck).
  - Ein Rechenschritt dauert mit 522 Servern 2,75 ms, im dreifachen Zeitraffer gut 3 % Rechenzeit.
  - Im Browser 60 Bilder pro Sekunde mit dem grossen Spielstand, auch bei vierfach gebremster CPU. In Handygrösse mit sechsfach gebremster CPU sind es 53.
  - Das Spiel selbst meldet im späten Spiel rund 150 Dinge pro Spieltag (24 Minuten), vieles davon nur ins Protokoll.
- **Jeder Befund ist durch einen Test abgedeckt** (`shared/test/qa84.test.ts`, `test/texts.test.ts`). Neu prüft ein Test für jede der 80 Herausforderungen, dass ihr Text dieselbe Zahl nennt wie der Code.
- **40 Tage auf vier Seeds:** Zusätzlich zu Seed 9 liefen Seeds 3, 5 und 11 je 40 Spieltage. Auf allen wächst die Kasse (15 bis 33 Mio.), niemand braucht einen Kredit, kein Raum überhitzt, verloren gehen 1–7 Kunden pro Tag bei 10–23 regulär endenden. Bei Seed 3 ist der Bot nie ausgelastet (96 % seiner Takte frei), die Kundenzahl wächst stetig auf 103. Bei Seed 5 und 11 ist er zu 89 % bzw. 95 % ausgelastet, dort schwankt die Kundenzahl in Wellen. Ein Rechenschritt dauert mit rund 150 Servern 2,5–2,7 ms.
- **Gegenprobe zur Ursache der Wellen:** Gleicher Seed, gleiches Spiel, nur darf der Bot sechs statt zwei angenommene Aufträge gleichzeitig vorbereiten. Bei Seed 11 hält er dann ab Tag 25 stabil 107–123 Kunden statt 53–118. Er verliert aber mehr (11–13 statt 4–6 pro Tag), hat schlechteren Ruf und verdient weniger (rund 19 000 statt 24 000–32 000 pro Stunde). Die Kundenzahl hängt also am Bautempo des Spielers, und wer mehr annimmt, als er rechtzeitig bauen kann, zahlt dafür – so soll es sein.
- **Koop zu viert:** zwei Spieler am PC, zwei als Handy im Querformat (Touch, 863 × 360), auf einem echten Server-Prozess. Vier gleichzeitige Aktionen (Auftrag annehmen, bestellen, forschen, laufen) sehen alle nach 72 ms, der Stand ist auf allen vier Geräten gleich. Am Handy öffnet ein Fingertipp das Tablet. Ein Handy fällt raus und kommt mit demselben Code zurück. Das Handy hält im Raum 60 Bilder pro Sekunde, ohne Fehler.
- **Alle 72 Browser-Prüfungen grün:** Vier Prüfskripte suchten Elemente, die sich seither geändert hatten (ein zweiter Umschalter im Endlos-Dialog, Auftragsnummern, die 30er-Grenze der Liste). Sie sind angepasst. Auf dem letzten Stand (nach den Test- und Doku-Nachträgen) laufen alle 72 ohne Fehler und ohne Fehlermeldung im Browser.

### Spätes Spiel geprüft (9.6.2)

- **Geprüft:**
  - ein Endlos-Spiel des Bots über 70 Spieltage (alle Optionen, vier Standorte);
  - die Rechenzeit mit 522 Servern, abwechselnd gegen 8.4 gemessen;
  - Bildrate und Tablet im Browser, ebenfalls neben 8.4;
  - alle 73 Browser-Prüfungen und Koop zu viert.
- **Spielstand:** Er wächst mit dem Ausbau (80 KB an Tag 10, 173 KB an Tag 30) und bleibt dann bis Tag 70 bei rund 185 KB stehen. Es gibt kein Leck: Das meiste sind Server (95 KB), Verträge und Kabel. Ein voll bestückter Hauptsitz mit 522 Servern braucht 397 KB, sechs solche Spielstände passen in den Browserspeicher.
- **Zu viel gerechnet, behoben:**
  - **Tagesaufträge:** Sie prüften ihren Fortschritt bei jedem Rechenschritt. Mehrere neue Arten (Kerne, RAM, Disks, GPUs) zählen dabei über alle Server. Mit 522 Servern ging so rund ein Fünftel der Rechenzeit an die Tagesaufträge, ein Schritt war spürbar langsamer als in 8.4. Jetzt prüfen sie nur jeden vierten Schritt, also einmal pro Spielminute (eine Sekunde). Ein erfüllter Auftrag wird höchstens so viel später erkannt. Ein Schritt ist wieder gleich schnell wie in 8.4 (rund 2,8 ms).
  - **Herausforderungen:** Jede der 140 zählte bei jeder Prüfung für sich laufende Verträge, Server, GPUs und Speicher nach. Jetzt wird jede dieser Zahlen pro Prüfung nur einmal ermittelt, auch in der Liste im Tablet. Im grossen Spielstand sinkt ihr Anteil an der Rechenzeit von 18 % auf 7 %, ein Schritt dauert 1,65 statt 1,8 ms.
- **Bildrate und Tablet:**
  - Am PC 60 Bilder pro Sekunde, mit vierfach gebremster CPU 52.
  - In Handygrösse mit sechsfach gebremster CPU 45–51. Version 8.4 schafft auf derselben Maschine am selben Tag 44–45. Die 53 aus der Gesamtprüfung stammen von einem schnelleren Messtag.
  - Die Tablet-Seiten bauen sich gleich schnell oder schneller auf als in 8.4. Die Übersicht braucht gedrosselt 72–80 ms, in 8.4 waren es 90–146 ms.
- **Ein Test hält fest,** dass die Herausforderungen mit den gemeinsamen Zahlen dasselbe ergeben wie einzeln und dass ein erfüllter Tagesauftrag innerhalb einer Spielminute zählt (`shared/test/qa962.test.ts`).
- **Alle 73 Browser-Prüfungen grün,** ohne Fehlermeldung im Browser. Koop zu viert: Alle sehen die vier gleichzeitigen Aktionen nach 73 ms, der Stand ist überall gleich, und das Handy hält 60 Bilder pro Sekunde.

### Kündigungen und Schwierigkeit geprüft (9.9.1)

- **Anlass:** Im 40-Tage-Spiel der Runde 9.9 fiel der Ruf an Tag 10 von 47 auf 7. Das Spiel lief auf «Normal» (Stufe 2), nicht auf «Schwer».
- **Gemessen:** Der Bot spielte je 20 Tage auf «Normal» und «Schwer», mit zwei Seeds. Erfasst wurde jeder Einbruch von 20 oder mehr Ruf innerhalb von drei Spielstunden, jeweils mit seiner Ursache.
- **Meist lag es am Bot:**
  - Er nahm georedundante Aufträge an, gab ihnen aber nur einen Server. Ein solcher Kunde liefert höchstens 85 % Qualität. Sein Ausfallkonto wächst darum stetig, auch wenn der Server voll läuft, und nach einigen Stunden kündigt er.
  - So verlor der Bot 52 bis 66 Kunden in 20 Tagen und hatte 5 bis 6 Einbrüche.
  - Jetzt lässt er solche Aufträge aus, wie die GPU-Aufträge ohne GPU-Fähigkeit. Danach sind es noch 16 bis 22 verlorene Kunden und 1 bis 3 Einbrüche.
- **Was blieb, sind echte Ereignisse:** Nach einem DDoS-Angriff kündigten vier Kunden gleichzeitig, der Ruf fiel von 100 auf 51. «Schwer» hat ähnlich viele Einbrüche wie «Normal», dafür mehr Störungen und höhere Kosten, wie im Menü beschrieben.
- **Neu: Die Warnung sagt, wann ein Kunde kündigt.**
  - Bisher stand nur «SLA verletzt», ohne Hinweis, wie viel Zeit bleibt. Bei vollem Ausfall kündigt ein Kunde mit 99 % SLA nach rund 6 Minuten, einer mit 99,9 % schon nach gut einer Minute.
  - Jetzt steht in der Zeile zum Beispiel «– kündigt in 1:10». Das gilt auch für Aufträge ohne Server und für georedundante mit nur einem Standort.
  - Wer in weniger als 30 Sekunden kündigt, steht zuoberst. So sieht man es auch am Handy, wo nur drei Zeilen Platz haben.
- **Neu: Mehrere Kündigungen kurz hintereinander kosten weniger Ruf.**
  - Kündigen Kunden innerhalb einer Spielstunde nacheinander (meist wegen derselben Panne), kostet die zweite Kündigung die Hälfte, die dritte einen Drittel und so weiter.
  - Vertragsstrafe und verlorene Einnahmen bleiben gleich.
  - Der DDoS-Fall kostet so 31 statt 49 Ruf. Mit beidem hat der Bot auf «Normal» 0 bis 2 Einbrüche in 20 Tagen, auf «Schwer» je einen.
- **Karriere-Tempo danach** 14, 14, 15 und 16 Spieltage; «Vier Städte» schafft der Bot weiterhin.
- **Ein Test hält beides fest** (`shared/test/losses991.test.ts`).

### Qualitätsrunde: Fehler und Balance (12.8)

- **Anlass:** Vor weiteren Ideen sollte alles nochmals geprüft werden. Neue Inhalte gibt es in dieser Fassung keine.
- **Wie gesucht wurde:**
  - Ein Zufallsspieler (`shared/test/fuzz.ts`) drückt in acht Spielarten alles, was es gibt, mit bis zu drei Figuren, auch mit unsinnigen Werten. Nach jedem Schritt wird der Zustand geprüft: Zahlen, Verweise, Kabel, Plätze, Speichern und Laden. Über 2000 Spiele liefen ohne Absturz; ein kurzer Lauf ist jetzt fester Teil der Tests.
  - Ein «Affe» im Browser öffnete in zwölf Spielständen alle Fenster und drückte rund 25'000 Knöpfe, am PC und am Handy, in beiden Sprachen. Am bekannten Absturz von 12.4 geprüft, findet er solche Fehler.
  - Dazu kam eine Durchsicht aller Teile seit 12.0. Sie fand 26 Fehler, die kein Absturz sind und darum vorher nicht auffielen. Jeder Fehler der Spielregeln hat einen eigenen Test (`shared/test/qa128.test.ts`).
- **Geld:** Der Kredit im Endlos-Modus endete bei CHF 10'000. Eine einzige grosse Vertragsstrafe (bis CHF 90'000) führte so in eine Spirale: kein Geld für Ersatzteile, darum noch mehr Ausfälle.
  - Die Bank gibt jetzt so viel, wie die Kunden an einem Tag zahlen.
  - Geliehenes Geld zählt nicht für Ziele, Herausforderungen und Abzeichen.
- **Ruf und Kunden nach einer Panne:**
  - Bisher sank der Ruf noch tagelang weiter, obwohl alles wieder lief, und die Kunden zahlten so lange nur die Hälfte. Nach dem ersten Stromausfall waren das im Endlos-Modus rund zwei Spieltage mit halben Einnahmen und Ruf 0.
  - Jetzt sinkt der Ruf nur, solange jemand wirklich schlecht bedient wird. Ein verärgerter Kunde beruhigt sich nach rund einem halben Tag. Trifft eine Panne viele Kunden, kostet jeder weitere weniger Ruf (wie bei den Kündigungen seit 9.9.1).
  - Der allererste Stromausfall ohne USV dauert nur 35 bis 50 statt bis zu 165 Minuten (nicht auf «Schwer»).
  - Gemessen über die ersten zwölf Tage: Die Kunden zahlten vorher 12 und 13 % der Zeit nur den halben Preis (zwei Spiele), jetzt 2 bis 3 % (vier Spiele). Die Karriere dauert unverändert 13 bis 16 Spieltage.
- **Szenario «Handelsreise»:** Ziel CHF 5'000 statt 12'000. Ein Bot, der alle 150 bis 320 Minuten einen Server an Bord baut, kam auf 2900 bis 8300.
- **Sturmwache:** Wer alle Kunden kündigte, konnte nicht verlieren und hätte die Bestenliste angeführt. Kündigen geht dort nicht mehr, und ohne Kunden schwindet das Vertrauen. Eine grössere USV liess sich kaufen, brachte aber nichts; sie steht nicht mehr zum Verkauf.
- **Kundeneinsätze:** Wer das Auftragsfenster mit X schloss, startete die Uhr nie und bekam drei Sterne geschenkt oder kam nicht ans Ende. Die Uhr läuft jetzt ab dem Schliessen, spätestens ab dem ersten Handgriff. Abgelehnte Befehle sagen auch dort, warum. Im Koop klingelt das Telefon nicht mehr, weil dort niemand abnehmen kann.
- **Katastrophennacht:** Gezählt werden alle Kunden, die beim Annehmen online waren (vorher half es, sie kurz vor acht abzuhängen). Der KI-Campus mit eigener USV verfälscht die Warnung nicht mehr. Der Mond und ein Schiff auf See bleiben verschont. Der letzte Stromausfall endet auf jeder Stufe mit dem Sturm. Mit Generator schlägt niemand mehr Alarm.
- **Mond:** Teile, die oben niemand einbauen kann, fliegen zurück; Quantencomputer sind dort nicht erlaubt (ältere Spielstände bekommen beides zurück). Tagsüber schaltet der Bordrechner Server nur zu, wenn die Batterie bis Sonnenuntergang reicht, statt sie endlos ein- und auszuschalten.
- **Schiff:** Mit Autopilot bleibt es im Hafen, solange eine Katastrophennacht angenommen ist, und Begegnungen gibt es dann wirklich keine. Einbrecher kommen nicht mit auf See.
- **Koop-Aufträge:** Wartezeit, weil jemand weg ist, zählt nicht mehr zur Zeit.
- **Bedienung:**
  - Im Shop bleiben Warenkorb und «Bestellen» im Bild (das Layout dafür griff nie), und der automatische Nachschub ist eingeklappt.
  - Ein Ersatzteil in der Hand geht am Rack zu dem Server, zu dem es passt; das Rack lässt sich trotzdem öffnen.
  - Eine Warnung verschwindet, sobald man die Ursache behoben hat.
  - Abzeichen, Figur, Rückblick, Teilen und Barrierefreiheit halten die Zeit an, wie das Pausenmenü.
  - Das Tablet zeigt nach einer Reise wieder den Standort, an dem man steht.
  - «Weiterspielen» führt nicht mehr in eine beendete Sturmwache, und jedes Spiel hat sein eigenes Protokoll.
  - Kunden auf dem Mond und passende Kunden im Hafen zeigen ihren Zuschlag.
  - Türschilder haben Umlaute, Pfeile am Bildrand liegen nicht mehr hinter den Zielen, und die Rätsel-Box geht nach dem Lösen weg.
- **Spielstand:** Version 40. Protokoll 85.

### Testbericht (12.9)

- **Anlass:** Das Spiel ist inhaltlich voll, aber fast alles wurde nur mit automatischen Spielern geprüft. Was echte Leute verstehen, wo sie hängen bleiben und wo sie aufhören, war nicht bekannt.
- **Was er ist:** Ein Text, den man im Pausenmenü oder in den Einstellungen öffnet, kopiert und selbst weitergibt. Darin stehen:
  - drei Fragen in eigenen Worten: Möchtest du weiterspielen (1 bis 5), was hat Spass gemacht, was war unklar oder hat genervt;
  - was nach wie viel Spielzeit zum ersten Mal erreicht wurde, und wo am längsten nichts Neues kam;
  - wo die Zeit hinging: unterwegs, wartend, vor dem Rack und in jedem Fenster, beim Tablet nach Seite;
  - welche Befehle abgelehnt wurden und welche Pannen es gab, je mit Anzahl;
  - die letzten sechs Besuche mit Spielstand und dem Ort, an dem sie endeten;
  - Gerät, ruckelnde Bilder und Fehlermeldungen des Programms.
- **Nichts wird verschickt.** Der Bericht wird nur auf dem Gerät gezählt und wie die Spielstände gespeichert (auf Toki folgt dieser Speicher der angemeldeten Person auf andere Geräte). Eine automatische Auswertung wäre bequemer, bräuchte aber einen Speicher auf dem Server und die Zustimmung der Spielenden.
- **Keine Namen:** Spielername, Firmenname, Kundennamen und Raumcodes kommen nicht vor. Das Fenster zeigt den ganzen Text, bevor man ihn kopiert.
- **Ältere Spielstände** gelten nicht als schneller Fortschritt: Was beim ersten Zählen schon erreicht war, steht als «schon vor der Zählung» da.
- **«Neu zählen»** löscht alles, damit die nächste Person am selben Gerät von vorn beginnt.
- **Kein Hinweis im Spiel:** Der Knopf drängt sich nicht auf. Wer Leute zum Testen einlädt, sagt ihnen, wo er ist (README, «Mit Freunden testen»).
- Tests: `test/report.test.ts`.

### Ruhe-Runde (13.4)

- **Anlass:** Mit der Geschichte (13.1) und dem Team (13.3) kamen Szenen aus zwei Quellen dazu, neben Karten, Hinweisen,
  Erfolgen und Abzeichen. Jedes für sich ist selten, zusammen war nie gemessen worden, wie dicht es wird.
- **Gemessen im echten Spiel:** Der Test-Bot spielte sechs Partien im Browser (26 Stunden Spielzeit im Zeitraffer), jede
  Unterbrechung wurde mit Uhrzeit notiert. Ergebnis vorher: 63 Meldungen pro Stunde auf dem Schirm, bis zu 17 Dinge
  in einer Minute, beim Stufenaufstieg Meldung, Hinweis, Szene und Abzeichen in derselben Sekunde.
- **Ein Taktgeber** (`client/src/pace.ts`) für alles, was Aufmerksamkeit verlangt: Szenen, Entscheidungskarten und
  Hinweise halten mindestens 45 Sekunden Abstand, Szenen der Karriere 90 Sekunden, Szenen des Teams vier Minuten.
  Am Rack und solange etwas beide Hände braucht (Stromausfall, Einbruch, kaputte Klimaanlage) kommt nichts Neues. Eine
  Hitzewelle oder ein abgefangener Angriff hält dagegen nichts auf, das kann Stunden dauern. Eine fällige Szene geht
  vor, dann die Karte, der Hinweis sammelt so lange weiter. Telefon und Sturmwarnung warten nicht, denn sie laufen ab,
  und wer jemanden einstellt, bekommt die Vorstellung gleich danach.
- **Gute Nachrichten teilen sich eine Meldung:** Was innerhalb von fünf Sekunden kommt, wird eine Zeile mehr statt einer
  Meldung mehr. Warnungen bleiben immer einzeln.
- **Nicht zweimal dasselbe:** Was eine Karte oder ein Hinweis schon sagt, steht nur noch im Protokoll (eigene
  Entscheidung, Sturmwarnung, neue Konkurrenz, neue Tagesaufträge). Im Koop erfahren die anderen weiterhin, was
  entschieden wurde.
- **Gewohntes wird leiser:** Ab acht Kunden stehen Lieferungen, einzelne Tagesaufträge und fertige RAID-Verbunde nur noch im
  Protokoll. Ein neuer Tagesrekord springt nur auf, wenn er deutlich besser ist als der letzte gezeigte.
- **Neue Konkurrenz** wird erst sechs Spielstunden nach ihrem Auftritt gemessen. Vorher hiess es im selben Moment
  «Neue Konkurrenz» und «überholt».
- **Wer Karten liegen lässt, bekommt weniger:** Nach jeder unbeantworteten Karte dauert es länger bis zur nächsten, bis man
  wieder eine beantwortet.
- **Ergebnis** (dieselben sechs Partien noch einmal): 38 statt 63 Meldungen pro Stunde (−39 %), höchstens 7 statt 17 Dinge
  in einer Minute, und nur noch 7 statt 45 Mal kamen zwei Fenster, Karten oder Hinweise weniger als 30 Sekunden
  auseinander. In allen sieben Fällen war es das Telefon oder die Sturmwarnung.
- **Gleich geblieben** ist die Zahl der Szenen, Karten und Hinweise (rund 11 pro Stunde): Sie sind Inhalt und kommen jetzt
  verteilt. Weniger davon bekommt, wer Karten liegen lässt oder die Szenen in den Einstellungen ausschaltet.

### Nur die gewählte Sprache laden (13.42)

- **Schneller da:** Deutsch und Englisch zusammen waren gut 40 % des Spiels. Jetzt lädt der Start nur die Sprache, die jemand braucht. Das
  sind gepackt 670 statt 820 KB.
- **Umschalten wie bisher:** Die andere Sprache kommt beim ersten Wechsel dazu. Klappt das ohne Verbindung nicht, bleibt die alte, und
  eine Meldung sagt es.
- **Nie ohne Wörter:** Bis eine Sprache da ist, spricht das Spiel in der anderen. Ein Test prüft, dass beide dieselben Schlüssel kennen.
