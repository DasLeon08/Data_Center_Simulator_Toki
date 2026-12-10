// Deutsch. Schlüssel mit Präfix: r. = Ablehnung, t. = Meldung der Simulation, i. = Störung, al. = Alarm im HUD.
export const de: Record<string, string> = {
  // Räume
  'room.closet': 'Abstellraum', 'room.roomA': 'Serverraum A', 'room.roomB': 'Serverraum B', 'room.hall': 'Halle',
  // Dienste, Systeme, RAID
  'svc.web': 'Webserver', 'svc.db': 'Datenbank', 'svc.storage': 'Storage', 'svc.backup': 'Backup', 'svc.game': 'Game-Server',
  'os.linux': 'Linux', 'os.windows': 'Windows Server', 'os.nasos': 'NAS-OS',
  'raidl.single': 'Einzeldisk', 'raidl.raid0': 'RAID 0', 'raidl.raid1': 'RAID 1', 'raidl.raid5': 'RAID 5', 'raidl.raid10': 'RAID 10',
  'raid.none': 'kein Array', 'raid.ok': 'in Ordnung', 'raid.degraded': 'RAID degradiert', 'raid.rebuild': 'Rebuild läuft', 'raid.lost': 'Array verloren',
  'kind.case': 'Gehäuse', 'kind.mb': 'Mainboards', 'kind.cpu': 'Prozessoren', 'kind.ram': 'Arbeitsspeicher', 'kind.disk': 'Disks', 'kind.psu': 'Netzteile', 'kind.nic': 'Netzwerkkarten', 'kind.switch': 'Switches', 'kind.fan': 'Ersatzteile',
  'part.fan': 'Ersatzlüfter',
  // Serverzustand
  'st.off': 'aus', 'st.boot': 'startet …', 'st.down': 'fährt herunter …', 'st.fail': 'Startfehler', 'st.lost': 'Daten verloren', 'st.job': 'Installation läuft', 'st.noRaid': 'kein RAID', 'st.noOs': 'kein Betriebssystem', 'st.noSvc': 'kein Dienst', 'st.on': 'läuft',
  // Objekte
  'o.crate': 'Lieferkiste', 'o.onBench': 'auf der Werkbank', 'o.onFloor': 'am Boden', 'o.ports': 'Ports {a}/{b}', 'o.linkUp': 'Uplink ok', 'o.noUplink': 'kein Uplink', 'o.noPower': 'kein Strom',
  'o.rack': 'Rack {n}', 'o.rackUse': '{a}/{b} HE belegt', 'o.pdu': 'PDU (Steckdosenleiste)', 'o.tripped': 'Sicherung ausgelöst', 'o.outlets': 'Dosen {a}/{b}', 'o.router': 'Uplink-Router', 'o.bench': 'Werkbank',
  'o.terminal': 'Shop-Terminal', 'o.cooler': 'Klimagerät', 'o.failed': 'ausgefallen', 'o.repairing': 'wird repariert', 'o.needsService': 'braucht Wartung', 'o.ups': 'USV', 'o.noUps': 'keine USV installiert',
  'o.forSale': 'zu kaufen für {n}', 'o.lockedStage': 'noch nicht freigeschaltet', 'o.slot': 'Freier Rack-Stellplatz',
  // Aktionen
  'a.dropCable': 'Kabel loslassen', 'a.drop': 'Ablegen', 'a.plugIn': 'Einstecken', 'a.unplugPwr': 'Strom ausstecken', 'a.unplugNet': 'Netzwerk ausstecken', 'a.cablePwr': 'Stromkabel', 'a.cableNet': 'Netzwerkkabel',
  'a.pickUp': 'Aufheben', 'a.insert': 'Einbauen (HE {u})', 'a.swap.disk': 'Defekte Disk tauschen', 'a.swap.psu': 'Netzteil tauschen', 'a.swap.fan': 'Lüfter tauschen', 'a.screen': 'Bildschirm', 'a.pull': 'Herausziehen',
  'a.bench': 'Werkbank öffnen', 'a.ports': 'Ports ansehen', 'a.remove': 'Ausbauen', 'a.details': 'Details', 'a.breaker': 'Sicherung einschalten', 'a.unpack': 'Auspacken', 'a.store': 'Ins Lager legen', 'a.putBench': 'Auf die Werkbank legen',
  'a.use': 'Benutzen', 'a.service': 'Warten ({n})', 'a.repair': 'Reparieren ({n})', 'a.expand': 'Ausbau öffnen', 'a.buyRack': 'Rack kaufen',
  // HUD
  'hud.day': 'Tag {d}', 'hud.carrying': 'In der Hand: {x}', 'hud.clickToPlay': 'Klicken, um weiterzuspielen', 'hud.stageUp': 'Stufe {n} erreicht: {name}',
  'hud.money': 'Kasse', 'hud.rate': 'Einnahmen pro Stunde', 'hud.time': 'Spielzeit', 'hud.rep': 'Ruf', 'hud.temp': 'Raumtemperatur', 'hud.power': 'Stromverbrauch', 'hud.net': 'Uplink-Auslastung', 'hud.room': 'Raumcode',
  'hold.pwr': 'Stromkabel', 'hold.net': 'Netzwerkkabel',
  'ui.close': 'Schliessen',
  // Alarme
  'al.reconnect': 'Verbindung verloren – verbinde neu …',
  'al.warn.disk': '{s}: Disk meldet SMART-Fehler, Ausfall in {t}', 'al.warn.psu': '{s}: Netzteil schwankt, Ausfall in {t}', 'al.warn.fan': '{s}: Lüfter läuft unrund, Ausfall in {t}',
  'al.warn.outage': 'Netzbetreiber: Stromunterbruch in {t}', 'al.warn.cooling': '{room}: Klimagerät braucht Wartung, Ausfall in {t}', 'al.warn.ddos': 'Verdächtiger Traffic auf {c}, Angriff in {t}',
  'al.outage': 'STROMAUSFALL – noch {t} · USV {p} % (reicht {r})', 'al.ddos': 'DDoS auf {c} – noch {t}', 'al.filtered': '(gefiltert)',
  'al.coolFail': '{room}: Klima ausgefallen', 'al.coolRepair': '{room}: Klima wird repariert ({t})', 'al.hot': '{room}: {t} °C', 'al.coolWeak': '{room}: Kühlung zu schwach',
  'al.trip': 'Rack {r}: Sicherung ausgelöst', 'al.over': 'Rack {r}: PDU überlastet, löst in {t} aus', 'al.lost': '{s}: Daten verloren', 'al.disk': '{s}: Disk defekt', 'al.fan': '{s}: Lüfter defekt', 'al.psu': '{s}: Netzteil defekt',
  'al.post': '{s}: startet nicht', 'al.down': '{n} Server mit Auftrag sind aus', 'al.breach': '{c}: SLA verletzt', 'al.unassigned': '{c}: kein Server zugewiesen ({t})',
  // Ablehnungen
  'r.generic': 'Das geht gerade nicht.', 'r.hands_full': 'Du trägst schon etwas.', 'r.gone': 'Das gibt es nicht mehr.', 'r.taken': 'Das hat schon jemand in der Hand.', 'r.too_far': 'Zu weit weg.',
  'r.power_off_first': 'Zuerst den Server herunterfahren.', 'r.bad_spot': 'Hier kann man nichts ablegen.', 'r.nothing_to_unpack': 'Nichts zum Auspacken in der Hand.', 'r.need_server': 'Dafür musst du einen Server tragen.',
  'r.bench_full': 'Die Werkbank ist voll.', 'r.no_part': 'Dieses Teil ist nicht im Lager.', 'r.not_on_bench': 'Der Server liegt nicht auf der Werkbank.', 'r.bench_unknown': 'Unbekanntes Teil.',
  'r.bench_has_mb': 'Es ist schon ein Mainboard eingebaut.', 'r.bench_need_mb': 'Zuerst ein Mainboard einbauen.', 'r.bench_cpu_slots': 'Alle CPU-Sockel sind belegt.', 'r.bench_ram_slots': 'Alle RAM-Slots sind belegt.',
  'r.bench_nvme_slots': 'Keine freien NVMe-Steckplätze auf dem Mainboard.', 'r.bench_bays_full': 'Alle Disk-Schächte sind belegt.', 'r.bench_has_psu': 'Es ist schon ein Netzteil eingebaut.', 'r.bench_has_nic': 'Es ist schon eine Netzwerkkarte eingebaut.',
  'r.bench_not_installable': 'Dieses Teil gehört nicht in einen Server.', 'r.need_device': 'Dafür musst du einen Server oder Switch tragen.', 'r.no_space': 'Kein Platz: zu wenige freie Höheneinheiten.',
  'r.bad_port': 'Hier passt dieses Kabel nicht.', 'r.no_nic': 'Der Server hat keine Netzwerkkarte.', 'r.no_free_port': 'Kein freier Port.', 'r.need_cable': 'Du hältst kein Kabel.',
  'r.pwr_needs_pdu': 'Stromkabel gehören zwischen Gerät und PDU.', 'r.cable_short': 'Das Stromkabel reicht nur bis zur PDU im selben Rack.', 'r.bad_link': 'Diese Verbindung ergibt keinen Sinn.', 'r.already_linked': 'Die beiden sind schon verbunden.',
  'r.not_in_rack': 'Der Server muss im Rack stecken.', 'r.no_power': 'Kein Strom: Kabel zur PDU, Sicherung und Stromversorgung prüfen.', 'r.not_running': 'Der Server läuft nicht.', 'r.busy': 'Der Server ist gerade beschäftigt.',
  'r.need_research': 'Dafür fehlt noch eine Forschung.', 'r.raid_disks': 'Für dieses RAID-Level passt die Anzahl Disks nicht.', 'r.raid_bad_disk': 'Zuerst defekte Disks tauschen.', 'r.need_raid': 'Zuerst ein RAID einrichten.',
  'r.bad_choice': 'Das ist nicht möglich.', 'r.no_money': 'Zu wenig Geld.', 'r.need_os': 'Zuerst ein Betriebssystem installieren.', 'r.os_no_svc': 'Dieses Betriebssystem unterstützt den Dienst nicht.',
  'r.need_spare': 'Dafür brauchst du ein Ersatzteil in der Hand.', 'r.nothing_to_swap': 'Hier ist nichts zu tauschen.', 'r.swap_type': 'Dieser Disk-Typ passt nicht in den Schacht.', 'r.swap_small': 'Die Ersatzdisk ist zu klein für das Array.',
  'r.bad_order': 'Die Bestellung ist ungültig.', 'r.server_busy': 'Dieser Server bedient schon einen anderen Auftrag.',
  'r.req_svc': 'Passt nicht: falscher Dienst.', 'r.req_os': 'Passt nicht: falsches Betriebssystem.', 'r.req_cores': 'Passt nicht: zu wenige CPU-Kerne.', 'r.req_ghz': 'Passt nicht: CPU-Takt zu niedrig.',
  'r.req_ram': 'Passt nicht: zu wenig RAM.', 'r.req_tb': 'Passt nicht: zu wenig nutzbarer Speicher.', 'r.req_tier': 'Passt nicht: zu langsame Disks.', 'r.req_tol': 'Passt nicht: RAID ohne Ausfalltoleranz.', 'r.req_nic': 'Passt nicht: Netzwerkkarte zu langsam.',
  'r.research_busy': 'Es läuft schon eine Forschung.', 'r.need_stage': 'Erst in einer späteren Karrierestufe möglich.', 'r.max_level': 'Höchste Ausbaustufe erreicht.', 'r.nothing_to_repair': 'Hier gibt es nichts zu reparieren.', 'r.loan_max': 'So viel Kredit gibt die Bank nicht.',
  // Meldungen
  't.dataLost': '{s}: Array ausgefallen – Daten verloren!', 't.diskDamaged': '{s}: Durch den harten Absturz ist eine Disk beschädigt.', 't.postFail': '{s}: Selbsttest fehlgeschlagen – am Bildschirm steht warum.', 't.postOk': '{s}: Selbsttest bestanden.',
  't.swapped': '{s}: Teil getauscht.', 't.ordered': 'Bestellt. Lieferung an die Rampe in {t} s.', 't.accepted': 'Auftrag von {c} angenommen.', 't.assigned': '{s} bedient jetzt {c}.', 't.cancelled': 'Vertrag mit {c} gekündigt. Ablöse {n}.',
  't.roomBought': 'Neuer Raum gekauft – die Tür ist offen.', 't.scrubOn': 'Traffic wird jetzt gefiltert.', 't.coolServiced': 'Klimagerät gewartet. Ausfall abgewendet.', 't.coolRepair': 'Reparatur läuft ({t} s).',
  't.rampFull': 'Die Rampe ist voll – Lieferung wartet.', 't.delivered': 'Lieferung an der Rampe.', 't.researchDone': 'Forschung abgeschlossen: {r}', 't.rebuilt': '{s}: RAID-Rebuild abgeschlossen.',
  't.powerLost': '{s}: Strom weg – harter Absturz!', 't.pduOver': 'Rack {r}: PDU überlastet! Sicherung löst in {t} s aus.', 't.pduTrip': 'Rack {r}: Sicherung ausgelöst.', 't.upsOver': 'USV überlastet! Abschaltung in {t} s – Last senken.',
  't.upsTrip': 'USV hat wegen Überlast abgeschaltet.', 't.upsEmpty': 'USV-Akku leer.', 't.coolFixed': 'Klimagerät läuft wieder.', 't.roomHot': '{room}: {t} °C – es wird zu warm!', 't.thermalOff': '{s}: wegen Überhitzung abgeschaltet.',
  't.breach': '{c}: SLA verletzt. Vertragsstrafe {n}.', 't.breachOver': '{c}: SLA wieder eingehalten.', 't.lost': '{c} hat gekündigt! Strafe {n}.', 't.completed': 'Vertrag mit {c} erfüllt. Bonus {n}.',
  // Störungen
  'i.diskWarn': '{s}: Disk {n} meldet SMART-Fehler. Ausfall in etwa {t} s.', 'i.psuWarn': '{s}: Netzteilspannung schwankt. Ausfall in etwa {t} s.', 'i.fanWarn': '{s}: Lüfter läuft unrund. Ausfall in etwa {t} s.',
  'i.outageWarn': 'Der Netzbetreiber kündigt einen Stromunterbruch in {t} s an.', 'i.coolWarn': '{room}: Das Klimagerät meldet einen Wartungsfehler. Ausfall in etwa {t} s.', 'i.ddosWarn': 'Verdächtiger Traffic auf {c}. Angriff in etwa {t} s.',
  'i.avoided': '{s}: rechtzeitig getauscht – nichts passiert.', 'i.diskFail': '{s}: Disk {n} ist ausgefallen.', 'i.psuDegraded': '{s}: ein Netzteilmodul ist ausgefallen, das zweite trägt die Last.', 'i.psuFail': '{s}: Netzteil ausgefallen!',
  'i.fanFail': '{s}: Lüfter ausgefallen – der Server wird heiss.', 'i.outage': 'STROMAUSFALL! Voraussichtlich {t} s.', 'i.coolAvoided': 'Klimaausfall abgewendet.', 'i.coolFail': '{room}: Klimagerät ausgefallen!',
  'i.ddos': 'DDoS-Angriff auf {c}! Der Uplink läuft voll.', 'i.outageOver': 'Der Strom ist zurück.', 'i.ddosOver': 'Der Angriff auf {c} ist vorbei.',
};
