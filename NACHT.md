# Nachtschicht

Branch: `nacht/neuer-inhalt`, abgezweigt von `main` bei 13.4 (253fa69). Auf `main`, `backup` und `legacy` wurde nichts
geändert, veröffentlicht wurde nichts. Ein Push auf diesen Branch löst weder Toki noch Render aus (beide hören nur auf
`main`).

## Ideenliste

Sortiert nach Nutzen für die Spielerinnen und Spieler.

1. ~~Einrichten~~ (erledigt)
2. ~~Duell~~ (erledigt)
3. ~~Fotomodus~~ (erledigt)
4. ~~Die Serverpost~~ (erledigt)
5. ~~Fundstücke~~ (erledigt)
6. ~~Live-Auktion~~ (erledigt)
7. ~~Hacker-Abwehr~~ (erledigt als «Firewall-Dienst»)
8. ~~Zeitreise 1986~~ (erledigt)
9. ~~Musik für die Zeitreise~~ (erledigt, dazu Firewall, Auktion und Spielautomat)
10. ~~Einsatz des Tages~~ (erledigt)
11. ~~Gerät 0~~ (erledigt)
12. ~~Nach dem Abspann~~ (erledigt)
13. ~~Zeitreise 2040~~ (erledigt)
14. ~~Werkstatt für Kundeneinsätze~~ (erledigt)
15. ~~Eigene Servermarke~~ (erledigt)
16. ~~Szenen zu zweit~~ (erledigt)
17. ~~Technik-Quiz mit Ruth~~ (erledigt)
18. ~~Feierabend~~ (erledigt)
19. ~~Geister in der Zeitreise~~ (erledigt)
20. **Handgriffe:** Kleine freiwillige Geschicklichkeitsspiele beim Bauen (Wärmeleitpaste, Kabel crimpen).
21. ~~Kabelsalat-Meisterschaft~~ (erledigt)
22. ~~Fernwartung~~ (erledigt)
23. ~~Jahresrückblick~~ (erledigt, als Chronik mit einer Seite pro Jahreszeit)
24. ~~Kalendertürchen~~ (erledigt)
25. ~~Nachbarschaft~~ (erledigt, ist Teil der Stadt)
26. ~~Werkzeugkasten~~ (erledigt, als Schnellsuche)
27. **Funkgerät:** Beim Bauen und Reparieren gibt das Team kurze, trockene Kommentare zu dem, was gerade geschieht.
28. ~~Stadtplan~~ (erledigt)
29. ~~Fünfzig Hertz~~ (erledigt)
30. ~~Hotline~~ (erledigt)
31. **Rundgang:** Das eigene Rechenzentrum als kurze Führung mit Texten für Freunde, als Link oder Code zum Ansehen.
32. ~~Wetterstation~~ (erledigt)
33. **Briefkasten:** Post von Leuten aus der Geschichte und aus der Stadt, die auf das reagiert, was man getan hat. (Zurückgestellt:
    Szenen, Zeitung, Stadt und Chronik erzählen schon genug, noch mehr Post wäre eher zu viel.)
34. **Trainingsraum:** Jede schnelle Runde einmal in Zeitlupe mit Erklärungen, für alle, die noch nie eine gespielt haben.
35. ~~Pokale im Büro~~ (erledigt)
36. ~~Leitstand-Wand~~ (erledigt, zusammen mit sieben weiteren Anzeigen)
37. ~~Probezeit~~ (erledigt als «Schnuppertag»)
38. ~~Kochbuch der Pannen~~ (erledigt)
39. ~~Lieferkette~~ (erledigt als «Container aus Übersee»)
44. ~~Reparaturanleitung~~ (erledigt als «Aufgeschraubt»)
45. **Baustellen-Radio:** Eigene Durchsagen und kleine Radiosendungen, die zum Geschehen im Rechenzentrum passen.
46. ~~Datenreise~~ (erledigt)
40. ~~Museum~~ (erledigt)
42. ~~Nachtschicht~~ (erledigt als «Nachtrunde»)
43. **Trikots und Teams:** Ein Wettbewerb unter den Standorten: Welcher hat die Woche mit der besten Effizienz?
41. **Stromnetz zu zweit:** Fünfzig Hertz im Koop, eine Person am Pumpspeicher, die andere an Batterie und Rechenzentrum.

