// Takes the cover picture and the screenshots for Toki from the running game.
//
//   npm run build && node scripts/media.mjs && npm run build
//
// Needs Playwright with Chromium (npm i -D playwright && npx playwright install chromium); it is deliberately
// not a dependency of the project. The pictures are written to client/public/media and so end up in the build.
// The scene is scripts/showcase-save.json: a career played to the end, with the hall filled up for the picture.
import { createReadStream, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
// require() also finds a globally installed Playwright (NODE_PATH).
const { chromium, devices } = createRequire(import.meta.url)('playwright');

const root = fileURLToPath(new URL('..', import.meta.url));
const DIST = join(root, 'client/dist');
const OUT = join(root, 'client/public/media');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.json': 'application/json' };
if (!existsSync(join(DIST, 'index.html'))) throw new Error('Build the client first: npm run build');
mkdirSync(OUT, { recursive: true });

const srv = createServer((req, rsp) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  const f = join(DIST, p);
  if (!f.startsWith(DIST) || !existsSync(f)) { rsp.writeHead(404); rsp.end(); return; }
  rsp.writeHead(200, { 'content-type': MIME[extname(f)] ?? 'application/octet-stream' });
  createReadStream(f).pipe(rsp);
});
await new Promise((r) => srv.listen(0, 'localhost', r));
const url = 'http://localhost:' + srv.address().port + '/?debug';
const save = JSON.parse(readFileSync(join(root, 'scripts/showcase-save.json'), 'utf8'));
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });

/** Opens the game with the showcase save loaded, in English. */
async function open(ctxOpts) {
  const ctx = await browser.newContext({ locale: 'en-US', ...ctxOpts });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('page error:', e.message));
  await page.goto(url);
  await page.waitForFunction(() => !!window.__dcs);
  await page.evaluate((s) => {
    const { app, game, settings } = window.__dcs;
    settings.tutorialSeen = true; settings.sound = false;
    app.loadSave(s);
    if (game.ui.panel) game.ui.close();
    // Stand in front of the first matching thing and look at it; returns its prompt actions.
    window.aim = (pred) => {
      game.interact.rebuild(game.session.state, -999 - Math.random());
      const e = game.interact.boxes.find((x) => pred(x.t));
      if (!e) return null;
      const b = e.box, cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, cz = (b.z0 + b.z1) / 2;
      for (const d of [1.0, 1.4, 1.8, 0.7]) for (const [ox, oz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        const p = game.player; p.x = cx + ox * d; p.z = cz + oz * d;
        const dx = cx - p.x, dz = cz - p.z;
        p.yaw = Math.atan2(-dx, -dz); p.pitch = Math.atan2(cy - 1.65, Math.hypot(dx, dz));
        game.session.send({ c: 'move', x: p.x, z: p.z, yaw: p.yaw, pitch: p.pitch });
        game.refreshPrompt();
        if (game.hit && pred(game.hit.t) && game.prompt) return game.prompt.actions;
      }
      return null;
    };
    window.act = (pred, slot) => { const a = window.aim(pred)?.find((x) => x.slot === slot); if (a) a.run(); return !!a; };
    window.stand = (x, z, tx, tz, pitch = -0.06) => { const p = game.player; p.x = x; p.z = z; p.yaw = Math.atan2(-(tx - x), -(tz - z)); p.pitch = pitch; game.session.send({ c: 'move', x, z, yaw: p.yaw, pitch }); };
  }, save);
  await page.waitForTimeout(1200);
  return page;
}
const shot = async (page, name) => { await page.waitForTimeout(600); await page.screenshot({ path: join(OUT, name), type: 'jpeg', quality: 86 }); console.log('wrote', name); };
const desktop = { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 };

