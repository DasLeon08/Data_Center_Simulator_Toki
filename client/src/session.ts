// A session is where the game state lives. Solo: the simulation runs right here in the browser.
// Co-op: the server runs it and this client only sends inputs and applies patches (see net.ts).
import { Sim, newGid, toSave, type Cmd, type NewGameOpts, type SaveGame, type SaveMeta, type SimEvent, type SimState, newGame } from '@dcs/shared';

export type SessionStatus = 'local' | 'connecting' | 'online' | 'reconnecting' | 'closed';

export interface Session {
  readonly state: SimState;
  readonly me: string;
  readonly meta: SaveMeta;
  /** Increases whenever the state changed. */
  rev: number;
  status: SessionStatus;
  /** Room code in co-op, null in solo. */
  code: string | null;
  /** Co-op: round trip to the server in milliseconds. */
  latency?: number;
  /** Time-lapse factor; only a local game has one. */
  speed?: number;
  onEvent: (ev: SimEvent) => void;
  send(cmd: Cmd): void;
  update(dt: number): void;
  /** A copy of the current game for saving. */
  snapshot(): SaveGame;
  dispose(): void;
}

const STEP = 0.25;

export class LocalSession implements Session {
  readonly me = 'p1';
  rev = 0;
  status: SessionStatus = 'local';
  code = null;
  onEvent: (ev: SimEvent) => void = () => {};
  readonly sim: Sim;
  meta: SaveMeta;
  private acc = 0;
  private played = 0;
  /** Simulation speed: the time-lapse of solo games (1, 2 or 3), and the debug hook. */
  speed = 1;

  constructor(save: SaveGame, playerName: string) {
    this.meta = save.meta;
    this.sim = new Sim(save.state);
    this.sim.emit = (ev) => { if (ev.e !== 'toast' || !ev.to || ev.to === this.me) this.onEvent(ev); };
    this.sim.addPlayer(this.me, playerName);
  }

  static create(opts: NewGameOpts, name: string, playerName: string): LocalSession {
    const now = Date.now();
    const meta: SaveMeta = { gid: newGid(), name, mode: opts.mode, created: now, updated: now, played: 0 };
    return new LocalSession({ v: 1, meta, state: newGame(opts) }, playerName);
  }

  /** A solo game from a state built elsewhere (a remix). */
  static fromState(state: SimState, name: string, playerName: string): LocalSession {
    const now = Date.now();
    const meta: SaveMeta = { gid: newGid(), name, mode: state.mode, created: now, updated: now, played: 0 };
    return new LocalSession({ v: 1, meta, state }, playerName);
  }

  get state(): SimState { return this.sim.s; }

  send(cmd: Cmd) {
    this.sim.apply(this.me, cmd);
    if (cmd.c !== 'move') this.rev++;
  }

  update(dt: number) {
    this.played += dt;
    this.acc += Math.min(dt, 1) * this.speed;
    let n = 0;
    while (this.acc >= STEP && n++ < 40) { this.sim.step(STEP); this.acc -= STEP; this.rev++; }
    if (this.acc > STEP * 40) this.acc = 0;
  }

  snapshot(): SaveGame {
    this.meta.played += this.played;
    this.played = 0;
    return toSave(this.sim.s, this.meta);
  }

  dispose() { this.status = 'closed'; }
}