## Erledigt

1. **Einrichten (13.5):** 38 Möbel, Pflanzen, Lampen, Poster und Spielsachen, frei aufzustellen, viele zu benutzen.
   Zu finden im Tablet unter «Firma → Einrichten». Geprüft: 651 Tests, Browser auf PC und Handy, Koop zu zweit,
   192 Zufallspartien.
2. **Spielautomat (13.6):** Der Automat aus «Einrichten» hat drei echte Spiele: Kabelsalat, Firewall und Rackturm, mit
   Rekordliste (auch im Koop) und zwei Abzeichen. Geprüft mit Automaten-Spielern, auf PC und Handy.
3. **Duell (13.7):** Zeitreise gegeneinander, zu finden unter «Schnelle Runden → Zeitreise → Duell». Gegen Kim, Valeria
   oder Kolb, zu zweit an einer Tastatur oder online mit Code. Geprüft mit zwei Browsern (PC und Handy) am lokalen
   Server, auch mit abgerissener Verbindung, Revanche und Aufgeben.
4. **Fotomodus (13.8):** Taste K oder Pausemenü. Formate, Licht, Filter, fünf Rahmen, Posen, Sprechblasen, Gruppenfoto mit
   Team und Katze, Album mit 30 Fotos. Geprüft auf PC und Handy, auch die gespeicherte Datei.
5. **Die Serverpost (13.9):** Zeitung alle zwei Spieltage im Tablet unter «Firma → Serverpost», mit echten Ereignissen aus
   dem Spiel, Foto, Kleinanzeigen, Horoskop und Leserbriefen. Eine von drei Geschichten darf man auf die Titelseite setzen.

   **Runde nach fünf Features:** volle Regression (105 Browser-Prüfungen), alle Koop-Prüfungen mit neuem Protokoll,
   Zufallsklicker auf allen neuen Bildschirmen (knapp 10’000 Schritte), 283 Zufallspartien, Zeiten auf einem
   gebremsten Handy (Bild 5 ms mit vollem Raum, Fotomodus und Duell flüssig). Gefunden und behoben: ein Foto mit
   zwei Katzen, verlorene Nachrichten im Duell.
6. **Fundstücke (13.10):** 24 Dinge von der Morsetaste bis zur Holzmaus glitzern nacheinander in den Räumen. Jedes hat ein
   Bild, eine wahre Geschichte und eine Erinnerung von Ruth. Sammlung unter «Ziele → Fundstücke», dazu eine Vitrine.
7. **Live-Auktion (13.11):** Alle paar Tage im Shop. Fünf Lose, drei von sechs Mitbietenden mit eigenen Gewohnheiten,
   Sprünge als Bluff, Hinweise von Nina, Kisten ohne Etikett. Mit 350 simulierten Auktionen ausbalanciert.
8. **Firewall-Dienst (13.12):** Neuer Reiter bei den schnellen Runden. Datenpakete nach Regeln hereinlassen oder sperren,
   fünf Schichten mit Sternen, dazu ein Dauerdienst. Mit 750 simulierten Schichten ausbalanciert.
9. **Zeitreise 1986 (13.13):** Viertes Kapitel. Ruth betreibt mit 16 eine Mailbox: vier Modems, ein Laufwerk und Hedi, die
   telefonieren will. Auch im Duell spielbar.