// --- Cover: the aisle of the hall, without interface, with the title.
{
  const page = await open(desktop);
  await page.evaluate(() => {
    window.stand(13.1, 12, 24, 12);
    document.getElementById('ui').style.display = 'none';
    const el = document.createElement('div');
    el.style.cssText = 'position:fixed;inset:0;z-index:999;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;background:radial-gradient(ellipse at center,rgba(5,10,22,.82) 0%,rgba(5,10,22,.55) 45%,rgba(5,10,22,.15) 100%);font-family:Inter,system-ui,sans-serif';
    el.innerHTML = '<div style="font-size:88px;font-weight:800;color:#f1f5f9;letter-spacing:-2px;line-height:1.05;text-shadow:0 4px 30px rgba(0,0,0,.6)">Data Center<br><span style="color:#38bdf8">Simulator</span></div>'
      + '<div style="font-size:24px;font-weight:600;color:#cbd5e1;margin-top:22px;text-shadow:0 2px 12px rgba(0,0,0,.7)">Build it. Rack it. Cable it. Keep it running.</div>';
    document.body.appendChild(el);
  });
  await shot(page, 'cover.jpg');
  await page.context().close();
}

// --- Screenshots with the interface.
{
  const page = await open(desktop);
  // 1: in the aisle, looking at a server.
  await page.evaluate(() => window.stand(16.6, 12.5, 18.4, 10.4, 0.02));
  await shot(page, 'shot-1.jpg');

  // 2: the workbench with a server that cannot start, and the reasons on its screen.
  await page.evaluate(() => {
    const s = window.__dcs.game.session.state;
    for (const p of ['case2u', 'mb_a2', 'cpu_a16', 'cpu_v12', 'ram4_32', 'ram5_64', 'ssd2', 'nvme1', 'psu300', 'psu800', 'nic10']) s.inv[p] = (s.inv[p] ?? 0) + (p.startsWith('ram') || p === 'ssd2' ? 4 : 1);
    window.__dcs.game.session.rev++;
    window.act((t) => t.k === 'bench', 'E');
  });
  await page.waitForTimeout(400);
  const click = async (sel) => { await page.locator(sel).first().click(); await page.waitForTimeout(120); };
  await click('[data-id="new-case2u"]');
  for (const p of ['mb_a2', 'cpu_a16', 'ram4_32', 'ram4_32', 'ram5_64', 'ssd2', 'ssd2', 'ssd2', 'nic10', 'psu300']) await click(`[data-id="add-${p}"]`);
  await click('[data-id="test"]');
  await page.evaluate(() => { document.querySelectorAll('.toast').forEach((e) => e.remove()); document.querySelector('[data-id="post"]').scrollIntoView({ block: 'end' }); });
  await shot(page, 'shot-2.jpg');
  await page.evaluate(() => window.__dcs.game.ui.close());

  // 3: the screen of a storage server with its RAID choices.
  await page.evaluate(() => {
    const s = window.__dcs.game.session.state;
    const sv = Object.values(s.servers).find((v) => v.loc.t === 'rack' && v.disks.length >= 4 && v.disks.length <= 6 && v.pw === 'on' && !v.job);
    window.act((t) => t.k === 'server' && t.id === sv.id, 'E');
  });
  await page.waitForTimeout(400);
  await click('[data-id="tab-raid"]');
  await page.evaluate(() => { const b = document.querySelector('.panel-body'); b.scrollTop = b.scrollHeight; });
  await shot(page, 'shot-3.jpg');
  await page.evaluate(() => window.__dcs.game.ui.close());

  // 4: the tablet with the contracts.
  await page.evaluate(() => { window.stand(13.1, 12, 24, 12); window.__dcs.game.ui.openMgmt('jobs'); });
  await shot(page, 'shot-4.jpg');
  await page.context().close();
}

// 5: on a phone, with stick and buttons.
{
  const page = await open({ ...devices['Pixel 7 landscape'] });
  await page.evaluate(() => {
    window.stand(20.6, 12.4, 18.9, 10.4, 0.02);
  });
  await shot(page, 'shot-5.jpg');
  await page.context().close();
}

await browser.close();
srv.close();
