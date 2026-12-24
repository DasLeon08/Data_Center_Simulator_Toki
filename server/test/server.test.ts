// The co-op server end to end: real WebSockets against a server on a free local port.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { AddressInfo } from 'node:net';
import { WebSocket } from 'ws';
import { PROTOCOL, SAVE_VERSION, applyPatch, newGame, toSave, type ClientMsg, type SaveGame, type ServerMsg, type SimState } from '@dcs/shared';
import { originCheck, startServer } from '../src/server';

let server: ReturnType<typeof startServer>;
let url = '';

beforeAll(async () => {
  server = startServer({ port: 0, allowedOrigins: 'https://game.example.org' });
  await new Promise<void>((r) => server.http.once('listening', () => r()));
  url = 'ws://localhost:' + (server.http.address() as AddressInfo).port;
});
afterAll(() => server.close());

function save(name = 'Test'): SaveGame {
  const now = Date.now();
  return toSave(newGame({ mode: 'endless', capital: 50000, diff: 0 }), { gid: 'g' + Math.floor(Math.random() * 1e9), name, mode: 'endless', created: now, updated: now, played: 0 });
}

/** A test client that mirrors the state like the browser does. */
class Client {
  ws: WebSocket;
  state!: SimState;
  me = '';
  code = '';
  msgs: ServerMsg[] = [];
  saves: SaveGame[] = [];
  private waiting: { test: (m: ServerMsg) => boolean; done: (m: ServerMsg) => void }[] = [];

  constructor(readonly token: string, origin?: string) {
    this.ws = new WebSocket(url, origin ? { origin } : undefined);
    this.ws.on('message', (d) => {
      const m = JSON.parse(d.toString()) as ServerMsg;
      this.msgs.push(m);
      if (m.t === 'joined') { this.state = m.state; this.me = m.you; this.code = m.code; }
      if (m.t === 'patch') applyPatch(this.state, m.p);
      if (m.t === 'save') this.saves.push(m.save);
      this.waiting = this.waiting.filter((w) => { if (w.test(m)) { w.done(m); return false; } return true; });
    });
  }
  open() { return new Promise<void>((ok, fail) => { this.ws.once('open', () => ok()); this.ws.once('error', fail); }); }
  send(m: ClientMsg) { this.ws.send(JSON.stringify(m)); }
  /** Resolves with the next message that passes the test. */
  next<T extends ServerMsg['t']>(t: T, test: (m: Extract<ServerMsg, { t: T }>) => boolean = () => true) {
    return new Promise<Extract<ServerMsg, { t: T }>>((ok, fail) => {
      const timer = setTimeout(() => fail(new Error('no ' + t + ' message')), 5000);
      this.waiting.push({ test: (m) => m.t === t && test(m as never), done: (m) => { clearTimeout(timer); ok(m as never); } });
    });
  }
  /** Waits until the mirrored state passes the test. */
  async until(test: (s: SimState) => boolean) {
    for (let i = 0; i < 200; i++) { if (this.state && test(this.state)) return; await new Promise((r) => setTimeout(r, 50)); }
    throw new Error('until: the state did not get there in 10 s');
    throw new Error('state never matched');
  }
  close() { this.ws.close(); }
}

async function host(token = 'token-host-1') {
  const c = new Client(token);
  await c.open();
  c.send({ t: 'create', v: PROTOCOL, name: 'Ada', token, save: save() });
  await c.next('joined');
  return c;
}
async function join(code: string, token: string, name = 'Bob') {
  const c = new Client(token);
  await c.open();
  c.send({ t: 'join', v: PROTOCOL, name, token, code });
  return c;
}