10. **Musik mit Stil (13.14):** Sieben Stücke aus Code: Orgel-Bossa 1970, Synthpop 1986, Eurodance 1999, Indie-Pop 2007,
    dazu Firewall, Auktion und Spielautomat. Auf gleiche Lautstärke gebracht. Ich konnte sie nur messen, nicht hören:
    Bitte hör einmal hinein.

    **Zweite Runde nach zehn Features:** volle Regression (109 Browser-Prüfungen), alle elf Koop-Prüfungen, Zufallsklicker auf
    neun Bildschirmen (über 14’000 Schritte, kein Fund). Unterbrechungen gemessen: 35 Meldungen pro Stunde, vor der Nacht
    waren es 38.
11. **Einsatz des Tages (13.15):** Jeden Tag derselbe Kundeneinsatz für alle, ganz oben bei den Kundeneinsätzen. Tagesliste auf
    Toki nach Zeit, dazu eine Serie für Tage in Folge.
12. **Die Katze (13.16):** Streicheln, Name und Fell wählen, Vertrauen in fünf Stufen. Sie schläft in Korb, Karton und auf
    warmen Racks, bringt Geschenke, läuft einem nach und setzt sich vor Racks mit einem Defekt.
13. **Das zweite Buch und ein Abspann (13.17):** Nach der Karriere rollt ein Abspann mit Fotos und Zahlen aus dem eigenen Spiel.
    Danach kauft Kolb das Haus mit dem Abstellraum, und die Stadt stimmt ab. Sieben Kapitel, Tag der offenen Tür, ein Einsatz
    in der Turnhalle, vier Entscheidungen, am Ende gibst du den Schlüssel weiter. Zum Ausprobieren braucht es eine
    abgeschlossene Karriere.
14. **Zeitreise 2040 (13.18):** Fünftes Kapitel. Noa fliegt eine Drohne und schickt drei höfliche Roboter los (Bitte, Danke
    und Gern). Die künstliche Intelligenz Orakel meldet Temperaturen, und man muss nachsehen, ob sie stimmen. Auch im Duell.
15. **Einsatz-Werkstatt (13.19):** Eigene Kundeneinsätze bauen (Haus, Name, Text, Grösse, 19 Arten von Pannen je Server, Rack
    oder Raum), selbst lösen und als Code oder auf Toki weitergeben. Wer den Code bekommt, spielt gegen deine Zeit. Zu finden
    unter «Schnelle Runden → Kundeneinsätze».

    **Dritte Runde nach fünfzehn Features:** volle Regression (112 Browser-Prüfungen), alle zwölf Koop-Prüfungen samt zweitem
    Buch, Zufallsklicker auf Katze, Abspann, Werkstatt, zweitem Buch und Zeitreise (gut 8600 Schritte), 135 Zufallspartien und
    Zeiten auf einem gebremsten Handy. Kein Fehler im Spiel gefunden. Eine Prüfung (Spielautomat) fällt manchmal durch, weil ihr
    gespielter Lauf zufällig zu wenig Punkte macht. Das liegt am Test, nicht am Automaten.
16. **Eigene Servermarke (13.20):** Im Tablet unter «Firma → Firma». Modell am Zeichenbrett entwerfen (Teile, acht Fronten,
    Farbe, Lämpchen, Name, Preis), Noten der Serverpost, vier Arten von Kundschaft, Neuauflagen und Grossaufträge.
    Nötig: Forschung «Apex-Plattform» und 15 gebaute Server, in der Karriere ab Stufe 12.
17. **Feierabend (13.21):** Im Pausemenü. Die Kamera wandert durchs eigene Rechenzentrum, gesehen durch ein Fenster mit Regen,
    Schnee, Sommerabend oder Kaminfeuer. Geräusche zum Mischen, Musik, ein Timer für Arbeit oder Nickerchen, und die Katze
    schläft auf dem Fensterbrett.
18. **Kabelsalat (13.22):** Neuer Reiter bei den schnellen Runden. Stecker auseinanderziehen, bis sich kein Kabel mehr kreuzt.
    24 Knoten von 6 bis 28 Steckern, teils mit festgeschraubten, dazu jeden Tag einer für alle. Ohne Uhr, mit Tipps, die
    immer zum Ziel führen.
