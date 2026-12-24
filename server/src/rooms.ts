// Co-op rooms. A room runs one simulation and is the only authority over it: clients send commands,
// the room answers with state patches. Nothing here is stored: every player keeps a copy of the save,
// and whoever comes back first after a restart opens the room again from that copy.
import {
  Differ, MAX_SAVE_BYTES, PROTOCOL, SaveError, Sim, cleanRoomCode, makeRoomCode, migrate, toSave,
  type ClientMsg, type ErrorCode, type SaveMeta, type ServerMsg, type SimEvent,
} from '@dcs/shared';
import { Duels } from './duels';

export const MAX_PLAYERS = 4;
/** Simulation step in seconds, the same as in the browser. */
const STEP = 0.25;
const SAVE_EVERY = 60;
/** How long an empty room waits for its players to come back, in seconds. */
const EMPTY_TTL = 600;
const MAX_ROOMS = 200;
/** Commands per second a single connection may send before the rest is dropped. */
const CMD_RATE = 80;

/** One connected browser as the rooms see it. */
export interface Conn {
  send(data: string): void;
  close(): void;
  /** Bytes waiting to be sent, to spot a client that cannot keep up. */
  buffered(): number;
}

interface Member { conn: Conn; pid: string; token: string; budget: number }

export class Room {
  readonly sim: Sim;
  readonly meta: SaveMeta;
  private members = new Map<Conn, Member>();
  /** Reconnect tokens of everyone who was ever in this room. They never leave the server. */
  private pids = new Map<string, string>();
  private nextPid = 1;
  private differ = new Differ();
  private events: SimEvent[] = [];
  private acc = 0;
  private dirty = true;
  private sinceSave = 0;
  /** Seconds until a save is pushed because something important happened; null when none is due. */
  private saveIn: number | null = null;
  emptyFor = 0;

  constructor(readonly code: string, save: { meta: SaveMeta; state: Sim['s'] }) {
    this.meta = save.meta;
    this.sim = new Sim(save.state, true);
    this.sim.emit = (ev) => {
      this.events.push(ev);
      if (ev.e === 'save' && this.saveIn === null) this.saveIn = 2;
    };
    this.differ.diff(this.sim.s);
  }

  get size() { return this.members.size; }

  /** Adds a connection. Returns the error code when the room is full. */
  join(conn: Conn, name: string, token: string, created: boolean): ErrorCode | null {
    let pid = this.pids.get(token);
    // The same browser connecting twice (second tab, or a reconnect racing the old socket): the old one goes.
    for (const m of this.members.values()) if (m.token === token) { this.members.delete(m.conn); m.conn.close(); }
    if (!pid) {
      if (this.members.size >= MAX_PLAYERS) return 'full';
      // Make room in the player list: somebody who left for good gives up the place.
      const known = Object.values(this.sim.s.players);
      if (known.length >= MAX_PLAYERS) {
        const gone = known.find((p) => !p.on);
        if (!gone) return 'full';
        this.sim.removePlayer(gone.id);
        for (const [t, p] of this.pids) if (p === gone.id) this.pids.delete(t);
      }
      pid = 'p' + this.nextPid++;
      this.pids.set(token, pid);
    } else if (this.members.size >= MAX_PLAYERS) return 'full';
    this.sim.addPlayer(pid, name);
    // Everybody else first learns about the newcomer; the newcomer then gets the whole state, which is exactly what the differ remembers.
    this.sendPatch('all');
    this.members.set(conn, { conn, pid, token, budget: CMD_RATE });
    this.emptyFor = 0;
    send(conn, { t: 'joined', code: this.code, you: pid, state: this.sim.s, meta: this.meta, created });
    this.sendEvents();
    return null;
  }

  leave(conn: Conn) {
    const m = this.members.get(conn);
    if (!m) return;
    this.members.delete(conn);
    // What the player carried is put down, so nothing is lost with a broken connection.
    this.sim.dropPlayer(m.pid);
    this.dirty = true;
  }

  command(conn: Conn, cmd: unknown) {
    const m = this.members.get(conn);
    if (!m || m.budget < 1) return;
    m.budget--;
    const isMove = !!cmd && typeof cmd === 'object' && (cmd as { c?: unknown }).c === 'move';
    this.sim.apply(m.pid, cmd as never);
    if (!isMove) this.dirty = true;
  }

