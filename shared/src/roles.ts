// Roles in co-op: each person may take one, with a small advantage for what they themselves do. They count only
// while at least two people play, so a solo game stays as it is. (The office staff help everybody; a role helps
// with one's own hands.)
import type { PlayerRole, SimState } from './types';

export const ROLES: PlayerRole[] = ['tech', 'logi', 'sales', 'lab'];
/** Tech: setups (RAID, system, service) and restores one starts take this share of the time. */
export const ROLE_JOB = 0.75;
/** Logistics: walks this much faster, and orders arrive after this share of the time. */
export const ROLE_WALK = 1.15, ROLE_SHIP = 0.75;
/** Sales: contracts one accepts pay this much more. */
export const ROLE_PAY = 1.05;
/** Research: while somebody with it plays, the team researches this much faster (once, however many have it). */
export const ROLE_RES = 1.1;

/** Roles count with at least two people online. */
export const rolesOn = (s: SimState) => Object.values(s.players).filter((p) => p.on).length >= 2;
/** The role of a person that counts right now, or null. */
export const roleOf = (s: SimState, pid: string): PlayerRole | null => (rolesOn(s) ? s.players[pid]?.role ?? null : null);
/** True when somebody online has this role and it counts. */
export const roleOnline = (s: SimState, r: PlayerRole) => rolesOn(s) && Object.values(s.players).some((p) => p.on && p.role === r);
