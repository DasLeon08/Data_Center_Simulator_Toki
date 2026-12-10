// Takes the pictures for Toki from the running game, in the shapes Toki shows them:
//   client/public/media/cover.jpg       4:3   1600 x 1200  cover picture on the game cards
//   client/public/media/shot-1..4.jpg   16:9  1920 x 1080  screenshots below the game (Toki takes up to four)
//   store/banner.jpg                    2:1   1600 x 800   banner for the home page
//
//   npm run build && node scripts/media.mjs && npm run build
//
// Needs Playwright with Chromium (npm i -D playwright && npx playwright install chromium); it is deliberately
// not a dependency of the project. Cover and screenshots end up in the build and are named in toki.json; the
// banner can only be set on the game's edit page on Toki, so it stays outside the build.
// The scene is scripts/showcase-save.json: a career played to the end, with the hall filled up for the picture.
import { createReadStream, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
// require() also finds a globally installed Playwright (NODE_PATH).
const { chromium } = createRequire(import.meta.url)('playwright');

const root = fileURLToPath(new URL('..', import.meta.url));
const DIST = join(root, 'client/dist');
const OUT = join(root, 'client/public/media');
const STORE = join(root, 'store');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.json': 'application/json', '.ttf': 'font/ttf' };
if (!existsSync(join(DIST, 'index.html'))) throw new Error('Build the client first: npm run build');
mkdirSync(OUT, { recursive: true });
mkdirSync(STORE, { recursive: true });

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
const browser = await chromium.launch();

/** Opens the game with the showcase save loaded, in English, with two more technicians at work in the hall. */
async function open(ctxOpts, zoom = 'normal', title = false) {
  const ctx = await browser.newContext({ locale: 'en-US', ...ctxOpts });
  await ctx.addInitScript((zoom) => localStorage.setItem('dcs.settings', JSON.stringify({ zoom, sound: false, tutorialSeen: true })), zoom);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('page error:', e.message));
  await page.goto(url);
  await page.waitForFunction(() => !!window.__dcs);
  await page.evaluate(() => document.fonts.ready);
  if (title) return page;
  await page.evaluate((s) => {
    const { app, game } = window.__dcs;
    app.loadSave(s);
    if (game.ui.open) game.ui.close();
    const st = game.session.state, me = st.players[game.session.me];
    st.players.mira = { ...me, id: 'mira', name: 'Mira', col: 1, x: 13.6, z: 5.3, yaw: Math.PI, hold: null, on: true };
    st.players.jon = { ...me, id: 'jon', name: 'Jon', col: 2, x: 15.9, z: 3.2, yaw: -Math.PI / 2, hold: null, on: true };
    game.session.rev++;
    /** Puts the player at a spot, facing one of the four directions, and moves the camera there at once. */
    window.stand = (x, z, facing = 'down') => {
      const p = game.player, yaw = { down: Math.PI, up: 0, left: Math.PI / 2, right: -Math.PI / 2 }[facing];
      p.x = x; p.z = z; p.facing = facing; p.yaw = yaw;
      game.session.send({ c: 'move', x, z, yaw, pitch: 0 });
      game.gfx.follow(x, z, 1, true);
    };
    /** Stands in front of a rack, facing it, so the game offers what can be done there. */
    window.atRack = (id) => {
      game.interact.rebuild(game.session.state, -999);
      const e = game.interact.list.find((x) => !x.inner && x.t.k === 'rack' && x.t.id === id);
      const cx = (e.x0 + e.x1) / 2;
      for (const [z, f] of [[e.z1 + 0.4, 'up'], [e.z0 - 0.4, 'down']]) {
        window.stand(cx, z, f);
        game.refreshPrompt();
        if (game.hit?.t.k === 'rack' && game.hit.t.id === id) return;
      }
    };
    /** Holds the view on a point instead of following the player. */
    window.view = (x, z) => { const gfx = game.gfx, follow = gfx.follow.bind(gfx); gfx.follow = (_x, _z, dt) => follow(x, z, dt, true); };
    /** Opens a rack large with the cursor on the device at unit `u`. */
    window.openRack = (id, u) => { game.openRack(id); game.rack.col = 1; game.rack.u = u; };
  }, save);
  await page.waitForTimeout(800);
  return page;
}
/** Takes the picture once the game has drawn a few more frames. */
const shot = async (page, name, dir = OUT) => {
  await page.waitForTimeout(500);
  await page.evaluate(() => new Promise((done) => { let n = 0; const f = () => (++n > 3 ? done() : requestAnimationFrame(f)); requestAnimationFrame(f); }));
  await page.screenshot({ path: join(dir, name), type: 'jpeg', quality: 90 });
  console.log('wrote', name);
};