describe('co-op server', () => {
  it('answers the health check', async () => {
    const res = await fetch(url.replace('ws', 'http') + '/healthz');
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: true, protocol: PROTOCOL });
  });

  it('only lets listed origins in', async () => {
    const bad = new Client('token-origin-1', 'https://evil.example.org');
    await expect(bad.open()).rejects.toThrow();
    const good = new Client('token-origin-2', 'https://game.example.org');
    await good.open();
    good.close();
    expect(originCheck('')('http://localhost:5173')).toBe(true);
    expect(originCheck('')('https://game.example.org')).toBe(false);
    expect(originCheck('*')('https://anything.example.org')).toBe(true);
    expect(originCheck('https://a.example.org/, https://b.example.org')('https://b.example.org')).toBe(true);
  });

  it('opens a room from an uploaded save and lets a second player join at any time', async () => {
    const a = await host();
    expect(a.code).toMatch(/^[A-Z0-9]{5}$/);
    expect(a.state.money).toBe(50000);
    expect(Object.keys(a.state.players)).toEqual([a.me]);
    const b = await join(a.code, 'token-guest-1');
    await b.next('joined');
    expect(b.me).not.toBe(a.me);
    await a.until((s) => Object.keys(s.players).length === 2);
    expect(a.state.players[b.me].name).toBe('Bob');
    // Both get the co-op achievement, also the one who just came in.
    await a.until(() => a.msgs.some((m) => m.t === 'ev' && m.ev.some((e) => e.e === 'ach' && e.id === 'coop')));
    await b.until(() => b.msgs.some((m) => m.t === 'ev' && m.ev.some((e) => e.e === 'ach' && e.id === 'coop')));
    a.close(); b.close();
  });

  it('runs the simulation on the server and sends the same state to everyone', async () => {
    const a = await host('token-host-2');
    const b = await join(a.code, 'token-guest-2');
    await b.next('joined');
    const t0 = a.state.time;
    a.send({ t: 'cmd', cmd: { c: 'buyRack', room: 'closet', slot: 1 } });
    await a.until((s) => Object.keys(s.racks).length === 2);
    await b.until((s) => Object.keys(s.racks).length === 2 && s.time > t0);
    b.send({ t: 'cmd', cmd: { c: 'move', x: 3.5, z: 2.5, yaw: 1, pitch: 0 } });
    await a.until((s) => s.players[b.me]?.x === 3.5);
    await new Promise((r) => setTimeout(r, 300));
    const strip = (s: SimState) => JSON.stringify(s);
    await a.until((s) => strip(s) === strip(b.state));
    expect(a.state.money).toBeLessThan(50000);
    a.close(); b.close();
  });

  it('sends messages about a refused action to the acting player only', async () => {
    const a = await host('token-host-3');
    const b = await join(a.code, 'token-guest-3');
    await b.next('joined');
    b.send({ t: 'cmd', cmd: { c: 'grab', id: 'nothing' } });
    const ev = await b.next('ev', (m) => m.ev.some((e) => e.e === 'toast'));
    expect(ev.ev.find((e) => e.e === 'toast')).toMatchObject({ key: 'r.gone' });
    await new Promise((r) => setTimeout(r, 250));
    expect(a.msgs.some((m) => m.t === 'ev' && m.ev.some((e) => e.e === 'toast' && e.key === 'r.gone'))).toBe(false);
    a.close(); b.close();
  });

  it('puts down what a player carried when the connection breaks, and takes the player back', async () => {
    const a = await host('token-host-4');
    const b = await join(a.code, 'token-guest-4');
    await b.next('joined');
    const pid = b.me;
    b.send({ t: 'cmd', cmd: { c: 'cableStart', dev: 'pdu:' + Object.keys(b.state.racks)[0], k: 'pwr' } });
    b.send({ t: 'cmd', cmd: { c: 'move', x: 4, z: 3, yaw: 0, pitch: 0 } });
    await a.until((s) => s.players[pid]?.x === 4);
    b.ws.terminate();
    await a.until((s) => s.players[pid]?.on === false && s.players[pid]?.hold === null);
    const b2 = await join(a.code, 'token-guest-4', 'Bob again');
    await b2.next('joined');
    expect(b2.me).toBe(pid);
    await a.until((s) => s.players[pid]?.on === true && s.players[pid]?.name === 'Bob again');
    a.close(); b2.close();
  });

  it('holds four players and turns the fifth away', async () => {
    const a = await host('token-host-5');
    const others = [];
    for (let i = 0; i < 3; i++) { const c = await join(a.code, 'token-many-' + i, 'P' + i); await c.next('joined'); others.push(c); }
    const fifth = await join(a.code, 'token-many-9');
    expect((await fifth.next('error')).code).toBe('full');
    // Somebody leaves for good: the place is free again.
    others[0].send({ t: 'leave' });
    await a.until((s) => Object.values(s.players).filter((p) => p.on).length === 3);
    fifth.send({ t: 'join', v: PROTOCOL, name: 'Eve', token: 'token-many-9', code: a.code });
    await fifth.next('joined');
    expect(Object.keys(fifth.state.players).length).toBe(4);
    for (const c of [a, fifth, ...others]) c.close();
  });

  it('refuses unknown rooms, broken saves and other protocol versions', async () => {
    const c = new Client('token-misc-1');
    await c.open();
    c.send({ t: 'join', v: PROTOCOL, name: 'X', token: 'token-misc-1', code: 'ZZZZZ' });
    expect((await c.next('error')).code).toBe('no_room');
    c.send({ t: 'create', v: PROTOCOL, name: 'X', token: 'token-misc-1', save: { v: 1, state: { money: 'lots' } } as never });
    expect((await c.next('error')).code).toBe('bad_save');
    c.send({ t: 'create', v: PROTOCOL + 1, name: 'X', token: 'token-misc-1', save: save() });
    expect((await c.next('error')).code).toBe('version');
    c.ws.send('not json');
    expect((await c.next('error')).code).toBe('bad_request');
    c.close();
  });

  it('brings a room back under its old code from a player copy, and the second copy joins instead of overwriting', async () => {
    const a = await host('token-host-6');
    const b = await join(a.code, 'token-guest-6');
    await b.next('joined');
    a.send({ t: 'cmd', cmd: { c: 'loan', a: 'take', n: 5000 } });
    await b.until((s) => s.loan === 5000);
    const code = a.code;
    const copyA = toSave(a.state, { ...a.msgs.find((m) => m.t === 'joined')!.meta });
    const copyB = toSave(b.state, { ...copyA.meta });
    copyB.state.money = 1;
    // "Restart": the server forgets everything.
    server.rooms.closeAll();
    const a2 = new Client('token-host-6');
    await a2.open();
    a2.send({ t: 'create', v: PROTOCOL, name: 'Ada', token: 'token-host-6', save: copyA, code });
    const j = await a2.next('joined');
    expect(j.code).toBe(code);
    expect(j.created).toBe(true);
    expect(j.state.loan).toBe(5000);
    const b2 = new Client('token-guest-6');
    await b2.open();
    b2.send({ t: 'create', v: PROTOCOL, name: 'Bob', token: 'token-guest-6', save: copyB, code });
    const j2 = await b2.next('joined');
    expect(j2.created).toBe(false);
    expect(j2.state.money).toBe(j.state.money);
    a2.close(); b2.close();
  });

  it('gives every player a copy of the game after important events', async () => {
    const a = await host('token-host-7');
    const b = await join(a.code, 'token-guest-7');
    await b.next('joined');
    a.send({ t: 'cmd', cmd: { c: 'buyRoom', room: 'roomA' } });
    const s = await b.next('save');
    expect(s.save.state.rooms.roomA.owned).toBe(true);
    expect(s.save.state.players).toEqual({});
    expect(s.save.v).toBe(SAVE_VERSION);
    await a.until(() => a.saves.length > 0);
    a.close(); b.close();
  });
});