  /** Advances the room by dt seconds of real time. */
  tick(dt: number) {
    for (const m of this.members.values()) m.budget = Math.min(CMD_RATE, m.budget + CMD_RATE * dt);
    if (this.members.size === 0) { this.emptyFor += dt; return; }
    this.meta.played += dt;
    this.acc += Math.min(dt, 1);
    let n = 0;
    while (this.acc >= STEP && n++ < 8) {
      try { this.sim.step(STEP); } catch (e) { console.error('room', this.code, 'step failed:', (e as Error).message); }
      this.acc -= STEP;
      this.dirty = true;
    }
    if (this.acc > STEP * 8) this.acc = 0;
    this.sendPatch(this.dirty ? 'all' : 'players');
    this.sendEvents();
    this.dirty = false;
    this.sinceSave += dt;
    if (this.saveIn !== null) this.saveIn -= dt;
    if (this.sinceSave >= SAVE_EVERY || (this.saveIn !== null && this.saveIn <= 0)) this.pushSave();
  }

  /** Sends what changed since the last patch. */
  private sendPatch(scope: 'all' | 'players') {
    const p = this.differ.diff(this.sim.s, scope);
    if (p) this.broadcast(JSON.stringify({ t: 'patch', p } satisfies ServerMsg));
  }

  /** Sends the events of the simulation, always after the patch they belong to. */
  private sendEvents() {
    if (!this.events.length) return;
    const evs = this.events;
    this.events = [];
    const common = evs.filter((e) => e.e !== 'save' && !(e.e === 'toast' && e.to));
    const cs = common.length ? JSON.stringify({ t: 'ev', ev: common } satisfies ServerMsg) : '';
    for (const m of this.members.values()) {
      if (cs) m.conn.send(cs);
      // Messages meant for one player ("too far away") go to that player only.
      const own = evs.filter((e) => e.e === 'toast' && e.to === m.pid);
      if (own.length) send(m.conn, { t: 'ev', ev: own });
    }
  }

  /** Every player keeps a copy of the game: this is what survives a restart of the server. */
  pushSave() {
    this.sinceSave = 0;
    this.saveIn = null;
    if (!this.members.size) return;
    this.broadcast(JSON.stringify({ t: 'save', save: toSave(this.sim.s, this.meta) } satisfies ServerMsg));
  }

  private broadcast(data: string) {
    for (const m of this.members.values()) {
      // A client that is far behind is cut off; it reconnects and starts from a full state.
      if (m.conn.buffered() > 4_000_000) { m.conn.close(); continue; }
      m.conn.send(data);
    }
  }

  closeAll() {
    for (const m of this.members.values()) m.conn.close();
    this.members.clear();
  }
}

function send(conn: Conn, msg: ServerMsg) {
  conn.send(JSON.stringify(msg));
}

/** All rooms of this server process. */
export class Rooms {
  private rooms = new Map<string, Room>();
  private where = new Map<Conn, Room>();
  readonly duels = new Duels();

  get count() { return this.rooms.size; }
  get players() { let n = 0; for (const r of this.rooms.values()) n += r.size; return n; }
  get(code: string) { return this.rooms.get(code); }

  /** Handles one message of a client. Text that is not a valid message is answered with an error. */
  handle(conn: Conn, raw: string) {
    let msg: ClientMsg;
    try { msg = JSON.parse(raw); } catch { return send(conn, { t: 'error', code: 'bad_request' }); }
    if (!msg || typeof msg !== 'object' || typeof msg.t !== 'string') return send(conn, { t: 'error', code: 'bad_request' });
    switch (msg.t) {
      case 'ping': return send(conn, { t: 'pong', ts: Number(msg.ts) || 0 });
      case 'cmd': return void this.where.get(conn)?.command(conn, msg.cmd);
      case 'leave': return this.drop(conn, true);
      case 'duel': return this.duel(conn, msg);
      case 'dset': return this.duels.of(conn)?.choose(conn, msg.id);
      case 'dready': return this.duels.of(conn)?.ready(conn, msg.on);
      case 'dend': return this.duels.of(conn)?.end(conn, msg.round);
      case 'dm': return this.duels.of(conn)?.pass(conn, msg.m);
      case 'create': return this.create(conn, msg);
      case 'join': return this.join(conn, msg);
      default: return send(conn, { t: 'error', code: 'bad_request' });
    }
  }

