#!/usr/bin/env node
/**
 * Does the picture crawl while the camera glides? The world is frozen, only the camera moves: eight pictures a fifth of a pixel apart. A drawn edge that is properly smoothed changes evenly from
 * picture to picture; one that switches pixels on and off does not. Reported: share of the pixels whose second difference goes above 24 of 255 (max over the glide), whole picture and per named box.
 *   node tools/crawl.mjs --batch jobs.json --out dir      jobs: [{ name, url, views?: ["day=0.12&cam=…"], size?: "960x540", step?: 1, raw?: false,
 *       variants?: [{ name, js?: "code run with e = engine", edits?: [[file, from, to]…] }], boxes?: { roof: [x0,y0,z0,x1,y1,z1] } }]
 *   node tools/crawl.mjs cove stave mill [--q medium]     the play camera of whole levels
 * Saves <name>-<variant>-<view>-map.png (white = restless) and the first picture. `edits` swap text in a source file on its way to the browser, so a variant can be tried without touching the tree.
 * `raw` also saves the opaque layer, its depth and the camera (half floats, 32-bit depth, bottom row first) for offline experiments.
 */
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path';
import { releaseSlot, takeSlot } from './slot.mjs'; import { closeServer, openServer } from './server.mjs';
const { chromium } = createRequire('/')('playwright');
const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; }, out = opt('out', '/tmp/vitrine-crawl'), names = []; for (let i = 0; i < a.length; i++) { if (a[i].startsWith('--')) i++; else names.push(a[i]); }
await takeSlot(); const base = await openServer(); fs.mkdirSync(out, { recursive: true }); const t0 = Date.now(); let bad = 0;
const jobs = a.includes('--batch') ? JSON.parse(fs.readFileSync(opt('batch'), 'utf8')) : (names.length ? names : ['cove']).map((l) => ({ name: l, url: `lab=level&level=${l}&q=${opt('q', 'medium')}`, views: [opt('view', 'day=0.12')] }));
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });

/** runs in the page: N pictures of a frozen world, camera sliding to the right by `px` pixels at the focus each time */
const glide = async ({ N, px, raw, boxes }) => {
  const e = window.__v.engine, r = e.renderer, gl = r.getContext(), cam = e.camera, W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, n = W * H; e.autoScale = false; e.lastDt = 1e-5; e.calm ??= 1 /* the way it looks in motion */;
  cam.updateMatrixWorld(); const p0 = cam.position.clone(), m = cam.matrixWorld.elements, d = Math.hypot(p0.x - e.focus.x, p0.y - e.focus.y, p0.z - e.focus.z), s = px * 2 * d * Math.tan(cam.fov * Math.PI / 360) / H, pics = [], keep = [];
  const b64 = (u8) => { let t = ''; for (let i = 0; i < u8.length; i += 32768) t += String.fromCharCode.apply(null, u8.subarray(i, i + 32768)); return btoa(t); };
  for (let i = 0; i < 6; i++) e.render();
  let pass = null, rt = null; if (raw || boxes) { const F = await import('/src/render/fsq.ts'), D = e.rtOpaque.depthTexture; pass = new F.Pass('peek', 'uniform sampler2D t; void main(){ o = vec4(texelFetch(t, ivec2(gl_FragCoord.xy), 0).r, 0.0, 0.0, 1.0); }', { t: { value: D } }); rt = F.makeRT({ type: 1015 /* float */, filter: 1003 }); rt.setSize(W, H); }
  const depth = () => { pass.u.t.value = e.rtOpaque.depthTexture; pass.render(r, rt); const f = new Float32Array(n * 4), o = new Float32Array(n); r.readRenderTargetPixels(rt, 0, 0, W, H, f); for (let i = 0; i < n; i++) o[i] = f[i * 4]; return o; };
  let dep0 = null; const mats = [];
  for (let k = 0; k < N; k++) {
    cam.position.set(p0.x + m[0] * s * k, p0.y + m[1] * s * k, p0.z + m[2] * s * k); e.render(); r.setRenderTarget(null);
    const u = new Uint8Array(n * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, u); pics.push(u);
    if (raw) { const h = new Uint16Array(n * 4); r.readRenderTargetPixels(e.rtOpaque, 0, 0, W, H, h); keep.push([b64(new Uint8Array(h.buffer)), b64(new Uint8Array(depth().buffer))]); }
    if (!k && boxes) dep0 = depth(); mats.push([...cam.matrixWorld.elements]);
  }
  const inv = cam.projectionMatrixInverse.elements, map = new Uint8Array(n); cam.position.copy(p0); let over = 0, sum = 0;
  for (let i = 0; i < n; i++) { let q = 0; for (let k = 1; k < N - 1; k++) for (let c = 0; c < 3; c++) { const j = i * 4 + c, v = Math.abs(pics[k + 1][j] - 2 * pics[k][j] + pics[k - 1][j]); if (v > q) q = v; } map[i] = Math.min(255, q); sum += q; if (q > 24) over++; }
  const res = { W, H, over: over / n, mean: sum / n, boxes: {} };
  if (boxes) { const M = mats[0], hit = {}; for (const b in boxes) hit[b] = [0, 0];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, z = dep0[i] * 2 - 1, nx = (x + 0.5) / W * 2 - 1, ny = (y + 0.5) / H * 2 - 1, w = inv[3] * nx + inv[7] * ny + inv[11] * z + inv[15], vx = (inv[0] * nx + inv[4] * ny + inv[8] * z + inv[12]) / w, vy = (inv[1] * nx + inv[5] * ny + inv[9] * z + inv[13]) / w, vz = (inv[2] * nx + inv[6] * ny + inv[10] * z + inv[14]) / w;
      const X = M[0] * vx + M[4] * vy + M[8] * vz + M[12], Y = M[1] * vx + M[5] * vy + M[9] * vz + M[13], Z = M[2] * vx + M[6] * vy + M[10] * vz + M[14]; for (const b in boxes) { const q = boxes[b]; if (X > q[0] && Y > q[1] && Z > q[2] && X < q[3] && Y < q[4] && Z < q[5]) { hit[b][0]++; if (map[i] > 24) hit[b][1]++; } } }
    for (const b in boxes) res.boxes[b] = [hit[b][0], hit[b][1] / Math.max(1, hit[b][0])]; }
  const png = (f) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), I = g.createImageData(W, H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const j = (y * W + x) * 4, i = (H - 1 - y) * W + x, v = f(i); I.data[j] = v[0]; I.data[j + 1] = v[1]; I.data[j + 2] = v[2]; I.data[j + 3] = 255; } g.putImageData(I, 0, 0); return c.toDataURL().split(',')[1]; };
  res.map = png((i) => { const v = Math.min(255, map[i] * 4); return [v, v, v]; }); res.pic = png((i) => [pics[0][i * 4], pics[0][i * 4 + 1], pics[0][i * 4 + 2]]); if (raw) { res.raw = keep; res.mats = mats; res.proj = [...cam.projectionMatrix.elements]; res.near = cam.near; res.far = cam.far; res.exposure = e.air.exposure; res.focusZ = e.focusZ; res.sat = e.air.sat; res.contrast = e.air.contrast; } pass?.dispose(); rt?.dispose(); return res;
};

