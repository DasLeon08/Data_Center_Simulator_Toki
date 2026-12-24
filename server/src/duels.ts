// Duels in the time travel. The server knows who is there, deals the same seed to both and passes on what they do; the
// rounds themselves are worked out in the two browsers. Nothing is stored.
import { DUEL_PRE, ERA_BY_ID, isDuelCode, makeRoomCode, type DuelState, type EraId, type ErrorCode, type ServerMsg } from '@dcs/shared';
import type { Conn } from './rooms';

const MAX_DUELS = 200;
/** How long a place is kept for somebody whose connection broke, and how long an empty duel stays, in seconds. */
const SEAT_TTL = 45, EMPTY_TTL = 120;
/** Messages per second one side may send, and the longest one passed on (a whole round sent again after a break). */
const RATE = 40, MAX_NEWS = 400_000;

interface Seat { token: string; name: string; conn: Conn | null; ready: boolean; away: number; budget: number }
export class Duel {
  seats: [Seat | null, Seat | null] = [null, null];
  round = 0; live = false; seed = 0; empty = 0;
  private ended = new Set<number>();
  constructor(readonly code: string, public id: EraId) {}
  get size() { return this.seats.filter((s) => s?.conn).length; }
  state(you: 0 | 1): DuelState {
    const [a, b] = this.seats;
    return { code: this.code, id: this.id, you, names: [a?.name ?? '', b?.name ?? ''], on: [!!a?.conn, !!b?.conn], ready: [!!a?.ready, !!b?.ready], round: this.round, live: this.live, seed: this.seed };
  }
  tell(t: 'duel' | 'dgo' = 'duel') { this.seats.forEach((s, i) => s?.conn?.send(JSON.stringify({ t, d: this.state(i as 0 | 1) } satisfies ServerMsg))); }
  seat(conn: Conn) { return this.seats.findIndex((s) => s?.conn === conn); }

  join(conn: Conn, name: string, token: string): ErrorCode | null {
    let i = this.seats.findIndex((s) => s?.token === token);
    if (i >= 0) { const old = this.seats[i]!; if (old.conn && old.conn !== conn) old.conn.close(); }
    else { i = this.seats.findIndex((s) => !s || (!s.conn && !this.live)); if (i < 0) return 'full'; }
    const was = this.seats[i];
    this.seats[i] = { token, name: name.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 20) || '?', conn, ready: false, away: 0, budget: RATE };
    // Somebody new on this side: what was played before belongs to somebody else.
    if (was?.token !== token) this.live = false;
    this.empty = 0; this.tell();
    return null;
  }
  leave(conn: Conn, forGood: boolean) {
    const i = this.seat(conn); if (i < 0) return;
    if (forGood) { this.seats[i] = null; this.live = false; for (const s of this.seats) if (s) s.ready = false; } else { this.seats[i]!.conn = null; this.seats[i]!.ready = false; }
    this.tell();
  }
  /** Either side can propose another chapter between the rounds; both have to be ready for it then. */
  choose(conn: Conn, id: unknown) { if (this.live || this.seat(conn) < 0 || typeof id !== 'string' || !(id in ERA_BY_ID)) return; this.id = id as EraId; for (const s of this.seats) if (s) s.ready = false; this.tell(); }
  ready(conn: Conn, on: unknown) {
    const s = this.seats[this.seat(conn)]; if (!s || this.live) return;
    s.ready = on === true;
    if (!this.seats.every((x) => x?.conn && x.ready)) return this.tell();
    this.round++; this.live = true; this.ended.clear(); this.seed = 1 + Math.floor(Math.random() * 1e6);
    for (const x of this.seats) x!.ready = false;
    this.tell('dgo');
  }
  /** A side is done with the round; once both are, the next one can be agreed on. */
  end(conn: Conn, round: unknown) {
    const i = this.seat(conn); if (i < 0 || !this.live || round !== this.round) return;
    this.ended.add(i);
    // Somebody whose line broke may still come back and finish; the seat runs out by itself.
    if (this.seats.every((s, k) => this.ended.has(k) || !s)) { this.live = false; this.tell(); }
  }
  pass(conn: Conn, m: unknown) {
    const i = this.seat(conn), s = this.seats[i]; if (!s || s.budget < 1) return;
    s.budget--;
    if (!m || typeof m !== 'object') return;
    const text = JSON.stringify({ t: 'dm', m }); if (text.length > MAX_NEWS) return;
    const o = this.seats[1 - i]?.conn; if (!o) return;
    if (o.buffered() > 2_000_000) o.close(); else o.send(text);
  }
  tick(dt: number) {
    this.empty = this.size ? 0 : this.empty + dt;
    this.seats.forEach((s, i) => {
      if (!s) return;
      s.budget = Math.min(RATE, s.budget + RATE * dt);
      if (!s.conn && (s.away += dt) > SEAT_TTL) { this.seats[i] = null; this.live = false; this.tell(); }
    });
  }
}

export class Duels {
  private all = new Map<string, Duel>();
  private where = new Map<Conn, Duel>();
  get count() { return this.all.size; }
  get(code: string) { return this.all.get(code); }
  of(conn: Conn) { return this.where.get(conn); }

  /** Opens a duel (no code) or joins one. */
  enter(conn: Conn, name: string, token: string, code: string | null, id: unknown): ErrorCode | null {
    let d = code ? this.all.get(code) : undefined;
    if (code && (!isDuelCode(code) || !d)) return 'no_room';
    if (!d) {
      if (this.all.size >= MAX_DUELS) return 'busy';
      let c = DUEL_PRE + makeRoomCode(); while (this.all.has(c)) c = DUEL_PRE + makeRoomCode();
      d = new Duel(c, typeof id === 'string' && id in ERA_BY_ID ? (id as EraId) : 'y1970');
      this.all.set(c, d);
    }
    if (this.where.get(conn) !== d) this.drop(conn, true);
    const err = d.join(conn, name, token);
    if (!err) this.where.set(conn, d);
    return err;
  }
  drop(conn: Conn, forGood: boolean) { const d = this.where.get(conn); if (!d) return; this.where.delete(conn); d.leave(conn, forGood); if (!d.seats.some(Boolean)) this.all.delete(d.code); }
  tick(dt: number) { for (const [c, d] of this.all) { d.tick(dt); if (d.empty > EMPTY_TTL || !d.seats.some(Boolean)) this.all.delete(c); } }
  closeAll() { for (const c of this.where.keys()) c.close(); this.all.clear(); this.where.clear(); }
}