// --- Cover and banner: the full hall behind the title screen, without the menu, with the title plate.
/** `rem` is the size of one pixel of the interface font, `top` the height of the plate's centre as a share of the picture, `at` the centre of the view in metres. */
async function titlePicture(name, dir, viewport, zoom, rem, top, at, left = 0.5) {
  const page = await open({ viewport, deviceScaleFactor: 1 }, zoom, true);
  await page.evaluate(([rem, top, at, left]) => {
    const gfx = window.__dcs.game.gfx, follow = gfx.follow.bind(gfx);
    gfx.follow = (_x, _z, dt) => follow(at[0], at[1], dt, true);
    document.getElementById('ui').style.display = 'none';
    document.documentElement.style.fontSize = rem + 'px';
    const el = document.createElement('div');
    el.style.cssText = `position:fixed;left:${(left - 0.5) * 100}%;right:${(0.5 - left) * 100}%;z-index:999;display:flex;flex-direction:column;align-items:center;gap:1rem`;
    el.innerHTML = '<div class="logo"><span class="l1">Data Center</span><span class="l2">Simulator</span></div>'
      + '<div class="tagline" style="margin:0;white-space:nowrap">Build it. Rack it. Cable it. Keep it running.</div>';
    document.body.appendChild(el);
    // Placed on whole pixels, so the pixel letters stay sharp.
    el.style.top = Math.round(top * innerHeight - el.offsetHeight / 2) + 'px';
  }, [rem, top, at, left]);
  await shot(page, name, dir);
  await page.context().close();
}
await titlePicture('cover.jpg', OUT, { width: 1600, height: 1200 }, 'near', 30, 0.42, [18.1, 12.8]);
await titlePicture('banner.jpg', STORE, { width: 1600, height: 800 }, 'near', 20, 0.405, [17.7, 12.6], 0.53);

// --- Screenshots with the interface, 1280 x 720 at 1.5 = 1920 x 1080.
{
  const page = await open({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 });
  const click = async (sel) => { await page.locator(sel).first().click(); await page.waitForTimeout(120); };
  const quiet = () => page.evaluate(() => document.querySelectorAll('.toast').forEach((e) => e.remove()));

  // The rack in server room A where most servers work for customers.
  const rack = await page.evaluate(() => {
    const n = {};
    for (const v of Object.values(window.__dcs.game.session.state.servers)) if (v.loc.t === 'rack' && v.contract && v.loc.rack.startsWith('roomA')) n[v.loc.rack] = (n[v.loc.rack] ?? 0) + 1;
    return Object.keys(n).sort((a, b) => n[b] - n[a])[0];
  });

  // 1: in server room A, at that rack, with the others at work.
  await page.evaluate((rack) => { window.atRack(rack); window.view(11.4, 3.2); }, rack);
  await quiet();
  await shot(page, 'shot-1.jpg');

  // 2: the rack opened large, the cursor on a server that works for a customer, and what can be done with it.
  await page.evaluate((rack) => {
    const sv = Object.values(window.__dcs.game.session.state.servers).filter((v) => v.loc.t === 'rack' && v.loc.rack === rack && v.contract).sort((a, b) => b.loc.u - a.loc.u)[2];
    window.openRack(rack, sv.loc.u);
  }, rack);
  await quiet();
  await shot(page, 'shot-2.jpg');
  await page.evaluate(() => window.__dcs.game.closeRack());

  // 3: the workbench with a server that cannot start, and the reasons.
  await page.evaluate(() => {
    const { game } = window.__dcs, s = game.session.state;
    for (const p of ['case2u', 'mb_a2', 'cpu_a16', 'cpu_v12', 'ram4_32', 'ram5_64', 'ssd2', 'nvme1', 'psu300', 'psu800', 'nic10']) s.inv[p] = (s.inv[p] ?? 0) + (p.startsWith('ram') || p === 'ssd2' ? 4 : 1);
    game.session.rev++;
    window.stand(3.4, 1.9, 'up');
    game.ui.openBench();
  });
  await page.waitForTimeout(400);
  await click('[data-id="new-case2u"]');
  for (const p of ['mb_a2', 'cpu_a16', 'ram4_32', 'ram4_32', 'ram5_64', 'ssd2', 'ssd2', 'ssd2', 'nic10', 'psu300']) await click(`[data-id="add-${p}"]`);
  await click('[data-id="test"]');
  await quiet();
  // The clicks scrolled the columns; show the whole self-test on the left and the start of the store on the right.
  await page.evaluate(() => { const [l, r] = document.querySelectorAll('.bench > div'); l.scrollTop = l.scrollHeight; r.scrollTop = 0; });
  await shot(page, 'shot-3.jpg');
  await page.evaluate(() => window.__dcs.game.ui.close());

  // 4: the tablet with the contracts, in the hall.
  await page.evaluate(() => window.__dcs.game.ui.openMgmt('jobs'));
  await quiet();
  await shot(page, 'shot-4.jpg');
  await page.context().close();
}

await browser.close();
srv.close();
