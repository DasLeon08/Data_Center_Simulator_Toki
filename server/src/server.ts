// Co-op server: one small Node process with WebSockets. It keeps nothing on disk, so it may be
// restarted or put to sleep at any time. The settings are passed in (see index.ts).
import { createServer } from 'node:http';
import { WebSocketServer, type WebSocket } from 'ws';
import { MAX_SAVE_BYTES, PROTOCOL } from '@dcs/shared';
import { Rooms, type Conn } from './rooms';

/** Patches go out up to 20 times per second; the simulation itself steps four times per second. */
const TICK_MS = 50;
const HEARTBEAT_MS = 25_000;

export interface ServerOptions { port: number; allowedOrigins: string }

/** Turns the ALLOWED_ORIGINS setting into a check. Without a setting only pages served from localhost may connect. */
export function originCheck(setting: string): (origin: string | undefined) => boolean {
  const list = setting.split(',').map((s) => s.trim().replace(/\/+$/, '').toLowerCase()).filter(Boolean);
  if (list.includes('*')) return () => true;
  return (origin) => {
    // No Origin header: not a browser (health checks, tests). Browsers always send one.
    if (!origin) return true;
    const o = origin.toLowerCase();
    if (list.length) return list.includes(o);
    try { return new URL(o).hostname === 'localhost'; } catch { return false; }
  };
}

export function startServer(opts: ServerOptions) {
  const rooms = new Rooms();
  const allowed = originCheck(opts.allowedOrigins);
  const started = Date.now();

  const http = createServer((req, res) => {
    const path = (req.url ?? '/').split('?')[0];
    if (path === '/healthz' || path === '/') {
      res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store', 'access-control-allow-origin': '*' });
      res.end(JSON.stringify({ ok: true, protocol: PROTOCOL, rooms: rooms.count, duels: rooms.duels.count, players: rooms.players, uptime: Math.round((Date.now() - started) / 1000) }));
      return;
    }
    res.writeHead(404, { 'content-type': 'text/plain' }).end('not found');
  });

  const wss = new WebSocketServer({ noServer: true, maxPayload: MAX_SAVE_BYTES + 100_000, perMessageDeflate: { threshold: 2048 } });
  http.on('upgrade', (req, socket, head) => {
    if (!allowed(req.headers.origin)) {
      socket.write('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
      socket.destroy();
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req));
  });

  const alive = new WeakSet<WebSocket>();
  wss.on('connection', (ws: WebSocket) => {
    alive.add(ws);
    const conn: Conn = {
      send: (data) => { if (ws.readyState === ws.OPEN) ws.send(data); },
      close: () => ws.close(),
      buffered: () => ws.bufferedAmount,
    };
    ws.on('pong', () => alive.add(ws));
    ws.on('message', (data, isBinary) => {
      if (isBinary) return;
      try { rooms.handle(conn, data.toString()); } catch (e) { console.error('message failed:', (e as Error).message); }
    });
    ws.on('close', () => rooms.drop(conn));
    ws.on('error', () => ws.terminate());
  });

  let last = Date.now();
  const loop = setInterval(() => {
    const now = Date.now();
    const dt = Math.min(1, (now - last) / 1000);
    last = now;
    try { rooms.tick(dt); } catch (e) { console.error('tick failed:', (e as Error).message); }
  }, TICK_MS);
  // Connections that died without saying goodbye are noticed here.
  const heartbeat = setInterval(() => {
    for (const ws of wss.clients) {
      if (!alive.has(ws)) { ws.terminate(); continue; }
      alive.delete(ws);
      ws.ping();
    }
  }, HEARTBEAT_MS);

  http.listen(opts.port);
  return {
    http, rooms,
    close: () => new Promise<void>((done) => {
      clearInterval(loop); clearInterval(heartbeat);
      rooms.closeAll();
      for (const ws of wss.clients) ws.terminate();
      wss.close(() => http.close(() => done()));
    }),
  };
}
