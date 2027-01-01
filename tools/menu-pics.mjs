#!/usr/bin/env node
/**
 * Draws the pictures the menus show and writes them as files, so that no visitor's machine has to draw them.
 *   node tools/menu-pics.mjs pests [moth,mouse]        → public/pests/<id>.webp, 320 × 320, transparent (src/view/pests/picture.ts)
 *   node tools/menu-pics.mjs previews [cove,mill] [--q high] [--n 1]   → public/previews/<id>.webp, 1200 × 800, the island's beauty shot number n
 *   node tools/menu-pics.mjs islands [cove,mill] [--q high]            → public/islands/<id>.webp, 512 × 448, transparent: the whole island from the front, with its root and its waterfalls and nothing behind it.
 *     The loading page, the map, the lobby and the report use it. Drawn twice, on black and on white: what differs is what one sees through.
 *   node tools/menu-pics.mjs both [cove,mill]                          both of them, with each island loaded once: half the time
 *   node tools/menu-pics.mjs nights [meadow] [--view "day=0.5&cam=20,38,46,0,1,0,32"]          → public/swarm/<id>.webp, 1200 × 800, an arena of Moonless Nights (view: see src/swarm/quickrun.ts)
 *     … nights pines --try /tmp/look --view "day=0.6&cam=…|day=0.6&cam=…"   only looks: /tmp/look-pines-0.png, -1 …
 *   node tools/menu-pics.mjs icon                                    → public/icon.png, 180 × 180: the sign of the browser tab (index.html) for whoever keeps the game on a phone's first page. No waiting, nothing is drawn in 3D.
 * Run it again when a monster or an island has changed its looks. Figures have a tool of their own: hero-pics.mjs. `--sheet out.png` puts everything on one page to look at, `--to dir` writes to another folder than public.
 */
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
import { releaseSlot, takeSlot } from './slot.mjs'; import { closeServer, openServer } from './server.mjs';
const { chromium } = createRequire('/')('playwright'), a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; }, what = a[0], pub = path.resolve(opt('to', '') || path.resolve(import.meta.dirname, '../public'));
const LEVELS = 'cove,mill,stave,aurora,garden,temple,oasis,raincity,forge,aquarium,clouds,workshop', some = a[1] && !a[1].startsWith('--') ? a[1].split(',') : null; if (!['pests', 'previews', 'islands', 'both', 'nights', 'icon'].includes(what)) { console.error('pests, previews, islands, both, nights or icon?'); process.exit(2); }
const NIGHTS = ['meadow', 'pines', 'fells', 'dunes', 'cinders', 'attic'].filter((id) => fs.existsSync(path.resolve(import.meta.dirname, `../src/swarm/stages/${id}/art.ts`)));
/** where the camera stands for the picture of each arena: cam=yaw,pitch,distance,x,y,z,field of view */ const VIEWS = { meadow: 'day=0.3&pos=3,31&cam=4,23,67,1,1,10,37', pines: 'day=0.46&pos=-6,-19&cam=-7,20,54,0,5.3,-24,35',
  dunes: 'day=0.06&pos=-13,6&cam=-32,30,70,-14,1,3,38', attic: 'day=0.45&pos=-6,2&cam=-8,20,86,2,9,-25,43&fx={"e":"arena","what":"train","x":0,"z":-24,"r":2,"dur":8}',
  fells: 'day=0.42&pos=-22,-19&cam=-33,11,52,-17,6.5,-27,40', cinders: 'day=0.45&pos=-15,-20&cam=-23,16,60,-3,4,-29,38&fx={"e":"arena","what":"geyser","x":1.5,"z":-22.4,"r":3.2,"dur":1.6}' }; /* pos = where the lantern bearer stands, fx = something that happens (the night train comes) */
