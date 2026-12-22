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
// Screenshots: 1 the hall with the team and a robot, 2 a rack opened large, 3 the moon base (since 12.1; before, the workbench),
// 4 the map with every site and the megaprojects (since 9.3; before, the own AI in the tablet).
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
  // No decision cards: they come at random and would cover the hall.
  await ctx.addInitScript((zoom) => localStorage.setItem('dcs.settings', JSON.stringify({ zoom, sound: false, tutorialSeen: true, decisions: false })), zoom);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('page error:', e.message));
  await page.goto(url);
  await page.waitForFunction(() => !!window.__dcs);
  await page.evaluate(() => document.fonts.ready);
  if (title) return page;
  // Notes that pop up (badges, titles, challenges) come at random moments: none in the pictures.
  await page.addStyleTag({ content: '.toasts { display: none !important; }' });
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
    window.view = (x, z) => { const gfx = game.gfx, follow = (window.follow0 ??= gfx.follow.bind(gfx)); gfx.follow = (_x, _z, dt) => follow(x, z, dt, true); };
    /** Opens a rack large with the cursor on the device at unit `u`. */
    window.openRack = (id, u) => { game.openRack(id); game.rack.col = 1; game.rack.u = u; };
    /** A calm moment for the pictures: the old save brings faults, waiting customers and a congested link along, and the
     *  game would announce every system that opened since. Those are real, but four of them at once only crowd the picture. */
    window.calm = () => {
      const s = game.session.state;
      s.incidents = {}; s.nextInc = 1e9; s.storm.next = 1e9; s.team.next = 1e9; s.team.cur = null;
      for (const c of Object.values(s.contracts)) if (!c.server) delete s.contracts[c.id];
      for (const v of Object.values(s.servers)) if (v.contracts.length && v.online && v.nf < 0.9) for (const id of v.contracts) delete s.contracts[id];
      game.ui.hud.news = () => {};
      game.ui.hud.hideNews();
      game.session.rev++;
    };
    window.calm();
  }, save);
  await page.waitForTimeout(800);
  return page;
}
/** Takes the picture once the game has drawn a few more frames, without the notes that came up meanwhile. */
const shot = async (page, name, dir = OUT) => {
  await page.waitForTimeout(500);
  await page.evaluate(() => { window.calm?.(); document.querySelectorAll('.toast').forEach((e) => e.remove()); });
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
    for (const v of Object.values(window.__dcs.game.session.state.servers)) if (v.loc.t === 'rack' && v.contracts?.length && v.loc.rack.startsWith('roomA')) n[v.loc.rack] = (n[v.loc.rack] ?? 0) + 1;
    return Object.keys(n).sort((a, b) => n[b] - n[a])[0];
  });

  // 1: in server room A, at that rack, with the others at work - and a service robot swapping a disk next door.
  await page.evaluate((rack) => {
    const { game } = window.__dcs, s = game.session.state;
    window.atRack(rack);
    window.view(11.4, 3.2);
    if (!s.research.done.includes('robots')) s.research.done.push('robots');
    const [room, slot] = rack.split(':'), p = game.player;
    const next = room + ':' + (Number(slot) + 1) in s.racks ? room + ':' + (Number(slot) + 1) : room + ':' + (Number(slot) - 1);
    const e = game.interact.list.find((x) => !x.inner && x.t.k === 'rack' && x.t.id === next);
    s.robots.r1 = { id: 'r1', name: 'R-1', site: 'hq', bay: 0, x: (e.x0 + e.x1) / 2, z: p.z, f: p.facing === 'up' ? 2 : 0, on: true, task: { k: 'disk', server: '', i: 0, ph: 'work', t: 999 }, part: null, path: [] };
    game.session.rev++;
  }, rack);
  await page.waitForTimeout(600);
  await quiet();
  await shot(page, 'shot-1.jpg');

  // 2: the rack opened large, the cursor on a server that works for a customer, and what can be done with it.
  await page.evaluate((rack) => {
    const sv = Object.values(window.__dcs.game.session.state.servers).filter((v) => v.loc.t === 'rack' && v.loc.rack === rack && v.contracts?.length).sort((a, b) => b.loc.u - a.loc.u)[2];
    window.openRack(rack, sv.loc.u);
  }, rack);
  await quiet();
  await shot(page, 'shot-2.jpg');
  await page.evaluate(() => window.__dcs.game.closeRack());

  // 3: the moon base: racks of the hall set up there once more, the team in spacesuits, a robot, by day.
  await page.evaluate(() => {
    const { game } = window.__dcs, s = game.session.state, copy = (o) => JSON.parse(JSON.stringify(o));
    s.rooms.mond.owned = true; s.rooms.mond.cool = 5;
    Object.assign(s.moon, { reactor: 2, shield: true, step: 5 });
    Object.assign(s.power.mond, { solar: 3, battery: 3, bat: 1200 });
    const full = Object.keys(s.racks).filter((r) => Object.values(s.servers).filter((v) => v.loc.t === 'rack' && v.loc.rack === r).length >= 5);
    for (let k = 0; k < 24; k++) {
      if (k === 10 || k === 11 || k > 20) continue;
      const from = full[k % full.length], to = 'mond:' + k, ids = { ['pdu:' + from]: 'pdu:' + to, router: 'fiber:mond' };
      s.racks[to] = { ...copy(s.racks[from]), id: to, room: 'mond', slot: k, trip: false, ov: 0, pdu: 5 };
      for (const v of Object.values(s.servers)) if (v.loc.t === 'rack' && v.loc.rack === from) { const id = 'm' + k + v.id; ids[v.id] = id; s.servers[id] = { ...copy(v), id, contracts: [], svc: 'backup', pw: 'on', loc: { ...v.loc, rack: to } }; }
      for (const w of Object.values(s.switches)) if (w.rack === from) { const id = 'm' + k + w.id; ids[w.id] = id; s.switches[id] = { ...copy(w), id, rack: to }; }
      for (const c of Object.values(s.cables)) if (c.b && ids[c.a.d] && ids[c.b.d]) { const id = 'm' + k + c.id; s.cables[id] = { ...copy(c), id, a: { ...c.a, d: ids[c.a.d] }, b: { ...c.b, d: ids[c.b.d], ...(c.b.d === 'router' ? { p: k } : {}) } }; }
    }
    // Early on a lunar day.
    s.time = Math.ceil(s.time / 2880) * 2880 + 600;
    s.robots.m1 = { id: 'm1', name: 'R-2', site: 'mond', bay: 0, x: 147.4, z: 54, f: 2, on: true, task: { k: 'disk', server: '', i: 0, ph: 'work', t: 999 }, part: null, path: [] };
    Object.assign(s.players.mira, { x: 154.4, z: 55.9, yaw: Math.PI / 2 });
    Object.assign(s.players.jon, { x: 146.2, z: 57.2, yaw: -Math.PI / 2 });
    game.session.rev++;
    window.stand(151.4, 54.6, 'up');
    window.view(150.6, 54.7);
  });
  await page.waitForTimeout(900);
  await quiet();
  await shot(page, 'shot-3.jpg');

  // 4: the ship under way: its picture, what waits at the next port, and the sea chart with the course.
  await page.evaluate(() => {
    const { game } = window.__dcs, s = game.session.state;
    s.rooms.schiff.owned = true;
    // Eight racks with customers go on board, cables and all.
    const full = Object.keys(s.racks).filter((r) => s.racks[r].room !== 'mond' && Object.values(s.servers).some((v) => v.loc.t === 'rack' && v.loc.rack === r && v.contracts.some((id) => s.contracts[id]))).slice(-8);
    full.forEach((from, k) => {
      const to = 'schiff:' + k;
      s.racks[to] = { ...s.racks[from], id: to, room: 'schiff', slot: k }; delete s.racks[from];
      for (const v of Object.values(s.servers)) if (v.loc.t === 'rack' && v.loc.rack === from) v.loc.rack = to;
      for (const w of Object.values(s.switches)) if (w.rack === from) w.rack = to;
      for (const c of Object.values(s.cables)) for (const e of [c.a, c.b]) { if (e?.d === 'pdu:' + from) e.d = 'pdu:' + to; if (e?.d === 'router' && s.switches[(e === c.a ? c.b : c.a)?.d]?.rack === to) e.d = 'fiber:schiff'; }
    });
    // By day, two thirds of the way from Lisbon to Perth.
    s.time = Math.ceil(s.time / 1440) * 1440 + 11 * 60;
    Object.assign(s.ship, { from: 'lissabon', port: 'perth', at: s.time - 460, eta: s.time + 250, trips: 14, seen: ['hamburg', 'lissabon', 'mumbai', 'perth', 'kapstadt'] });
    s.stats.wish = 184300;
    window.stand(3.4, 3.4);
    game.session.rev++;
    game.ui.openShip();
  });
  await page.waitForTimeout(1200);
  await quiet();
  await shot(page, 'shot-4.jpg');
  await page.context().close();
}

await browser.close();
srv.close();
