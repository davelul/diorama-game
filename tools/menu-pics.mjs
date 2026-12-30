#!/usr/bin/env node
/**
 * Draws the pictures the menus show and writes them as files, so that no visitor's machine has to draw them.
 *   node tools/menu-pics.mjs pests [moth,mouse]        → public/pests/<id>.webp, 320 × 320, transparent (src/view/pests/picture.ts)
 *   node tools/menu-pics.mjs previews [cove,mill] [--q high] [--n 0]   → public/previews/<id>.webp, 1200 × 800, the diorama's beauty shot number n
 *   node tools/menu-pics.mjs nights [meadow] [--view "day=0.5&cam=20,38,46,0,1,0,32"]          → public/swarm/<id>.webp, 1200 × 800, an arena of Night Swarm (view: see src/swarm/quickrun.ts)
 *     … nights pines --try /tmp/look --view "day=0.6&cam=…|day=0.6&cam=…"   only looks: /tmp/look-pines-0.png, -1 …
 * Run it again when a pest or a diorama has changed its looks. Figures have a tool of their own: hero-pics.mjs. `--sheet out.png` puts everything on one page to look at.
 */
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
import { releaseSlot, takeSlot } from './slot.mjs'; import { closeServer, openServer } from './server.mjs';
const { chromium } = createRequire('/')('playwright'), a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; }, what = a[0], pub = path.resolve(import.meta.dirname, '../public');
const LEVELS = 'cove,mill,stave,aurora,garden,temple,oasis,raincity,forge,aquarium,clouds,workshop', some = a[1] && !a[1].startsWith('--') ? a[1].split(',') : null; if (!['pests', 'previews', 'nights'].includes(what)) { console.error('pests, previews or nights?'); process.exit(2); }
const NIGHTS = ['meadow', 'pines', 'fells', 'dunes', 'cinders', 'attic'].filter((id) => fs.existsSync(path.resolve(import.meta.dirname, `../src/swarm/stages/${id}/art.ts`)));
/** where the camera stands for the picture of each arena: cam=yaw,pitch,distance,x,y,z,field of view */ const VIEWS = { meadow: 'day=0.3&pos=3,31&cam=4,23,67,1,1,10,37', pines: 'day=0.46&pos=-6,-19&cam=-7,20,54,0,5.3,-24,35',
  dunes: 'day=0.06&pos=-13,6&cam=-32,30,70,-14,1,3,38', attic: 'day=0.45&pos=-6,2&cam=-8,20,86,2,9,-25,43&fx={"e":"arena","what":"train","x":0,"z":-24,"r":2,"dur":8}',
  fells: 'day=0.42&pos=-22,-19&cam=-33,11,52,-17,6.5,-27,40', cinders: 'day=0.45&pos=-15,-20&cam=-23,16,60,-3,4,-29,38&fx={"e":"arena","what":"geyser","x":1.5,"z":-22.4,"r":3.2,"dur":1.6}' }; /* pos = where the lantern bearer stands, fx = something that happens (the night train comes) */
const viewOf = (id) => opt('view', '') || VIEWS[id];
await takeSlot(); const base = await openServer(), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] }), done = [];
const open = async (q, w, h) => { const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 }); p.setDefaultTimeout(300000); p.on('pageerror', (e) => console.log('error', e.message)); await p.goto(`${base}?shot=1&${q}`); await p.waitForFunction(() => !!window.__v); await p.evaluate(() => window.__v.ready); return p; };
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
  } else for (const id of some ?? LEVELS.split(',')) {
    const p = await open(`lab=level&level=${id}&beauty=${opt('n', 0)}&q=${opt('q', 'high')}`, 1200, 800); await p.evaluate(() => window.__v.step(1, 2)); await p.addStyleTag({ content: '#ui{display:none!important}' });
    write('previews', id, await p.evaluate(() => window.__v.engine.renderer.domElement.toDataURL('image/webp', 0.84))); await p.close();
  }
  if (opt('sheet')) execFileSync('montage', [...done, '-tile', '5x', '-geometry', '300x+6+6', '-background', '#8fb8d8', '-depth', '8', 'PNG24:' + opt('sheet')]);
} finally { await b.close(); await closeServer(); releaseSlot(); }