const viewOf = (id) => opt('view', '') || VIEWS[id];
if (what === 'icon') {
  const svg = decodeURIComponent(/rel="icon" href="data:image\/svg\+xml,([^"]+)"/.exec(fs.readFileSync(path.resolve(import.meta.dirname, '../index.html'), 'utf8'))[1]).replace(/ rx='\d+'/, ''), b = await chromium.launch({ args: ['--disable-gpu'] }), p = await b.newPage({ viewport: { width: 180, height: 180 } });
  await p.setContent(`<body style="margin:0">${svg.replace('<svg ', '<svg width="180" height="180" style="display:block" ')}`); fs.mkdirSync(pub, { recursive: true }); await p.screenshot({ path: path.join(pub, 'icon.png') }); await b.close(); console.log(path.join(pub, 'icon.png')); process.exit(0);
}
await takeSlot(); const base = await openServer(), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] }), done = [];
const open = async (q, w, h) => { const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 }); p.setDefaultTimeout(300000); p.on('pageerror', (e) => console.log('error', e.message)); await p.goto(`${base}?shot=1&${q}`); await p.waitForFunction(() => !!window.__v); await p.evaluate(() => window.__v.ready); return p; };
/** In the page: the island alone. Sky and sea of clouds are put away and the air is clear; the small islands far behind lie past the end of the picture. */
async function cutOut() {
  const v = window.__v, e = v.engine, cam = e.camera, W = 512, H = 448; v.set('day=0.15&cam=0,16,98,0,-7,0,34'); await v.step(1, 1);
  e.backdrop.group.visible = false; e.setAtmosphere(e.atmosphere.map((k) => ({ ...k, fog: { ...k.fog, density: 0, rays: 0 }, grade: { ...k.grade, vignette: 0, bloom: 0 } })));
  cam.position.set(0, 31, 108); cam.fov = 34; cam.near = 4; cam.far = 202; cam.updateProjectionMatrix(); cam.lookAt(0, -6, 0); e.focus.set(0, -7, 0); e.dof.enabled = false; e.debug = 'nofx';
  const shot = async (c) => { e.renderer.setClearColor(c, 1); e.render(); const s = e.renderer.domElement, k = document.createElement('canvas'); k.width = s.width; k.height = s.height; const g = k.getContext('2d', { willReadFrequently: true }); g.drawImage(s, 0, 0); return g.getImageData(0, 0, k.width, k.height); };
  await shot(0x000000); const B = await shot(0x000000), Q = await shot(0xffffff), o = new ImageData(B.width, B.height), lin = (x) => Math.pow(x / 255, 2.2), back = lin(Q.data[0]) - lin(B.data[0]);
  for (let i = 0; i < o.data.length; i += 4) {
    let t = 1; for (let c = 0; c < 3; c++) t = Math.min(t, (lin(Q.data[i + c]) - lin(B.data[i + c])) / back); const a = Math.min(1, Math.max(0, 1 - t)), on = Math.min(1, Math.max(0, (a - 0.08) / 0.89));   // the last breath of haze is not the island
    for (let c = 0; c < 3; c++) o.data[i + c] = on ? 255 * Math.pow(Math.min(1, lin(B.data[i + c]) / on), 1 / 2.2) : 0; o.data[i + 3] = 255 * on;
  }
  // what runs out of the picture ends softly, never in a straight cut; rocks that hang by themselves and are cut by its edge are left out
  const big = document.createElement('canvas'); big.width = o.width; big.height = o.height; big.getContext('2d').putImageData(o, 0, 0); const k = document.createElement('canvas'); k.width = W; k.height = H; const g = k.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(big, 0, 0, W, H);
  const im = g.getImageData(0, 0, W, H), D = im.data, part = new Int32Array(W * H), size = [0], rim = [false]; for (let s = 0; s < W * H; s++) { if (part[s] || D[s * 4 + 3] < 24) continue; const id = size.length, todo = [s]; size.push(0); rim.push(false); part[s] = id; while (todo.length) { const q = todo.pop(), x = q % W, y = (q / W) | 0; size[id]++; if (x < 2 || y < 2 || x > W - 3 || y > H - 3) rim[id] = true; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy, r = Y * W + X; if (X >= 0 && Y >= 0 && X < W && Y < H && !part[r] && D[r * 4 + 3] >= 24) { part[r] = id; todo.push(r); } } } }
  const main = size.indexOf(Math.max(...size)); for (let s = 0; s < W * H; s++) if ((rim[part[s]] && part[s] !== main) || D[s * 4 + 3] < 6) D[s * 4 + 3] = 0; g.putImageData(im, 0, 0);
  g.globalCompositeOperation = 'destination-in'; for (const [x0, y0, x1, y1] of [[0, 0, W, 0], [0, 0, 0, H]]) { const s = g.createLinearGradient(x0, y0, x1, y1); s.addColorStop(0, '#0000'); s.addColorStop(0.03, '#000'); s.addColorStop(0.97, '#000'); s.addColorStop(1, '#0000'); g.fillStyle = s; g.fillRect(0, 0, W, H); }
  let uri = ''; for (const q of [0.84, 0.76, 0.68, 0.6, 0.52, 0.44]) { uri = k.toDataURL('image/webp', q); if (uri.length * 0.75 < 45000) break; } return uri;   // at most 45 kB each: the loading page waits for all twelve
}
const write = (dir, id, uri) => { const f = path.join(pub, dir, id + '.webp'), d = Buffer.from(uri.split(',')[1], 'base64'); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, d); done.push(f); console.log(id, (d.length / 1024).toFixed(1) + ' kB'); };
try {
  if (what === 'pests') {
    const p = await open('lab=heroes&show=turn&q=medium', 320, 200), ids = some ?? await p.evaluate(async () => (await import('/src/sim/types.ts')).ENEMY_IDS);
    for (const id of ids) write('pests', id, await p.evaluate(async (id) => (await import('/src/view/pests/picture.ts')).pestPicture(window.__v.engine.renderer, id, { size: 320 }).toDataURL('image/webp', 0.86), id));
  } else if (what === 'nights') for (const id of some ?? NIGHTS) {
    if (!viewOf(id)) { console.log(`${id}: no view of it yet, give one with --view and write it into VIEWS`); continue; }
    const p = await open(`swarm=${id}&hud=0&fake=none&foes=0&q=${opt('q', 'high')}&${viewOf(id)}`.split('|')[0], 1200, 800); await p.addStyleTag({ content: '#ui{display:none!important}' });
    if (opt('try')) { const n = []; for (const v of viewOf(id).split('|')) { await p.evaluate((v) => { window.__v.set(v); return window.__v.step(1, 2); }, v); const f = `${opt('try')}-${id}-${n.length}.png`; await p.screenshot({ path: f }); n.push(f); console.log(f, v); } await p.close(); continue; }
    await p.evaluate((v) => { window.__v.set(v); return window.__v.step(1, 2); }, viewOf(id).split('|')[0]); write('swarm', id, await p.evaluate(() => window.__v.engine.renderer.domElement.toDataURL('image/webp', 0.82))); await p.close();
  } else for (const id of some ?? LEVELS.split(',')) try {
    const p = await open(`lab=level&level=${id}&beauty=${opt('n', 1)}&q=${opt('q', 'high')}`, 1200, 800); await p.addStyleTag({ content: '#ui{display:none!important}' });
    if (what !== 'islands') { await p.evaluate(() => window.__v.step(1, 2)); write('previews', id, await p.evaluate(() => window.__v.engine.renderer.domElement.toDataURL('image/webp', 0.84))); }
    if (what !== 'previews') { await p.setViewportSize({ width: 1024, height: 896 }); await p.evaluate(() => window.dispatchEvent(new Event('resize'))); write('islands', id, await p.evaluate(cutOut)); }
    await p.close();
  } catch (e) { console.log(id, 'did not come out:', String(e.message).slice(0, 400)); process.exitCode = 1; }
  if (opt('sheet')) execFileSync('montage', [...done, '-tile', '5x', '-geometry', '300x+6+6', '-background', '#8fb8d8', '-depth', '8', 'PNG24:' + opt('sheet')]);
} finally { await b.close(); await closeServer(); releaseSlot(); }