for (const j of jobs) {
  const [w, h] = (j.size ?? opt('size', '960x540')).split('x').map(Number), all = j.variants ?? [{ name: 'now' }], pages = new Map(); for (const v of all) { const k = JSON.stringify(v.edits ?? []); pages.set(k, [...(pages.get(k) ?? []), v]); }
  for (const vs of pages.values()) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 }), logs = new Set(); page.setDefaultTimeout(280000); page.on('pageerror', (e) => logs.add(String(e.stack ?? e).slice(0, 600))); page.on('console', (m) => { if (m.type() === 'error') logs.add(m.text().slice(0, 1500)); });
    try {
      for (const f of new Set((vs[0].edits ?? []).map((x) => x[0]))) await page.route((u) => u.pathname === '/' + f, async (route) => { const res = await route.fetch(); let t = await res.text(); for (const [g, from, to] of vs[0].edits) if (g === f) { if (!t.includes(from)) logs.add(`EDIT NOT FOUND in ${f}: ${from.slice(0, 80)}`); t = t.split(from).join(to); } await route.fulfill({ response: res, body: t }); });
      await page.goto(`${base}?shot=1&${j.url}`, { waitUntil: 'load' }); await page.waitForFunction(() => !!window.__v); await page.evaluate(() => window.__v.ready); await page.evaluate((s) => window.__v.step(s, 2), j.step ?? 1);
      for (const [vi, view] of (j.views ?? ['']).entries()) {
        for (const v of vs) {
          await page.evaluate(async ([q, js]) => { window.__v.set?.(q); if (js) new Function('e', js)(window.__v.engine); await window.__v.step(0.05, 2); }, [view, v.js ?? '']);
          const r = await page.evaluate(glide, { N: 8, px: 0.2, raw: !!(v.raw ?? j.raw), boxes: j.boxes ?? null }), f = path.join(out, `${j.name}-${v.name}-${vi}`);
          fs.writeFileSync(f + '-map.png', Buffer.from(r.map, 'base64')); fs.writeFileSync(f + '.png', Buffer.from(r.pic, 'base64'));
          if (r.raw) { r.raw.forEach(([c, d], k) => { fs.writeFileSync(`${f}-${k}.rgba16`, Buffer.from(c, 'base64')); fs.writeFileSync(`${f}-${k}.z32`, Buffer.from(d, 'base64')); }); const { raw, map, pic, ...rest } = r; fs.writeFileSync(f + '.json', JSON.stringify(rest)); }
          console.log(`ok ${j.name} ${v.name} view ${vi} ${r.W}x${r.H}  restless ${(r.over * 100).toFixed(2)} %  mean ${r.mean.toFixed(2)}  ${Object.entries(r.boxes).map(([k, x]) => `${k} ${(x[1] * 100).toFixed(1)}% of ${x[0]}`).join(' · ')}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
        }
      }
    } catch (e) { bad++; console.log('FAIL', j.name, String(e).slice(0, 1500)); }
    for (const l of logs) console.log('  ' + l); await page.close();
  }
}
await browser.close(); await closeServer(); releaseSlot(); process.exit(bad ? 1 : 0);
