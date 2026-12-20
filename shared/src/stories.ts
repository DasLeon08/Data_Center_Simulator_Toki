// Customer stories: regular customers who grow with the data center, chapter by chapter.
// Each chapter is a contract offer; finishing it within its SLA opens the next one, the last pays a bonus.
import { calmOpen } from './calm';
import { servicesUnlocked } from './career';
import type { CustSvc, SimState } from './types';

export interface StoryChapter { svc: CustSvc; tier: number; sla?: number }
export interface StoryDef { id: string; cust: string; stage: number; bonus: number; chapters: StoryChapter[] }

export const STORIES: StoryDef[] = [
  { id: 'pixelpost', cust: 'Pixelpost', stage: 2, bonus: 6000, chapters: [{ svc: 'web', tier: 1 }, { svc: 'web', tier: 2 }, { svc: 'db', tier: 3 }, { svc: 'web', tier: 4, sla: 0.999 }] },
  { id: 'quiz', cust: 'Quizduell Games', stage: 4, bonus: 12000, chapters: [{ svc: 'game', tier: 2 }, { svc: 'game', tier: 3 }, { svc: 'game', tier: 4 }] },
  { id: 'bergfilm', cust: 'Bergfilm Studio', stage: 4, bonus: 15000, chapters: [{ svc: 'storage', tier: 2 }, { svc: 'backup', tier: 2 }, { svc: 'stream', tier: 3 }, { svc: 'stream', tier: 4 }] },
  { id: 'klinik', cust: 'Klinik Seeblick', stage: 5, bonus: 25000, chapters: [{ svc: 'mail', tier: 1 }, { svc: 'db', tier: 2, sla: 0.995 }, { svc: 'backup', tier: 3 }, { svc: 'db', tier: 4, sla: 0.9999 }] },
  { id: 'robo', cust: 'Robo Helvetica', stage: 10, bonus: 60000, chapters: [{ svc: 'web', tier: 3 }, { svc: 'gpu', tier: 3 }, { svc: 'gpu', tier: 5 }] },
  { id: 'baeckerei', cust: 'Bäckerei Sonnenkorn', stage: 3, bonus: 5000, chapters: [{ svc: 'mail', tier: 1 }, { svc: 'web', tier: 1 }, { svc: 'web', tier: 2 }, { svc: 'db', tier: 2 }] },
  { id: 'verein', cust: 'FC Seeblick', stage: 5, bonus: 14000, chapters: [{ svc: 'web', tier: 2 }, { svc: 'stream', tier: 2 }, { svc: 'game', tier: 3 }, { svc: 'stream', tier: 4, sla: 0.999 }] },
  { id: 'meteo', cust: 'Meteo Alpin', stage: 8, bonus: 40000, chapters: [{ svc: 'web', tier: 2 }, { svc: 'storage', tier: 3 }, { svc: 'weather', tier: 3 }, { svc: 'weather', tier: 5 }] },
  { id: 'fintech', cust: 'Zahlwerk Fintech', stage: 9, bonus: 55000, chapters: [{ svc: 'web', tier: 3 }, { svc: 'db', tier: 3, sla: 0.999 }, { svc: 'bank', tier: 4 }, { svc: 'bank', tier: 5, sla: 0.9999 }] },
  { id: 'museum', cust: 'Landesmuseum', stage: 6, bonus: 22000, chapters: [{ svc: 'web', tier: 2 }, { svc: 'storage', tier: 3 }, { svc: 'backup', tier: 4 }, { svc: 'storage', tier: 5, sla: 0.999 }] },
  { id: 'hotel', cust: 'Hotel Alpenblick', stage: 3, bonus: 8000, chapters: [{ svc: 'web', tier: 1 }, { svc: 'mail', tier: 1 }, { svc: 'db', tier: 2 }, { svc: 'web', tier: 3, sla: 0.999 }] },
  { id: 'esport', cust: 'Team Gipfelsturm', stage: 5, bonus: 16000, chapters: [{ svc: 'web', tier: 2 }, { svc: 'game', tier: 3 }, { svc: 'stream', tier: 3 }, { svc: 'game', tier: 4, sla: 0.999 }] },
  { id: 'logistik', cust: 'Paketblitz Logistik', stage: 6, bonus: 24000, chapters: [{ svc: 'web', tier: 2 }, { svc: 'db', tier: 3 }, { svc: 'db', tier: 4, sla: 0.999 }, { svc: 'backup', tier: 4 }] },
  { id: 'hochschule', cust: 'Hochschule Seetal', stage: 7, bonus: 30000, chapters: [{ svc: 'mail', tier: 2 }, { svc: 'storage', tier: 3 }, { svc: 'gpu', tier: 3 }, { svc: 'gpu', tier: 4 }] },
  { id: 'versicherung', cust: 'Bergland Versicherung', stage: 9, bonus: 50000, chapters: [{ svc: 'mail', tier: 2 }, { svc: 'db', tier: 3, sla: 0.999 }, { svc: 'backup', tier: 4 }, { svc: 'db', tier: 5, sla: 0.9999 }] },
  { id: 'tierpark', cust: 'Tierpark Waldhaus', stage: 3, bonus: 7000, chapters: [{ svc: 'web', tier: 1 }, { svc: 'stream', tier: 2 }, { svc: 'storage', tier: 2 }, { svc: 'web', tier: 3, sla: 0.999 }] },
  { id: 'kino', cust: 'Kino Sternenhimmel', stage: 4, bonus: 12000, chapters: [{ svc: 'web', tier: 1 }, { svc: 'db', tier: 2 }, { svc: 'stream', tier: 3 }, { svc: 'stream', tier: 4 }] },
  { id: 'gemeinde', cust: 'Gemeinde Seewil', stage: 5, bonus: 18000, chapters: [{ svc: 'mail', tier: 1 }, { svc: 'web', tier: 2 }, { svc: 'db', tier: 3, sla: 0.999 }, { svc: 'backup', tier: 3 }] },
  { id: 'spielstudio', cust: 'Pixelzwerg Studio', stage: 6, bonus: 26000, chapters: [{ svc: 'web', tier: 2 }, { svc: 'game', tier: 3 }, { svc: 'gpu', tier: 3 }, { svc: 'game', tier: 5, sla: 0.999 }] },
  { id: 'hof', cust: 'Hof Sonnenmatt', stage: 3, bonus: 6000, chapters: [{ svc: 'web', tier: 1 }, { svc: 'mail', tier: 1 }, { svc: 'storage', tier: 2 }, { svc: 'db', tier: 2 }] },
  { id: 'theater', cust: 'Stadttheater Seeufer', stage: 4, bonus: 11000, chapters: [{ svc: 'web', tier: 1 }, { svc: 'db', tier: 2 }, { svc: 'stream', tier: 3 }, { svc: 'stream', tier: 3, sla: 0.999 }] },
  { id: 'lernapp', cust: 'Lernfix App', stage: 5, bonus: 17000, chapters: [{ svc: 'web', tier: 2 }, { svc: 'db', tier: 3 }, { svc: 'game', tier: 3 }, { svc: 'web', tier: 4, sla: 0.999 }] },
  { id: 'genlabor', cust: 'Genlabor Vitalis', stage: 8, bonus: 38000, chapters: [{ svc: 'storage', tier: 3 }, { svc: 'gpu', tier: 3 }, { svc: 'backup', tier: 4 }, { svc: 'gpu', tier: 5 }] },
  { id: 'airline', cust: 'Alpenflug', stage: 10, bonus: 60000, chapters: [{ svc: 'web', tier: 3 }, { svc: 'db', tier: 4, sla: 0.999 }, { svc: 'weather', tier: 4 }, { svc: 'db', tier: 5, sla: 0.9999 }] },
  { id: 'brauerei', cust: 'Brauerei Hopfenquelle', stage: 3, bonus: 6500, chapters: [{ svc: 'web', tier: 1 }, { svc: 'mail', tier: 1 }, { svc: 'db', tier: 2 }, { svc: 'web', tier: 2, sla: 0.999 }] },
  { id: 'skiclub', cust: 'Skiclub Gipfelwind', stage: 4, bonus: 10000, chapters: [{ svc: 'web', tier: 1 }, { svc: 'stream', tier: 2 }, { svc: 'db', tier: 2 }, { svc: 'stream', tier: 3 }] },
  { id: 'zeitung', cust: 'Seetaler Zeitung', stage: 6, bonus: 24000, chapters: [{ svc: 'web', tier: 2 }, { svc: 'storage', tier: 3 }, { svc: 'stream', tier: 3 }, { svc: 'web', tier: 4, sla: 0.999 }] },
  { id: 'pharma', cust: 'Pharma Lumina', stage: 9, bonus: 52000, chapters: [{ svc: 'db', tier: 3, sla: 0.999 }, { svc: 'gpu', tier: 4 }, { svc: 'backup', tier: 4 }, { svc: 'gpu', tier: 5, sla: 0.999 }] },
  { id: 'stadtwerke', cust: 'Stadtwerke Rheinau', stage: 10, bonus: 58000, chapters: [{ svc: 'web', tier: 3 }, { svc: 'db', tier: 4 }, { svc: 'weather', tier: 4 }, { svc: 'bank', tier: 4 }] },
  { id: 'raumfahrt', cust: 'Orbitlab Raumfahrt', stage: 11, bonus: 70000, chapters: [{ svc: 'storage', tier: 3 }, { svc: 'weather', tier: 4 }, { svc: 'gpu', tier: 4 }, { svc: 'gpu', tier: 5, sla: 0.999 }] },
  { id: 'tierarzt', cust: 'Tierarztpraxis Pfotenglück', stage: 2, bonus: 5500, chapters: [{ svc: 'web', tier: 1 }, { svc: 'mail', tier: 1 }, { svc: 'db', tier: 2 }, { svc: 'backup', tier: 2 }] },
  { id: 'musikschule', cust: 'Musikschule Allegro', stage: 4, bonus: 11000, chapters: [{ svc: 'mail', tier: 1 }, { svc: 'web', tier: 2 }, { svc: 'stream', tier: 2 }, { svc: 'storage', tier: 3 }] },
  { id: 'bibliothek', cust: 'Bibliothek Lindenhof', stage: 6, bonus: 22000, chapters: [{ svc: 'web', tier: 2 }, { svc: 'storage', tier: 3 }, { svc: 'backup', tier: 3 }, { svc: 'storage', tier: 4, sla: 0.999 }] },
  { id: 'velowerk', cust: 'Velowerk Rheintal', stage: 7, bonus: 30000, chapters: [{ svc: 'web', tier: 2 }, { svc: 'db', tier: 3 }, { svc: 'mail', tier: 2 }, { svc: 'web', tier: 4, sla: 0.999 }] },
  { id: 'sonnenhang', cust: 'Solargenossenschaft Sonnenhang', stage: 9, bonus: 50000, chapters: [{ svc: 'web', tier: 2 }, { svc: 'db', tier: 3 }, { svc: 'weather', tier: 3 }, { svc: 'bank', tier: 4 }] },
  { id: 'imkerei', cust: 'Imkerei Goldwabe', stage: 2, bonus: 5000, chapters: [{ svc: 'web', tier: 1 }, { svc: 'mail', tier: 1 }, { svc: 'db', tier: 2 }, { svc: 'web', tier: 2 }] },
  { id: 'fahrschule', cust: 'Fahrschule Spurwechsel', stage: 3, bonus: 7000, chapters: [{ svc: 'web', tier: 1 }, { svc: 'db', tier: 2 }, { svc: 'mail', tier: 2 }, { svc: 'stream', tier: 2 }] },
  { id: 'reisebuero', cust: 'Reisebüro Fernweh', stage: 5, bonus: 15000, chapters: [{ svc: 'web', tier: 2 }, { svc: 'db', tier: 2 }, { svc: 'mail', tier: 2 }, { svc: 'web', tier: 3, sla: 0.999 }] },
  { id: 'bergbahn', cust: 'Bergbahnen Hohgant', stage: 6, bonus: 22000, chapters: [{ svc: 'web', tier: 2 }, { svc: 'stream', tier: 3 }, { svc: 'db', tier: 3 }, { svc: 'weather', tier: 4 }] },
  { id: 'wuerfel', cust: 'Spieleverlag Würfelglück', stage: 4, bonus: 11000, chapters: [{ svc: 'web', tier: 1 }, { svc: 'game', tier: 2 }, { svc: 'game', tier: 3 }, { svc: 'stream', tier: 3 }] },
  { id: 'uhren', cust: 'Uhrenmanufaktur Tempus', stage: 7, bonus: 32000, chapters: [{ svc: 'web', tier: 2 }, { svc: 'db', tier: 3 }, { svc: 'mail', tier: 2 }, { svc: 'bank', tier: 4 }] },
  { id: 'linthplan', cust: 'Architekturbüro Linthplan', stage: 8, bonus: 38000, chapters: [{ svc: 'web', tier: 2 }, { svc: 'storage', tier: 3 }, { svc: 'gpu', tier: 3 }, { svc: 'backup', tier: 4 }] },
  { id: 'aaretal', cust: 'Hochwasserschutz Aaretal', stage: 10, bonus: 60000, chapters: [{ svc: 'db', tier: 3 }, { svc: 'weather', tier: 4 }, { svc: 'storage', tier: 4 }, { svc: 'weather', tier: 5, sla: 0.999 }] },
  { id: 'babel', cust: 'Übersetzungsbüro Babel', stage: 12, bonus: 90000, chapters: [{ svc: 'web', tier: 3 }, { svc: 'gpu', tier: 4 }, { svc: 'db', tier: 4 }, { svc: 'gpu', tier: 5, sla: 0.999 }] },
  { id: 'schach', cust: 'Schachclub Springer', stage: 3, bonus: 7000, chapters: [{ svc: 'web', tier: 1 }, { svc: 'game', tier: 2 }, { svc: 'stream', tier: 2 }, { svc: 'game', tier: 2 }] },
  { id: 'feuerwehr', cust: 'Feuerwehr Seetal', stage: 5, bonus: 16000, chapters: [{ svc: 'web', tier: 2 }, { svc: 'db', tier: 2, sla: 0.995 }, { svc: 'mail', tier: 2 }, { svc: 'db', tier: 3, sla: 0.999 }] },
  { id: 'gemuese', cust: 'Gemüsebau Grünfeld', stage: 9, bonus: 45000, chapters: [{ svc: 'web', tier: 2 }, { svc: 'db', tier: 3 }, { svc: 'weather', tier: 3 }, { svc: 'weather', tier: 4 }] },
  { id: 'loewenstein', cust: 'Privatbank Löwenstein', stage: 13, bonus: 110000, chapters: [{ svc: 'web', tier: 3 }, { svc: 'bank', tier: 4, sla: 0.999 }, { svc: 'backup', tier: 4 }, { svc: 'bank', tier: 5, sla: 0.9999 }] },
  { id: 'gletscher', cust: 'Klimaforschung Gletscherblick', stage: 14, bonus: 130000, chapters: [{ svc: 'storage', tier: 4 }, { svc: 'weather', tier: 5 }, { svc: 'gpu', tier: 4 }, { svc: 'weather', tier: 5, sla: 0.999 }] },
  { id: 'zirkus', cust: 'Zirkus Sternenzelt', stage: 4, bonus: 10000, chapters: [{ svc: 'web', tier: 1 }, { svc: 'stream', tier: 2 }, { svc: 'mail', tier: 1 }, { svc: 'stream', tier: 3 }] },
  { id: 'apotheke', cust: 'Apotheke Kräutergarten', stage: 6, bonus: 20000, chapters: [{ svc: 'web', tier: 2 }, { svc: 'db', tier: 2, sla: 0.995 }, { svc: 'mail', tier: 2 }, { svc: 'db', tier: 3, sla: 0.999 }] },
  { id: 'flugplatz', cust: 'Flugplatz Talwiesen', stage: 11, bonus: 75000, chapters: [{ svc: 'web', tier: 3 }, { svc: 'db', tier: 4, sla: 0.999 }, { svc: 'weather', tier: 4 }, { svc: 'stream', tier: 4 }] },
  { id: 'merkur', cust: 'Handelsplatz Merkur', stage: 15, bonus: 150000, chapters: [{ svc: 'bank', tier: 4 }, { svc: 'db', tier: 5, sla: 0.999 }, { svc: 'backup', tier: 5 }, { svc: 'bank', tier: 5, sla: 0.9999 }] },
  { id: 'quantenfeld', cust: 'Teilchenlabor Quantenfeld', stage: 16, bonus: 180000, chapters: [{ svc: 'storage', tier: 5 }, { svc: 'gpu', tier: 4 }, { svc: 'db', tier: 5 }, { svc: 'gpu', tier: 5, sla: 0.999 }] },
  { id: 'baumschule', cust: 'Baumschule Eichenhain', stage: 2, bonus: 5000, chapters: [{ svc: 'web', tier: 1 }, { svc: 'mail', tier: 1 }, { svc: 'db', tier: 1 }, { svc: 'web', tier: 2 }] },
  { id: 'orchester', cust: 'Kammerorchester Lindenblatt', stage: 7, bonus: 30000, chapters: [{ svc: 'web', tier: 2 }, { svc: 'stream', tier: 3 }, { svc: 'storage', tier: 3 }, { svc: 'stream', tier: 4, sla: 0.999 }] },
  { id: 'verkehr', cust: 'Verkehrsbetriebe Talstadt', stage: 10, bonus: 62000, chapters: [{ svc: 'web', tier: 3 }, { svc: 'db', tier: 3, sla: 0.999 }, { svc: 'weather', tier: 3 }, { svc: 'db', tier: 4, sla: 0.9999 }] },
  { id: 'voltera', cust: 'Fahrzeugwerk Voltera', stage: 12, bonus: 95000, chapters: [{ svc: 'gpu', tier: 4 }, { svc: 'storage', tier: 4 }, { svc: 'gpu', tier: 5 }, { svc: 'db', tier: 5, sla: 0.999 }] },
  { id: 'drachenfels', cust: 'Spielestudio Drachenfels', stage: 14, bonus: 140000, chapters: [{ svc: 'game', tier: 4 }, { svc: 'stream', tier: 4 }, { svc: 'gpu', tier: 4 }, { svc: 'game', tier: 5, sla: 0.999 }] },
  { id: 'kletterhalle', cust: 'Kletterhalle Gipfelglück', stage: 3, bonus: 7000, chapters: [{ svc: 'web', tier: 1 }, { svc: 'db', tier: 1 }, { svc: 'mail', tier: 1 }, { svc: 'stream', tier: 2 }] },
  { id: 'tierheim', cust: 'Tierheim Sonnenwiese', stage: 5, bonus: 14000, chapters: [{ svc: 'web', tier: 2 }, { svc: 'db', tier: 2 }, { svc: 'mail', tier: 2 }, { svc: 'storage', tier: 2 }] },
  { id: 'orion', cust: 'Volkssternwarte Orion', stage: 8, bonus: 38000, chapters: [{ svc: 'web', tier: 2 }, { svc: 'storage', tier: 3 }, { svc: 'gpu', tier: 3 }, { svc: 'stream', tier: 3 }] },
  { id: 'gruensee', cust: 'Kraftwerk Grünsee', stage: 11, bonus: 72000, chapters: [{ svc: 'db', tier: 3, sla: 0.999 }, { svc: 'weather', tier: 4 }, { svc: 'backup', tier: 4 }, { svc: 'db', tier: 5, sla: 0.9999 }] },
  { id: 'blumen', cust: 'Blumenladen Rosenhag', stage: 2, bonus: 6000, chapters: [{ svc: 'web', tier: 1 }, { svc: 'mail', tier: 1 }, { svc: 'db', tier: 1 }, { svc: 'web', tier: 2 }] },
  { id: 'alpenwelle', cust: 'Radio Alpenwelle', stage: 6, bonus: 20000, chapters: [{ svc: 'web', tier: 2 }, { svc: 'stream', tier: 2 }, { svc: 'storage', tier: 3 }, { svc: 'stream', tier: 3, sla: 0.999 }] },
  { id: 'seebaeren', cust: 'Eishockeyclub Seebären', stage: 9, bonus: 45000, chapters: [{ svc: 'web', tier: 2 }, { svc: 'db', tier: 3 }, { svc: 'stream', tier: 3 }, { svc: 'stream', tier: 4, sla: 0.999 }] },
  { id: 'firnblick', cust: 'Lawinenwarndienst Firnblick', stage: 12, bonus: 80000, chapters: [{ svc: 'weather', tier: 3 }, { svc: 'storage', tier: 3 }, { svc: 'web', tier: 4, sla: 0.999 }, { svc: 'weather', tier: 5 }] },
  { id: 'neurofalke', cust: 'KI-Startup Neurofalke', stage: 15, bonus: 130000, chapters: [{ svc: 'gpu', tier: 4 }, { svc: 'db', tier: 4 }, { svc: 'web', tier: 5 }, { svc: 'gpu', tier: 5, sla: 0.999 }] },
  { id: 'blitzkiste', cust: 'Online-Versand Blitzkiste', stage: 13, bonus: 110000, chapters: [{ svc: 'web', tier: 4 }, { svc: 'bank', tier: 4 }, { svc: 'db', tier: 5 }, { svc: 'web', tier: 5, sla: 0.999 }] },
  { id: 'netz', cust: 'Netzbetreiber Alpstrom', stage: 11, bonus: 72000, chapters: [{ svc: 'db', tier: 4, sla: 0.999 }, { svc: 'weather', tier: 4 }, { svc: 'storage', tier: 5 }, { svc: 'db', tier: 5, sla: 0.9999 }] },
];
export const STORY_BY_ID: Record<string, StoryDef> = Object.fromEntries(STORIES.map((x) => [x.id, x]));

/** A story can start in endless mode, and in the career from its stage. */
export const storyOpen = (s: SimState, d: StoryDef) => (s.mode === 'endless' && calmOpen(s, 'stories')) || (s.mode === 'career' && s.stage >= d.stage);

/** Can the next chapter be offered now: its service is something customers already ask for? */
export const chapterReady = (s: SimState, d: StoryDef, ch: number) => !!d.chapters[ch] && servicesUnlocked(s).includes(d.chapters[ch].svc);

/** A story is running while it has an offer or a contract out. */
export const storyBusy = (s: SimState, id: string) => Object.values(s.offers).some((o) => o.story === id) || Object.values(s.contracts).some((c) => c.story === id);
