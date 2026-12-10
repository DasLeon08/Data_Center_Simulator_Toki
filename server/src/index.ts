import { createServer } from 'node:http';
import { PROTOCOL } from '@dcs/shared';

// Placeholder of checkpoint 1: health endpoint only. Rooms and WebSockets follow in checkpoint 6.
const port = Number(process.env.PORT) || 8787;
createServer((req, res) => {
  if (req.url === '/healthz') {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ok: true, protocol: PROTOCOL }));
    return;
  }
  res.writeHead(404).end();
}).listen(port, () => console.log(`listening on ${port}`));