  private hello(conn: Conn, msg: { v: unknown; name: unknown; token: unknown }): { name: string; token: string } | null {
    if (msg.v !== PROTOCOL) { send(conn, { t: 'error', code: 'version' }); return null; }
    if (typeof msg.token !== 'string' || !/^[A-Za-z0-9_-]{8,64}$/.test(msg.token)) { send(conn, { t: 'error', code: 'bad_request' }); return null; }
    return { name: typeof msg.name === 'string' ? msg.name : '', token: msg.token };
  }

  private create(conn: Conn, msg: Extract<ClientMsg, { t: 'create' }>) {
    const who = this.hello(conn, msg);
    if (!who) return;
    // A wanted code is used after a restart, so that the invite links of the others keep working.
    const wanted = msg.code === undefined ? null : cleanRoomCode(msg.code);
    if (msg.code !== undefined && !wanted) return send(conn, { t: 'error', code: 'bad_request' });
    const existing = wanted ? this.rooms.get(wanted) : undefined;
    // Somebody else was faster in bringing the room back: join theirs, the uploaded save is not needed.
    if (existing) return this.enter(conn, existing, who, false);
    if (this.rooms.size >= MAX_ROOMS) return send(conn, { t: 'error', code: 'busy' });
    let save;
    try {
      if (JSON.stringify(msg.save ?? null).length > MAX_SAVE_BYTES) throw new SaveError('too_big');
      save = migrate(msg.save);
      if (save.state.mode === 'tutorial') throw new SaveError('tutorial');
    } catch { return send(conn, { t: 'error', code: 'bad_save' }); }
    let code = wanted ?? makeRoomCode();
    while (this.rooms.has(code)) code = makeRoomCode();
    const room = new Room(code, save);
    this.rooms.set(code, room);
    this.enter(conn, room, who, true);
  }

  private join(conn: Conn, msg: Extract<ClientMsg, { t: 'join' }>) {
    const who = this.hello(conn, msg);
    if (!who) return;
    const code = cleanRoomCode(msg.code);
    const room = code ? this.rooms.get(code) : undefined;
    if (!room) return send(conn, { t: 'error', code: 'no_room' });
    this.enter(conn, room, who, false);
  }

  private duel(conn: Conn, msg: Extract<ClientMsg, { t: 'duel' }>) {
    const who = this.hello(conn, msg);
    if (!who) return;
    const code = msg.code === undefined ? null : cleanRoomCode(msg.code);
    if (msg.code !== undefined && !code) return send(conn, { t: 'error', code: 'bad_request' });
    this.leaveRoom(conn);
    const err = this.duels.enter(conn, who.name, who.token, code, msg.id);
    if (err) send(conn, { t: 'error', code: err });
  }

  private enter(conn: Conn, room: Room, who: { name: string; token: string }, created: boolean) {
    this.drop(conn, true);
    const err = room.join(conn, who.name, who.token, created);
    if (err) return send(conn, { t: 'error', code: err });
    this.where.set(conn, room);
  }

  /** The connection is gone, or the player left for good (`gone`: a place in a duel is not kept then). */
  drop(conn: Conn, gone = false) { this.duels.drop(conn, gone); this.leaveRoom(conn); }
  private leaveRoom(conn: Conn) {
    const room = this.where.get(conn);
    if (!room) return;
    this.where.delete(conn);
    room.leave(conn);
  }

  tick(dt: number) {
    this.duels.tick(dt);
    for (const [code, room] of this.rooms) {
      room.tick(dt);
      if (room.size === 0 && room.emptyFor > EMPTY_TTL) this.rooms.delete(code);
    }
  }

  closeAll() {
    this.duels.closeAll();
    for (const r of this.rooms.values()) r.closeAll();
    this.rooms.clear();
    this.where.clear();
  }
}