19. **Fernwartung (13.23):** Unter «Knobeln», neben dem Kabelsalat. Zehn Aufträge an einer kleinen Kommandozeile mit 18 echten
    Befehlen (ping, ssh, df, rm, systemctl, top, kill, ufw …). Jede Antwort wird in einem Satz erklärt. Am Handy tippt man
    die Befehle zusammen, am PC kann man schreiben.
20. **Szenen zu zweit (13.24):** Acht Szenen, in denen Mara, Luca, Nina und Jonas miteinander reden, fünf davon mit einer
    Entscheidung. Sie kommen, wenn beide angestellt sind und sich eingearbeitet haben, höchstens alle knapp zwei Spieltage.
    Im Büro stehen Leute jetzt auch zusammen an der Kaffeemaschine und plaudern.

    **Vierte Runde nach zwanzig Features:** volle Regression (120 Browser-Prüfungen), alle 13 Koop-Prüfungen, 143 Zufallsspiele
    und rund 5700 Zufallsklicks auf Marke, Feierabend, Kabelsalat und Fernwartung. Gefunden und behoben: ein Satz in der
    Zeitreise 2040, der nach einer Reparatur einen Kunden nannte, den es dort nicht gibt. An Heiligabend ging in den Prüfungen
    das Weihnachtspaket auf, wie es soll. Sie laufen darum jetzt mit einem gewöhnlichen Datum.

21. **Geister (13.25):** Die beste Runde jedes Zeitreise-Kapitels bleibt als Geist. Man kann gegen sie antreten oder sie als
    Code verschicken (etwa 300 Zeichen), dann spielt jemand anderes gegen dich, auch wenn du schläfst. Zu finden unter
    «Zeitreise → Duell».
22. **Feste (13.26):** An neun echten Feiertagen (Silvester, Pi-Tag, 1. April, Ostern, Tag der Systemadministration,
    1. August, Halloween, Samichlaus, Weihnachten) bringt jemand ein Paket mit einem neuen Möbelstück und einer wahren
    Geschichte. Das Team trägt passende Mützen, in den Fenstern gibt es Feuerwerk, Sterne oder Ostereier. Verpassen kann
    man nichts: Alle neun Stücke stehen das ganze Jahr im Katalog.
23. **Ruths Quizabend (13.27):** Dritter Reiter unter «Knobeln». 110 Fragen aus der echten Technik in fünf Arten (Auswahl,
    stimmt oder nicht, Reihenfolge, Schätzen, Bilder). Jede richtige Antwort bringt einen Server ins Rack, jede falsche
    kostet eine von drei Sicherungen. Drei Joker, Erklärung nach jeder Frage, allein oder zu zweit an einem Gerät.
24. **Die Stadt (13.28):** Im Tablet unter «Aufträge → Kunden». Jeder Vertrag ist ein Haus, die Fenster leuchten, solange der
    Dienst läuft. Tag und Nacht, vier Jahreszeiten, Sturm, Verkehr, und unter der Strasse sieht man die Glasfaser. Etwa einmal
    am Spieltag winkt jemand und hat Kuchen, ein Trinkgeld oder ein gutes Wort. Ein Knopf springt zur nächsten Störung.
25. **Fünfzig Hertz (13.29):** Neue schnelle Runde unter «Schichten → Stromnetz». Mit Pumpspeicherwerk und Batterie die
    Frequenz bei 50 Hertz halten. Sechs Tage vom ruhigen Dienstag bis zur langen Nacht, mit Halbzeit-Tee, Wolken, Sturm und
    gerissener Leitung, dazu eine freie Schicht, die jedes Mal anders ist.

    **Fünfte Runde nach fünfundzwanzig Features:** volle Regression (122 Browser-Prüfungen) ohne einen Ausfall, 13 Koop-Prüfungen
    samt Stadt und Festen, 254 Zufallsspiele mit den neuen Befehlen, rund 6000 Zufallsklicks auf Quiz, Stadt, Stromnetz und
    Feste. Auf einem sechsfach gebremsten Handy bleiben alle neuen Bildschirme bei 60 Bildern pro Sekunde. Nichts zu beheben.

