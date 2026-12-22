// Megaprojects: big, expensive late-game projects built in three stages. Every finished stage brings a part of the
// bonus at once, so the money already works while the next stage is saved for. Nothing can go wrong with them.
import { calmOpen } from './calm';
import { UPLINK_LEVELS } from './catalog';
import { EUROPA_RES, MERCURY_W, STAR_PAY, outpost, spaceStars } from './planets';
import type { SimState } from './types';

export type MegaId = 'cable' | 'fusion' | 'satellite' | 'super' | 'hydrogen' | 'ring' | 'windpark' | 'tower' | 'geothermal' | 'academy' | 'cdn' | 'techpark' | 'solarpark' | 'museum' | 'tidal' | 'observatory' | 'pumped' | 'station' | 'radiolink' | 'arena' | 'techcenter' | 'aipark' | 'substation' | 'datahub' | 'riverwater' | 'expocenter' | 'hospital' | 'biogas' | 'chipfab' | 'batterypark';
export interface MegaDef { id: MegaId; cost: number[]; hours: number[] }

export const MEGAS: MegaDef[] = [
  { id: 'cable', cost: [250_000, 500_000, 900_000], hours: [8, 16, 24] },
  { id: 'fusion', cost: [400_000, 900_000, 1_800_000], hours: [12, 24, 36] },
  { id: 'satellite', cost: [300_000, 700_000, 1_400_000], hours: [10, 20, 30] },
  { id: 'super', cost: [350_000, 800_000, 1_600_000], hours: [10, 20, 30] },
  { id: 'hydrogen', cost: [150_000, 350_000, 700_000], hours: [8, 14, 20] },
  { id: 'ring', cost: [120_000, 300_000, 600_000], hours: [6, 12, 18] },
  { id: 'windpark', cost: [200_000, 450_000, 900_000], hours: [8, 16, 24] },
  { id: 'tower', cost: [100_000, 250_000, 500_000], hours: [6, 12, 18] },
  { id: 'geothermal', cost: [180_000, 400_000, 800_000], hours: [8, 14, 20] },
  { id: 'academy', cost: [150_000, 350_000, 700_000], hours: [8, 14, 20] },
  { id: 'cdn', cost: [140_000, 320_000, 650_000], hours: [6, 12, 18] },
  { id: 'techpark', cost: [200_000, 450_000, 900_000], hours: [8, 16, 24] },
  { id: 'solarpark', cost: [160_000, 360_000, 720_000], hours: [8, 14, 20] },
  { id: 'museum', cost: [80_000, 200_000, 400_000], hours: [6, 10, 14] },
  { id: 'tidal', cost: [190_000, 420_000, 850_000], hours: [8, 14, 20] },
  { id: 'observatory', cost: [120_000, 280_000, 560_000], hours: [6, 12, 18] },
  { id: 'pumped', cost: [170_000, 380_000, 760_000], hours: [8, 14, 20] },
  { id: 'station', cost: [90_000, 220_000, 440_000], hours: [6, 10, 14] },
  { id: 'radiolink', cost: [110_000, 260_000, 520_000], hours: [6, 12, 18] },
  { id: 'arena', cost: [130_000, 300_000, 600_000], hours: [6, 12, 18] },
  { id: 'techcenter', cost: [130_000, 300_000, 600_000], hours: [6, 12, 18] },
  { id: 'aipark', cost: [180_000, 400_000, 800_000], hours: [8, 14, 20] },
  { id: 'substation', cost: [120_000, 280_000, 560_000], hours: [6, 12, 18] },
  { id: 'datahub', cost: [100_000, 240_000, 480_000], hours: [6, 10, 14] },
  { id: 'riverwater', cost: [90_000, 210_000, 420_000], hours: [6, 10, 14] },
  { id: 'expocenter', cost: [110_000, 260_000, 520_000], hours: [6, 12, 18] },
  { id: 'hospital', cost: [100_000, 230_000, 460_000], hours: [6, 10, 16] },
  { id: 'biogas', cost: [130_000, 300_000, 600_000], hours: [6, 12, 18] },
  { id: 'chipfab', cost: [170_000, 380_000, 760_000], hours: [8, 14, 20] },
  { id: 'batterypark', cost: [110_000, 250_000, 500_000], hours: [6, 10, 16] },
];
export const MEGA_BY_ID: Record<string, MegaDef> = Object.fromEntries(MEGAS.map((m) => [m.id, m]));
export const MEGA_STAGES = 3;
/** From this career stage (and in every endless game but scenarios and the tutorial). */
export const MEGA_STAGE = 14;