describe('duels', () => {
  const token = () => 'duel-' + Math.random().toString(36).slice(2, 12).padEnd(10, 'x');
  const pair = async () => {
    const a = new Client(token()), b = new Client(token()); await Promise.all([a.open(), b.open()]);
    const first = a.next('duel'); a.send({ t: 'duel', v: PROTOCOL, name: 'Ada', token: a.token, id: 'y1999' }); const d = (await first).d;
    const both = a.next('duel', (m) => m.d.on[1]), joined = b.next('duel'); b.send({ t: 'duel', v: PROTOCOL, name: '<b>Bob</b>', token: b.token, code: d.code }); await both;
    return { a, b, d, j: (await joined).d };
  };
  const go = async (a: Client, b: Client) => { const l = [a.next('dgo'), b.next('dgo')]; a.send({ t: 'dready', on: true }); b.send({ t: 'dready', on: true }); return (await Promise.all(l)).map((m) => m.d); };

  it('opens with a code of its own, lets one other in, and starts both with the same seed once both are ready', async () => {
    const { a, b, d, j } = await pair(); expect(d.code).toMatch(/^DU-[A-Z0-9]{5}$/); expect(d).toMatchObject({ id: 'y1999', you: 0, names: ['Ada', ''], live: false }); expect(j).toMatchObject({ you: 1, names: ['Ada', 'bBob/b'] });
    const c = new Client(token()); await c.open(); const no = c.next('error'); c.send({ t: 'duel', v: PROTOCOL, name: 'C', token: c.token, code: d.code }); expect((await no).code).toBe('full'); const gone = c.next('error'); c.send({ t: 'duel', v: PROTOCOL, name: 'C', token: c.token, code: 'DU-XXXXX' }); expect((await gone).code).toBe('no_room'); const old = c.next('error'); c.send({ t: 'duel', v: 1, name: 'C', token: c.token }); expect((await old).code).toBe('version'); c.close();
    const set = b.next('duel', (m) => m.d.id === 'y2007'); a.send({ t: 'dset', id: 'y2007' }); await set; a.send({ t: 'dset', id: 'y1812' as never });
    const [x, y] = await go(a, b); expect(x.seed).toBe(y.seed); expect(x.seed).toBeGreaterThan(0); expect(x).toMatchObject({ id: 'y2007', round: 1, live: true, you: 0 }); expect(y.you).toBe(1); a.close(); b.close();
  });

  it('passes on what the hands do, ends a round when both are done, and deals another one', async () => {
    const { a, b } = await pair(), [s] = await go(a, b), m = { r: 1, i: 0, l: [[4, 'g', 'desk'] as [number, 'g', string]], n: 12, h: 0 };
    const heard = b.next('dm'); a.send({ t: 'dm', m }); expect((await heard).m).toEqual(m);
    a.send({ t: 'dset', id: 'y1970' }); a.send({ t: 'dready', on: true }); a.send({ t: 'dend', round: 7 }); a.send({ t: 'dend', round: 1 });
    const done = a.next('duel', (x) => !x.d.live); b.send({ t: 'dend', round: 1 }); expect((await done).d.id).toBe('y1999'); const [t] = await go(a, b); expect(t.round).toBe(2); expect(t.seed === s.seed && t.seed === 1).toBe(false); a.close(); b.close();
  });

  it('keeps the place of somebody whose line broke, and tells the other when somebody leaves for good', async () => {
    const { a, b, d } = await pair(); await go(a, b); const off = a.next('duel', (m) => !m.d.on[1]); b.close(); expect((await off).d.names[1]).toBe('bBob/b'); a.send({ t: 'dend', round: 1 });
    const b2 = new Client(b.token); await b2.open(); const on = a.next('duel', (m) => m.d.on[1]), me = b2.next('duel'); b2.send({ t: 'duel', v: PROTOCOL, name: 'Bob', token: b.token, code: d.code }); expect((await on).d.live).toBe(true); expect((await me).d).toMatchObject({ you: 1, live: true, round: 1 });
    const left = a.next('duel', (m) => m.d.names[1] === ''); b2.send({ t: 'leave' }); expect((await left).d.live).toBe(false); a.send({ t: 'leave' }); await new Promise((r) => setTimeout(r, 200)); expect(server.rooms.duels.get(d.code)).toBeUndefined(); a.close(); b2.close();
  });
});