26. **Hotline (13.30):** Dritte Schicht neben Firewall und Stromnetz. Sechs Leute rufen an und beschreiben ihr Problem in
    eigenen Worten. Fünf Fragen stehen zur Wahl, vier Ratschläge, und jede Frage kostet Geduld. 24 Fälle mit Merksatz, die
    Gesichter entstehen bei jedem Anruf neu.
27. **Chronik (13.31):** Im Tablet unter «Firma → Firma». Ein Buch, das sich selbst schreibt: Meilensteine mit Datum,
    Randnotizen vom Team, und zu jeder Jahreszeit eine Seite mit Bild der Stadt und Zahlen. Als Text kopierbar. Ältere
    Spielstände bekommen eine Seite «Was davor war».
28. **Schnellsuche (13.32):** Taste L, Strg+K, die Lupe oben im Tablet oder das Pausemenü. Findet Seiten, Fenster, Teile,
    Kunden, Server, Forschung, Möbel, Herausforderungen, Lexikon und Einstellungen und springt an die richtige Stelle, auch
    mit Tippfehlern. Solange nichts getippt ist, zeigt sie vier Dinge, die man vielleicht noch nicht kennt.
29. **Dreikampf des Tages (13.33):** Unter «Schnelle Runden → Heute». Jeden Tag drei Runden, für alle gleich: eine für den Kopf
    (Quiz, Hotline oder Kabelsalat), eine Schicht (Firewall oder Stromnetz) und ein Automatenspiel. 300 Punkte, Medaillen,
    Tage in Folge, und das Ergebnis lässt sich als Text mit bunten Kästchen verschicken.
30. **Pokale (13.34):** Zwölf Stücke, die man in den schnellen Runden gewinnt und in jedem eigenen Rechenzentrum aufstellen kann:
    ein goldenes Telefon für die Hotline, eine Sanduhr für die Zeitreise, Kolbs Krawatte für den Sieg im Duell. Im Katalog
    unter «Pokale», was noch fehlt, steht dort als Schatten mit Hinweis.

    **Sechste Runde nach dreissig Features:** volle Regression, 13 Koop-Prüfungen samt Chronik und Pokalen, 223 Zufallsspiele
    mit den neuen Befehlen und rund 5200 Zufallsklicks auf Hotline, Chronik, Suche und Dreikampf. Im Spiel war nichts zu
    beheben, nur zwei Prüfungen mussten mitwachsen (andere Zahl von Möbeln, neuer Knopf).

31. **Lebendige Anzeigen (13.35):** Acht neue Stücke fürs Büro, die den echten Zustand zeigen: Leitstand-Wand mit drei
    Bildschirmen, Weltkarte mit euren Standorten, Laufschrift mit eigenem Text, «Tage ohne Panne», Oszilloskop,
    Stimmungslampe, Ameisenfarm (eine Ameise pro zufriedenem Kunden) und Geldbaum. Im Katalog unter «Anzeigen».
32. **Was ist neu? (13.36):** Unten im Hauptmenü. 24 Karten mit Bild, zwei Sätzen und einem Knopf, der gleich hinführt. Wer schon
    gespielt hat, sieht eine Zahl, solange etwas ungelesen ist. Es springt nie etwas von selbst auf. Ein guter Ort, um am Morgen
    durchzuschauen, was in der Nacht dazugekommen ist.
33. **Szenario-Werkstatt (13.37):** Unter «Szenarien» eigene Szenarien bauen: 16 Ziele, Frist, Startgeld, Jahreszeit, Störungen,
    Kundschaft und bis zu drei von elf Sonderregeln (Kein Anbau, Null Toleranz, Nur normale Post und so weiter). Weitergeben als
    Code oder über Toki, mit der Zeit, die zu schlagen ist. Die geschätzte Schwierigkeit beruht auf 60 gemessenen Partien des Testbots.