export const megaOpen = (s: SimState) => !s.scenario && s.mode !== 'tutorial' && ((s.mode === 'endless' && calmOpen(s, 'late')) || (s.mode === 'career' && s.stage >= MEGA_STAGE));
/** Finished stages of a project (0–3). */
export const megaStage = (s: SimState, id: MegaId) => s.mega?.[id]?.stage ?? 0;

/** What every finished stage brings: uplink capacity, megawatts of fusion power, hourly income, faster research and training. */
export const CABLE_UP = 0.15, FUSION_W = 2_000_000, SAT_PAY = 1500, SUPER_RES = 0.3, SUPER_TRAIN = 0.15, HYDROGEN_W = 800_000, RING_UP = 0.1,
  WINDPARK_W = 1_200_000, TOWER_PAY = 700, GEO_W = 1_000_000, ACADEMY_RES = 0.15,
  CDN_UP = 0.08, PARK_PAY = 900, SOLARPARK_W = 900_000, MUSEUM_PAY = 450, TIDAL_W = 1_100_000, OBS_RES = 0.1, PUMPED_W = 1_000_000, STATION_PAY = 600,
  RADIO_UP = 0.06, ARENA_PAY = 750, TECH_RES = 0.08, AIPARK_TRAIN = 0.1,
  SUBST_KWH = 0.03, HUB_UP = 0.07, RIVER_KWH = 0.02, EXPOCENTER_PAY = 650,
  HOSPITAL_PAY = 550, BIOGAS_W = 800_000, CHIP_TRAIN = 0.08, BATTPARK_KWH = 0.02;

/** The uplink's capacity with the own submarine cable. */
export const uplinkMbps = (s: SimState) => UPLINK_LEVELS[s.infra.uplink].mbps * (1 + CABLE_UP * megaStage(s, 'cable') + RING_UP * megaStage(s, 'ring') + CDN_UP * megaStage(s, 'cdn') + RADIO_UP * megaStage(s, 'radiolink') + HUB_UP * megaStage(s, 'datahub'));
/** What power costs with the own substation: a few per cent less per stage. */
export const megaKwh = (s: SimState) => 1 - SUBST_KWH * megaStage(s, 'substation') - RIVER_KWH * megaStage(s, 'riverwater') - BATTPARK_KWH * megaStage(s, 'batterypark');
/** The power of the fusion share, the hydrogen store and the offshore wind park in watts (green, like the other plants). */
export const fusionW = (s: SimState) => FUSION_W * megaStage(s, 'fusion') + HYDROGEN_W * megaStage(s, 'hydrogen') + WINDPARK_W * megaStage(s, 'windpark') + GEO_W * megaStage(s, 'geothermal') + SOLARPARK_W * megaStage(s, 'solarpark') + TIDAL_W * megaStage(s, 'tidal') + PUMPED_W * megaStage(s, 'pumped') + BIOGAS_W * megaStage(s, 'biogas') + MERCURY_W * outpost(s, 'merkur');
/** How much faster research runs with the supercomputer and the academy. */
export const megaRes = (s: SimState) => 1 + SUPER_RES * megaStage(s, 'super') + ACADEMY_RES * megaStage(s, 'academy') + OBS_RES * megaStage(s, 'observatory') + TECH_RES * megaStage(s, 'techcenter') + EUROPA_RES * outpost(s, 'europa');
/** How much faster the own AI trains: the supercomputer and the AI park. */
export const megaTrain = (s: SimState) => 1 + SUPER_TRAIN * megaStage(s, 'super') + AIPARK_TRAIN * megaStage(s, 'aipark') + CHIP_TRAIN * megaStage(s, 'chipfab');
/** Fixed hourly income from the satellite and the radio tower. */
export const megaPay = (s: SimState) => SAT_PAY * megaStage(s, 'satellite') + TOWER_PAY * megaStage(s, 'tower') + PARK_PAY * megaStage(s, 'techpark') + MUSEUM_PAY * megaStage(s, 'museum') + STATION_PAY * megaStage(s, 'station') + ARENA_PAY * megaStage(s, 'arena') + EXPOCENTER_PAY * megaStage(s, 'expocenter') + HOSPITAL_PAY * megaStage(s, 'hospital') + STAR_PAY * spaceStars(s);
