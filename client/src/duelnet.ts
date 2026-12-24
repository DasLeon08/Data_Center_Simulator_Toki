// The line to the other person in a duel. It asks the server for a room, tells it what one's own hands do and hears what
// the other's do. A broken connection is mended quietly while the round goes on.
import { PROTOCOL, readDuelNews, type ClientMsg, type DuelNews, type DuelState, type EraId, type ErrorCode, type ServerMsg } from '@dcs/shared';
import { serverUrl, token } from './net';
import { toki } from './toki';

/** How long the first connection may take (a sleeping server needs up to a minute), and a broken one afterwards. */
const PATIENCE = 90, MEND = 40;

export class DuelLink {
  state: DuelState | null = null;
  status: 'connecting' | 'online' | 'mending' | 'failed' = 'connecting';
  error: ErrorCode | 'offline' | null = null;
  /** Seconds spent waiting for the server. */
  waited = 0;
  onState: () => void = () => {};
  onGo: () => void = () => {};
  onNews: (m: DuelNews) => void = () => {};
  private ws: WebSocket | null = null;
  private retry = -1; private ping = 8; private closed = false;
  private timer: ReturnType<typeof setInterval>;

  constructor(private name: string, private want: { code?: string; id?: EraId }) {
    let last = performance.now();
    this.timer = setInterval(() => { const now = performance.now(); this.tick(Math.min(5, (now - last) / 1000)); last = now; }, 250);
    this.connect();
  }
  static get available() { return !!serverUrl(); }
  get other(): 0 | 1 { return this.state?.you === 0 ? 1 : 0; }

  choose(id: EraId) { this.send({ t: 'dset', id }); }
  ready(on: boolean) { this.send({ t: 'dready', on }); }
  end(round: number) { this.send({ t: 'dend', round }); }
  tell(m: DuelNews) { return this.send({ t: 'dm', m }); }
  close() { if (this.closed) return; this.send({ t: 'leave' }); this.stop(); }
  private stop() { this.closed = true; clearInterval(this.timer); const ws = this.ws; this.ws = null; if (ws) { ws.onopen = ws.onmessage = ws.onclose = null; try { ws.close(); } catch { /* closed already */ } } toki.room(null); }

  private send(m: ClientMsg): boolean { const ws = this.ws; if (!ws || ws.readyState !== WebSocket.OPEN) return false; ws.send(JSON.stringify(m)); return true; }
  private connect() {
    this.retry = -1;
    let ws: WebSocket;
    try { ws = new WebSocket(serverUrl()); } catch { this.retry = 3; return; }
    this.ws = ws;
    ws.onopen = () => { if (this.ws === ws) this.send({ t: 'duel', v: PROTOCOL, name: this.name, token: token(), code: this.state?.code ?? this.want.code, id: this.want.id }); };
    ws.onmessage = (e) => { if (this.ws !== ws || typeof e.data !== 'string') return; let m: ServerMsg; try { m = JSON.parse(e.data); } catch { return; } this.hear(m); };
    ws.onclose = () => { if (this.ws !== ws) return; this.ws = null; if (this.closed || this.status === 'failed') return; if (this.status === 'online') { this.status = 'mending'; this.waited = 0; this.onState(); } this.retry = 1; };
  }
  private tick(dt: number) {
    if (this.status === 'connecting' || this.status === 'mending') { this.waited += dt; if (this.waited > (this.status === 'mending' ? MEND : PATIENCE)) return this.fail('offline'); this.onState(); }
    if (this.retry >= 0 && (this.retry -= dt) < 0) this.connect();
    if (this.status === 'online' && (this.ping -= dt) <= 0) { this.ping = 8; this.send({ t: 'ping', ts: 0 }); }
  }
  private fail(code: ErrorCode | 'offline') { this.status = 'failed'; this.error = code; this.stop(); this.onState(); }
  private hear(m: ServerMsg) {
    if (m.t === 'error') return this.fail(m.code);
    if (m.t === 'duel' || m.t === 'dgo') {
      this.state = m.d; this.status = 'online'; this.waited = 0; toki.room(m.d.code);
      if (m.t === 'dgo') this.onGo(); else this.onState();
    } else if (m.t === 'dm' && this.state) { const n = readDuelNews(m.m, this.state.id); if (n && n.r === this.state.round) this.onNews(n); }
  }
}