34. **Kochbuch der Pannen (13.38):** Schnelle Runden → Knobeln → Pannen. Zehn echte Ausfälle von 1980 bis 2024, vom Eichhörnchen
    an der Börse bis zum blauen Freitag. Jeder Fall hat ein eigenes Bild, das sich mit den Entscheidungen verändert, drei
    Entscheidungen mit Folgen und am Schluss die wahre Geschichte. Firmen werden beschrieben, nicht genannt.
35. **Wetterstation (13.39):** Tablet → Ausbau → Energie. Heute und drei Tage voraus mit Bild, Temperatur, Sonne, Wind, Kühlstrom und
    eigenem Strom, dazu höchstens drei Hinweise (knappe Kühlung, Windtag, trübe Tage, Wechsel der Jahreszeit). Was für morgen
    angesagt ist, trifft ein. Dazu ein Wetterhäuschen fürs Büro, das auf seine Art dasselbe sagt.

    **Siebte Runde nach fünfunddreissig Features:** volle Regression mit 132 Prüfungen, 14 Koop-Prüfungen (neu: eigenes Szenario als
    Raum, Laufschrift und Wetter zu zweit), 234 Zufallsspiele mit eigenen Szenarien und rund 13 000 Zufallsklicks auf die neuen
    Seiten. Am Spiel war nichts zu beheben. Eine Prüfung der Feste war selbst ungenau und ist korrigiert. Auf einem sechsmal
    gebremsten Handy brauchen die schnellen Runden, das Büro und die Stadt 17 bis 19 Millisekunden pro Bild.

36. **Schnuppertag (13.40):** Alle paar Tage steht jemand aus der Schule beim Eingang. Wer Ja sagt, wird einen halben Spieltag lang
    begleitet und nach dem gefragt, was man gerade tut: 28 Fragen, je eine gute, eine kurze und eine lustige Antwort. Zum Abschied
    gibt es einen Brief und eine Filzstift-Zeichnung fürs Büro, im Album steht später, was aus den Leuten wurde. Nach drei
    gelungenen Tagen kommt jemand in die Lehre (Arbeiten an Servern 5 % schneller). Nichts springt auf, abschaltbar.
37. **Hausmuseum (13.41):** Tablet → Ziele → Fundstücke, ab fünf Ausstellungsstücken. Ein Saal mit zehn Plätzen für Fundstücke,
    Pokale, Schnuppertag-Zeichnungen, Gestein von den Aussenposten und Firmengeschichte. Was neben was steht, zählt: Themen
    zusammen, alt vor neu, Glanzstücke ins Rampenlicht. Es kommen Gäste, zahlen Eintritt und schreiben ins Gästebuch.

    **Zwischendurch (13.42):** Der Start lädt nur noch die gewählte Sprache, gepackt 670 statt 820 KB.

38. **Nachtrunde (13.43):** Pausemenü, ab 20 Uhr Spielzeit. Licht aus, Taschenlampe an: Der Lichtkegel folgt Maus oder Blickrichtung,
    Wände werfen Schatten, laufende Racks glimmen. Fünf von 28 kleinen Begegnungen warten jede Nacht, manche erst mit den richtigen
    Leuten, Räumen oder Möbeln. Dazu ein Nachtbuch. Zum Schluss eine kleine Zulage und ein ruhigerer Morgen.
39. **Container aus Übersee (13.44):** Im Laden, ab zehn gebauten Servern. Viele Teile auf einmal, 20 % unter Listenpreis, drei bis
    vier Spieltage unterwegs auf echten Seewegen (Suez, Kap, Panama). Die Karte zeigt das Schiff, und Kapitänin Dahl ruft höchstens
    zweimal an: zwölf Zwischenfälle vom Kanalstau bis zu dreihundert Badeenten. Wer nicht antwortet, bekommt die geduldige Wahl.
