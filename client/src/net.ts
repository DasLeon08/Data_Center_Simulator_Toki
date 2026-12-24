// Co-op: the connection to the server. The server runs the simulation; this side sends inputs,
// mirrors the state from patches and keeps a copy of the game for the day the server forgets it.
import {
  PROTOCOL, applyPatch, cleanRoomCode, isDuelCode, toSave,
  type ClientMsg, type Cmd, type ErrorCode, type SaveGame, type SaveMeta, type ServerMsg, type SimEvent, type SimState,
} from '@dcs/shared';
import type { Game, NetApi } from './game';
import { btn, h } from './dom';
import { t } from './i18n';
import type { Session, SessionStatus } from './session';
import { readSlot } from './storage';
import { toki } from './toki';

/** The address comes from the build setting only. http(s) addresses are accepted and turned into ws(s). */
export function serverUrl(): string {
  const raw = (import.meta.env.VITE_SERVER_URL ?? '').trim().replace(/\/+$/, '');
  if (!raw) return '';
  return raw.replace(/^http(s?):\/\//i, 'ws$1://');
}

/** A random id that lets the server recognise this browser after a reconnect. It is not shown to anybody. */
export function token(): string {
  const KEY = 'dcs.token';
  try {
    const old = localStorage.getItem(KEY);
    if (old && /^[A-Za-z0-9_-]{8,64}$/.test(old)) return old;
  } catch { /* blocked storage: a token for this visit */ }
  const bytes = new Uint8Array(18);
  crypto.getRandomValues(bytes);
  const tok = Array.from(bytes, (b) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'[b & 63]).join('');
  try { localStorage.setItem(KEY, tok); } catch { /* see above */ }
  return tok;
}

export class RemoteSession implements Session {
  state: SimState;
  me: string;
  meta: SaveMeta;
  rev = 0;
  status: SessionStatus = 'online';
  code: string | null;
  /** Round trip to the server in milliseconds. */
  latency = 0;
  onEvent: (ev: SimEvent) => void = () => {};

  constructor(joined: Extract<ServerMsg, { t: 'joined' }>, private out: (m: ClientMsg) => void, private onDispose: () => void) {
    this.state = joined.state;
    this.me = joined.you;
    this.meta = joined.meta;
    this.code = joined.code;
  }

  send(cmd: Cmd) { if (this.status === 'online') this.out({ t: 'cmd', cmd }); }
  /** Nothing to compute here: the server runs the simulation. */
  update() {}
  snapshot(): SaveGame { return toSave(this.state, this.meta); }
  dispose() {
    if (this.status === 'closed') return;
    this.status = 'closed';
    this.onDispose();
  }
}

type Intent = { t: 'create'; save: SaveGame; code?: string } | { t: 'join'; code: string };

/** How long the first connection may take: a sleeping server needs up to a minute to wake up. */
const CONNECT_PATIENCE = 90;

export class Net implements NetApi {
  readonly available: boolean;
  pendingCode = '';
  private url = serverUrl();
  private ws: WebSocket | null = null;
  private ses: RemoteSession | null = null;
  private intent: Intent | null = null;
  /** Keeps the player where they stand when a running solo game is opened for others. */
  private keepPlace = false;
  private retryIn = -1;
  private tries = 0;
  private waited = 0;
  private pingIn = 2;

  constructor(private game: Game) {
    this.available = !!this.url;
    this.pendingCode = cleanRoomCode(toki.inviteCode()) ?? '';
    // Toki's "play together" button: open a room unless we are in one already.
    toki.onHost(() => this.hostFromToki());
    // A timer of its own: the connection has to be looked after in the menu and in a background tab too.
    let last = performance.now();
    setInterval(() => {
      const now = performance.now();
      this.tick(Math.min(5, (now - last) / 1000));
      last = now;
    }, 250);
  }

  // ---------------------------------------------------------------- menu actions

  host(slot: number) {
    if (!this.guard()) return;
    const save = readSlot(slot);
    if (!save) return;
    if (this.game.session) this.game.app.quit();
    this.keepPlace = false;
    this.begin({ t: 'create', save });
  }

  hostCurrent() {
    const ses = this.game.session;
    if (!this.guard() || !ses || ses.status !== 'local' || ses.state.mode === 'tutorial') return;
    this.game.app.save();
    this.keepPlace = true;
    this.begin({ t: 'create', save: ses.snapshot() });
  }

  join(code: string) {
    if (!this.guard()) return;
    const c = cleanRoomCode(code);
    if (!c) return this.fail('bad_request');
    // The same links and codes lead into duels.
    if (isDuelCode(c)) { this.pendingCode = ''; clearInviteParam(); this.game.ui.openDuel(c); return; }
    if (this.game.session) this.game.app.quit();
    this.keepPlace = false;
    this.begin({ t: 'join', code: c });
  }

  leave() {
    this.send({ t: 'leave' });
    this.game.app.quit();
  }

  private hostFromToki() {
    const ses = this.game.session;
    if (this.ses || this.intent) return;
    if (!this.available) { this.game.ui.toast(t('menu.noServer'), 'warn'); return; }
    if (ses && ses.state.mode !== 'tutorial') return this.hostCurrent();
    if (ses) this.game.app.quit();
    const slot = this.game.app.slotForHosting();
    if (slot >= 0) this.host(slot);
    else this.game.ui.toast(t('net.noSlot'), 'warn');
  }

  private guard(): boolean {
    if (!this.available) { this.game.ui.toast(t('menu.noServer'), 'warn'); return false; }
    return true;
  }

  // ---------------------------------------------------------------- connection

  private begin(intent: Intent) {
    this.cancel();
    this.intent = intent;
    this.tries = 0;
    this.waited = 0;
    this.showConnecting();
    this.connect();
  }

  /** Gives up a connection attempt that has not led into a game yet. */
  private cancel() {
    this.intent = null;
    this.retryIn = -1;
    this.closeSocket();
  }

  private closeSocket() {
    const ws = this.ws;
    this.ws = null;
    if (ws) { ws.onopen = ws.onmessage = ws.onclose = ws.onerror = null; try { ws.close(); } catch { /* already closed */ } }
  }

  private connect() {
    this.closeSocket();
    this.retryIn = -1;
    this.tries++;
    let ws: WebSocket;
    try { ws = new WebSocket(this.url); } catch { this.retryIn = 3; return; }
    this.ws = ws;
    ws.onopen = () => {
      if (this.ws !== ws) return;
      const name = this.game.app.playerName();
      const ses = this.ses;
      // Back after a broken connection: ask for our place in the room again.
      if (ses) this.send({ t: 'join', v: PROTOCOL, name, token: token(), code: ses.code ?? '' });
      else if (this.intent?.t === 'create') this.send({ t: 'create', v: PROTOCOL, name, token: token(), save: this.intent.save, code: this.intent.code });
      else if (this.intent) this.send({ t: 'join', v: PROTOCOL, name, token: token(), code: this.intent.code });
    };
    ws.onmessage = (e) => {
      if (this.ws !== ws || typeof e.data !== 'string') return;
      let msg: ServerMsg;
      try { msg = JSON.parse(e.data); } catch { return; }
      this.onMessage(msg);
    };
    ws.onclose = () => { if (this.ws === ws) this.onLost(); };
    ws.onerror = () => { /* onclose follows */ };
  }

  private send(m: ClientMsg) {
    const ws = this.ws;
    if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(m));
  }

  private onLost() {
    this.ws = null;
    if (this.ses) {
      this.ses.status = 'reconnecting';
      this.retryIn = Math.min(5, 0.5 + this.tries);
    } else if (this.intent) {
      if (this.waited > CONNECT_PATIENCE) return this.fail('offline');
      this.retryIn = Math.min(5, 1 + this.tries);
    }
  }

  private tick(dt: number) {
    if (this.intent && !this.ses) this.waited += dt;
    if (this.retryIn >= 0) {
      this.retryIn -= dt;
      if (this.retryIn < 0) this.connect();
    }
    const ses = this.ses;
    if (ses && ses.status === 'online') {
      this.pingIn -= dt;
      if (this.pingIn <= 0) { this.pingIn = 3; this.send({ t: 'ping', ts: Math.round(performance.now()) }); }
    }
  }

  private onMessage(msg: ServerMsg) {
    const ses = this.ses;
    switch (msg.t) {
      case 'joined': return this.onJoined(msg);
      case 'patch':
        if (!ses) return;
        applyPatch(ses.state, msg.p);
        // Steps of other players alone do not need the scene rebuilt: the view reads positions every frame.
        if (msg.p.g || msg.p.d || !onlyMoves(msg.p.u)) ses.rev++;
        else this.moved(ses, msg.p.u!.players);
        return;
      case 'ev':
        if (ses) for (const ev of msg.ev) ses.onEvent(ev);
        return;
      case 'save':
        if (!ses) return;
        ses.meta = msg.save.meta;
        this.game.app.storeCopy(msg.save);
        return;
      case 'pong':
        if (ses) ses.latency = Math.max(0, Math.round(performance.now() - msg.ts));
        return;
      case 'error': return this.onError(msg.code);
    }
  }

  /** Remembers what each player held, so a patch that changes it is recognised as more than a step. */
  private holds = new Map<string, string>();
  private moved(ses: RemoteSession, players: Record<string, unknown>) {
    for (const id of Object.keys(players)) {
      const p = ses.state.players[id];
      const sig = p ? `${p.on}|${p.name}|${p.hold?.k ?? ''}${p.hold?.id ?? ''}` : '';
      if (this.holds.get(id) !== sig) { this.holds.set(id, sig); ses.rev++; }
    }
  }

  private onJoined(msg: Extract<ServerMsg, { t: 'joined' }>) {
    this.tries = 0;
    this.retryIn = -1;
    this.holds.clear();
    toki.room(msg.code);
    const old = this.ses;
    if (old) {
      // Reconnected: take over the state of the server as a whole.
      old.state = msg.state; old.me = msg.you; old.meta = msg.meta; old.code = msg.code;
      old.status = 'online';
      old.rev++;
      this.game.resync();
      this.game.ui.toast(t(msg.created ? 'net.restored' : 'net.back'), 'good');
      return;
    }
    this.intent = null;
    const ses: RemoteSession = new RemoteSession(msg, (m) => this.send(m), () => this.onDisposed(ses));
    this.ses = ses;
    this.game.app.beginRemote(ses, !this.keepPlace);
    this.game.ui.toast(t(msg.created ? 'net.opened' : 'net.joined', { code: msg.code }), 'good');
    if (this.pendingCode) { this.pendingCode = ''; clearInviteParam(); }
  }

  private onError(code: ErrorCode) {
    const ses = this.ses;
    if (ses) {
      // The server restarted and forgot the room: open it again under the same code from our copy.
      if (code === 'no_room') return this.send({ t: 'create', v: PROTOCOL, name: this.game.app.playerName(), token: token(), save: ses.snapshot(), code: ses.code ?? undefined });
      // Anything else ends the co-op game; the copy stays in the save slot.
      this.game.app.quit();
      return this.fail(code);
    }
    this.fail(code);
  }

  /** The game dropped the session (quit, or another game started). */
  private onDisposed(ses: RemoteSession) {
    if (this.ses !== ses) return;
    this.ses = null;
    this.retryIn = -1;
    this.closeSocket();
    toki.room(null);
  }

  // ---------------------------------------------------------------- panels

  private showConnecting() {
    const ui = this.game.ui;
    ui.show({
      id: 'net', title: t('net.connecting'), icon: 'team', sticky: true,
      render: (body) => {
        body.appendChild(h('p', null, t(this.intent?.t === 'join' ? 'net.joining' : 'net.opening')));
        if (this.waited > 6) body.appendChild(h('p', { class: 'dim small' }, t('net.waking', { n: Math.round(this.waited) })));
        body.appendChild(h('div', { class: 'row' }, btn(t('ui.cancel'), () => { this.cancel(); this.backToWhereWeWere(); }, { cls: 'big', id: 'net-cancel' })));
      },
    });
  }

  private fail(code: ErrorCode | 'offline') {
    const ui = this.game.ui;
    const wasJoin = this.intent?.t === 'join';
    this.cancel();
    if (this.pendingCode) { this.pendingCode = ''; clearInviteParam(); }
    ui.show({
      id: 'net', title: t('net.failed'), icon: 'warn', sticky: true,
      render: (body) => {
        body.appendChild(h('p', null, t('net.err.' + code)));
        if (code === 'no_room' && wasJoin) body.appendChild(h('p', { class: 'dim small' }, t('net.noRoomHelp')));
        body.appendChild(h('div', { class: 'row' }, btn(t('ui.back'), () => this.backToWhereWeWere(), { cls: 'big primary', id: 'net-back' })));
      },
    });
  }

  /** Back into the running solo game if there is one, else to the main menu. */
  private backToWhereWeWere() {
    if (this.game.session) this.game.ui.close(); else this.game.ui.openMainMenu();
  }
}

/** True when a patch only carries player entities (the frequent position updates). */
function onlyMoves(u: Record<string, Record<string, unknown>> | undefined): boolean {
  if (!u) return true;
  const keys = Object.keys(u);
  return keys.length === 1 && keys[0] === 'players';
}

/** Removes ?room= from the address, so that a reload does not join again by itself. */
export function clearInviteParam() {
  try {
    const u = new URL(location.href);
    if (!u.searchParams.has('room')) return;
    u.searchParams.delete('room');
    history.replaceState(null, '', u.pathname + u.search + u.hash);
  } catch { /* not important */ }
}