40. **Aufgeschraubt (13.45):** Schnelle Runden → Schichten. Sechs geöffnete Geräte (Festplatte, Netzteil, SSD, Grafikkarte, Mainboard,
    Switch) mit 24 echten Fehlern. Aus dem Symptom, mit Lupe, Messgerät und Wärmebild findet man die Ursache, danach erklärt ein Tipp,
    was dahintersteckt. Im Spiel landen ausgebaute Teile in einer Kiste, und jede geglückte Reparatur bringt daraus CHF 70.
41. **Datenreise (13.46):** Schnelle Runden → Knobeln, und auf jeder Vertragskarte «Einer Anfrage folgen». Elf Stationen vom Fingertipp
    bis zur Festplatte, mit echten Zeiten und Zeitlupe. Dazu die Tempo-Werkstatt: acht Fälle, in denen man das Geld am richtigen Ort
    ausgeben muss.

**Achte Runde (nach 40):** Regression mit 13.45: 138 von 138 Prüfungen grün. Zufallstests über vier Spielarten: 206 Partien, keine
Fehler. Klick-Affe auf den fünf neuen Bildschirmen sauber. Nach dem «STOPP» auf Leons Wunsch nachgeholt, mit 13.46: 16 Koop-Prüfungen grün
(eine neue für Container, Teilekiste, Museum, Nachtrunde und Datenreise) und die Messung auf dem sechsfach gebremsten Handy. Behoben:
- Im Koop las man nach einer Antwort an die Kapitänin das Ergebnis des vorherigen Zwischenfalls.
- Die Stadt war mit 60 Kundschaften auf schwachen Handys zäh. Berge und hintere Häuser liegen jetzt auf einer eigenen Ebene (rund 25
  statt 36 bis 54 ms pro Bild).

Danach die volle Regression mit dem Endstand: 139 von 139 grün. Spielstände der vorigen Live-Version (13.4) laden verlustfrei. Am
25.12.2026 auf Leons Wunsch auf `main` gebracht und veröffentlicht. Der Stand davor liegt auf `backup`.

## Fragen an Leon

1. **Wie stark soll Gemütlichkeit wirken?** Angenommen: wenig (ein gemütliches Büro hebt die Ziellaune des Teams um
   höchstens 10, dazu einmalig bis zu 20 Ruf). Ändern: `COSY_MOOD` in `shared/src/furn.ts`, `COSY_REP` in
   `shared/src/sim.ts`.
2. **Duell online braucht den neuen Server.** Client und Server müssen zusammen veröffentlicht werden (Protokoll 89). **Erledigt:**
   Beides ging am 25.12.2026 zusammen live.
3. **Wie oft soll die Serverpost erscheinen?** Geplant war einmal pro Saison, das wären aber 2,4 Stunden Spielzeit. Angenommen:
   alle zwei Spieltage (48 Minuten). Ändern: `PAPER_DAYS` in `shared/src/paper.ts`.
4. **Zwei neue Toki-Bestenlisten («Firewall-Dienst» und «Einsatz des Tages»)?** Angenommen: ja, damit sind es acht von
   höchstens zehn. Sie entstehen erst beim Veröffentlichen. Wenn du eine nicht willst, nimm ihren Eintrag aus `toki.json` und
   die Konstante `BOARD_GATE` oder `BOARD_CALL` aus `client/src/scores.ts` heraus.
5. **Gefallen dir die neuen Musikstücke und die Geräusche im Feierabend?** Ich kann nicht hören, nur messen (Tonart, Takt, Lautstärke). Klingt eines
   schlecht, reicht es, sein `music.play(...)` im passenden Fenster zu entfernen, dann läuft die ruhige Musik weiter.

6. **Soll der Dreikampf eine Toki-Bestenliste bekommen?** Angenommen: vorerst nein. Man schickt sich das Ergebnis als Text mit
   Kästchen, das braucht keinen Server. Es wäre die neunte von zehn erlaubten Listen, einfach nachzurüsten.

## Probleme

Noch keine.
