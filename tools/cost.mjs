#!/usr/bin/env node
/**
 * What does one frame of play cost? Counts, not milliseconds: they are the same on every machine.
 *   node tools/cost.mjs [--levels cove,mill] [--q low,medium,high] [--step 20] [--top 10] [--out dir (cost.json, a picture of each)] [--size 1280x720]
 *                       [--extra "bot&players=2&cheat=gold:2500,wave:7,start"] [--mem] [--js (our own script per frame: ms, garbage, and which functions)] [--against old/cost.json]
 * Per level and quality, averaged over an even number of frames: draw calls and triangles of the shadow map, the solid picture, glass + effects, simulations and full-screen passes;
 * the objects that cost most, by name; bytes sent to the card per frame; with --mem every texture and buffer alive. Random numbers are seeded, so pictures of two versions can be compared.
 */
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
import { releaseSlot, takeSlot } from './slot.mjs'; import { closeServer, openServer } from './server.mjs';
const { chromium } = createRequire('/')('playwright'); const a = process.argv.slice(2), has = (k) => a.includes('--' + k), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; };
const ALL = 'cove,mill,stave,aurora,garden,temple,oasis,raincity,forge,aquarium,clouds,workshop';
const levels = opt('levels', ALL).split(','), qs = opt('q', 'low,medium,high').split(','), top = +opt('top', 10), out = opt('out', ''), [width, height] = opt('size', '1280x720').split('x').map(Number), step = +opt('step', 20), extra = opt('extra', 'bot&players=2&cheat=gold:2500,wave:7,start'), old = opt('against', '') ? JSON.parse(fs.readFileSync(opt('against'), 'utf8')) : {};
if (out) fs.mkdirSync(out, { recursive: true });

/** runs in the page before anything else: seeded chance, and a ledger of what lies on the card and what is sent to it */
const ledger = () => {
  let s = 1; Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const L = window.__ledger = { tex: new Map(), buf: new Map(), rb: new Map(), up: { buf: 0, tex: 0, n: 0, who: new Map() }, on: false }, P = WebGL2RenderingContext.prototype;
  const B = { [P.R8]: 1, [P.RG8]: 2, [P.RGB8]: 4, [P.RGBA8]: 4, [P.SRGB8_ALPHA8]: 4, [P.R16F]: 2, [P.RG16F]: 4, [P.RGBA16F]: 8, [P.R32F]: 4, [P.RG32F]: 8, [P.RGBA32F]: 16, [P.R11F_G11F_B10F]: 4, [P.DEPTH_COMPONENT24]: 4, [P.DEPTH_COMPONENT32F]: 4, [P.DEPTH_COMPONENT16]: 2, [P.DEPTH24_STENCIL8]: 4, [P.R32UI]: 4, [P.RGBA]: 4, [P.RED]: 1, [P.R8UI]: 1, [P.RGBA8UI]: 4 };
  let unit = 0; const bound = new Map(), bb = new Map(); let rbo = null; const cur = (t) => bound.get(unit + ':' + (t >= P.TEXTURE_CUBE_MAP_POSITIVE_X && t <= P.TEXTURE_CUBE_MAP_NEGATIVE_Z ? P.TEXTURE_CUBE_MAP : t));
  const who = () => { const f = (new Error().stack ?? '').split('\n').filter((l) => /\/src\//.test(l)); return (f[0] ?? 'three').replace(/^\s*at /, '').replace(/https?:\/\/[^/]+\/src\//, '').replace(/\?[^:)]*/, ''); };
  const wrap = (n, f) => { const o = P[n]; if (o) P[n] = function (...x) { f.call(this, ...x); return o.apply(this, x); }; };
  wrap('activeTexture', (u) => { unit = u; }); wrap('bindTexture', (t, x) => bound.set(unit + ':' + t, x)); wrap('bindBuffer', (t, x) => bb.set(t, x)); wrap('bindRenderbuffer', (t, x) => { rbo = x; }); wrap('bindVertexArray', () => bb.delete(P.ELEMENT_ARRAY_BUFFER));
  const store = (t, lv, f, w, h, d = 1) => { const x = cur(t); if (!x) return; let n = 0; for (let l = 0; l < lv; l++) n += Math.max(1, w >> l) * Math.max(1, h >> l) * (t === P.TEXTURE_3D ? Math.max(1, d >> l) : d) * (B[f] ?? 4); L.tex.set(x, { n: n * (t === P.TEXTURE_CUBE_MAP ? 6 : 1), s: `${w}x${h}${d > 1 ? 'x' + d : ''} ${lv > 1 ? 'mip ' : ''}${B[f] ?? '?' + f}B`, who: who() }); };
  wrap('texStorage2D', (t, lv, f, w, h) => store(t, lv, f, w, h)); wrap('texStorage3D', (t, lv, f, w, h, d) => store(t, lv, f, w, h, d));
  wrap('texImage2D', (t, l, f, w, h) => { if (l === 0 && typeof h === 'number' && w > 0) store(t, 1, f, w, h); }); wrap('deleteTexture', (x) => L.tex.delete(x)); wrap('deleteBuffer', (x) => L.buf.delete(x)); wrap('deleteRenderbuffer', (x) => L.rb.delete(x));
  wrap('renderbufferStorage', (t, f, w, h) => rbo && L.rb.set(rbo, w * h * (B[f] ?? 4))); wrap('renderbufferStorageMultisample', (t, m, f, w, h) => rbo && L.rb.set(rbo, Math.max(1, m) * w * h * (B[f] ?? 4)));
  const sent = (n, k) => { if (!L.on || !n) return; L.up[k] += n; L.up.n++; const w = L.name ?? ''; L.up.who.set(k + ' ' + w, (L.up.who.get(k + ' ' + w) ?? 0) + n); };
  wrap('bufferData', (t, d) => { const x = bb.get(t), n = typeof d === 'number' ? d : d?.byteLength ?? 0; if (x) L.buf.set(x, n); sent(n, 'buf'); });
  wrap('bufferSubData', (t, o, d, so, n) => sent(n ? n * (d.BYTES_PER_ELEMENT ?? 1) : d.byteLength, 'buf'));
  wrap('texSubImage2D', (t, l, x, y, w, h, f, ty, d) => sent(typeof h === 'number' && typeof f === 'number' ? w * h * (d?.BYTES_PER_ELEMENT ?? 1) * (d && f === P.RGBA ? 4 : f === P.RG ? 2 : 1) : 0, 'tex')); wrap('texSubImage3D', (t, l, x, y, z, w, h, d) => sent(w * h * d * 4, 'tex'));
};

/** runs in the page: draws `frames` frames and books every draw call */
const count = async (frames) => {
  const v = window.__v, e = v.engine, r = e.renderer, L = window.__ledger, i = r.info, direct = r.renderBufferDirect, render = r.render; const P = {}, O = new Map(), targets = {};
  const called = (o) => { const n = []; for (let x = o; x && n.length < 2; x = x.parent) if (x.name) n.push(x.name); return (o.name ? '' : o.isSkinnedMesh ? 'skinned: ' : '') + n.reverse().join(' / ') + (n.length ? '' : `(${o.type}, ${o.material?.name || o.material?.type}, ${Math.round((o.geometry.index?.count ?? o.geometry.attributes.position?.count ?? 0) / 3)} triangles)`); };
  let sims = true; const orig = e.sky.update.bind(e.sky); e.sky.update = (...x) => { sims = false; const f = e.sky; f.busy = true; orig(...x); f.busy = false; };
  r.render = function (s, c) { if (s.isScene || s.children?.length) return render.call(r, s, c); const t = r.getRenderTarget(), k = (sims ? 'sim ' : e.sky.busy ? 'sky ' : '') + (s.material?.name || s.name || s.type) + ' ' + (t ? `${t.width}x${t.height}` : 'screen'); targets[k] = (targets[k] ?? 0) + 1 / frames; return render.call(r, s, c); };
  r.renderBufferDirect = function (cam, scene, geo, mat, o, group) {
    const c = i.render.calls, t = i.render.triangles, pt = i.render.points; L.name = o.name || o.parent?.name || o.type; direct.call(r, cam, scene, geo, mat, o, group); const dc = i.render.calls - c, dt = i.render.triangles - t;
    const main = cam === e.camera, k = scene === null ? 'shadow' : main ? (cam.layers.mask === 1 ? 'solid' : 'glass+fx') : sims ? 'sims' : e.sky.busy ? 'sky' : 'screen';
    const p = P[k] ??= [0, 0]; p[0] += dc; p[1] += dt; if (k === 'screen' || k === 'sky' || k === 'sims') return; const n = called(o), q = O.get(n) ?? { n, m: mat.name || mat.type, at: (o.isInstancedMesh ? o.count : geo.isInstancedBufferGeometry ? geo.instanceCount : 1), each: Math.round((geo.index?.count ?? geo.attributes.position?.count ?? 0) / 3) }; const z = q[k] ??= [0, 0]; z[0] += dc; z[1] += dt; O.set(n, q);
  };
  Object.assign(L.up, { buf: 0, tex: 0, n: 0 }); L.up.who.clear(); L.on = true; for (let f = 0; f < frames; f++) { sims = true; await v.step(1 / 30, 1); } L.on = false; r.renderBufferDirect = direct; delete r.render; if (r.render !== render) r.render = render; delete e.sky.update;
  const per = (x) => x.map((n) => n / frames), all = [0, 0]; for (const k in P) { P[k] = per(P[k]); all[0] += P[k][0]; all[1] += P[k][1]; } const w = (q) => ['shadow', 'solid', 'glass+fx'].reduce((s, k) => s + (q[k]?.[1] ?? 0), 0) / frames, cs = (q) => ['shadow', 'solid', 'glass+fx'].reduce((s, k) => s + (q[k]?.[0] ?? 0), 0) / frames;
  const objs = [...O.values()].map((q) => { for (const k of ['shadow', 'solid', 'glass+fx']) if (q[k]) q[k] = per(q[k]); return { ...q, tris: w({ ...q, shadow: q.shadow?.map((x) => x * frames), solid: q.solid?.map((x) => x * frames), 'glass+fx': q['glass+fx']?.map((x) => x * frames) }), calls: 0 }; }); for (const q of objs) q.calls = ['shadow', 'solid', 'glass+fx'].reduce((s, k) => s + (q[k]?.[0] ?? 0), 0); void cs;
  let cast = 0; e.scene.traverseVisible((o) => { if (o.isMesh && o.castShadow) cast++; });
  return { calls: all[0], tris: all[1], pass: P, objs: objs.sort((x, y) => y.tris - x.tris), targets, casters: cast, up: { buf: L.up.buf / frames, tex: L.up.tex / frames, n: L.up.n / frames, who: [...L.up.who].sort((x, y) => y[1] - x[1]).slice(0, 14).map(([k, n]) => [k, n / frames]) }, programs: i.programs.length };
};
const memory = () => {
  const L = window.__ledger, sum = (m, f) => [...m.values()].reduce((s, x) => s + f(x), 0), by = new Map(); for (const x of L.tex.values()) { const k = `${x.s}  ${x.who}`, e = by.get(k) ?? [0, 0]; e[0] += x.n; e[1]++; by.set(k, e); }
  return { tex: sum(L.tex, (x) => x.n), buf: sum(L.buf, (x) => x), rb: sum(L.rb, (x) => x), nTex: L.tex.size, nBuf: L.buf.size, list: [...by].sort((x, y) => y[1][0] - x[1][0]).slice(0, 24).map(([k, [n, c]]) => [k, n, c]) };
};
/** our own code only: the drawing is left out, what it would do for the driver is another matter */
const script = async (secs) => {
  const v = window.__v, e = v.engine, rows = []; const n = Math.round(secs * 30); e.render = () => {}; const pre = [...e.preRender]; e.preRender.clear();
  for (let i = 0; i < n; i++) { const t = performance.now(); await v.step(1 / 30, 1); rows.push(performance.now() - t); } delete e.render; for (const f of pre) e.preRender.add(f); rows.sort((a, b) => a - b);
  let objects = 0; e.scene.traverse(() => objects++); const t = performance.now(); for (let i = 0; i < 40; i++) e.scene.updateMatrixWorld(); const matrices = (performance.now() - t) / 40;
  return { mean: rows.reduce((a, b) => a + b, 0) / n, median: rows[n >> 1], p95: rows[Math.floor(n * 0.95)], mobs: v.game.session.state.enemies.length, objects, matrices };
};

/** which functions the time and the garbage come from: self time and bytes per frame, node_modules folded into one line per function too */
const profile = async (page, secs) => {
  const c = await page.context().newCDPSession(page), n = Math.round(secs * 30), where = (f) => `${f.functionName || '(anonymous)'}  ${f.url.replace(/^https?:\/\/[^/]+\//, '').replace(/^node_modules\/\.vite\/deps\//, '').replace(/\?.*/, '')}:${f.lineNumber + 1}`; const time = new Map(), heap = new Map(); await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', { interval: 200 });
  await c.send('Profiler.start'); await page.evaluate(script, secs); const { profile: p } = await c.send('Profiler.stop'); const by = new Map(p.nodes.map((x) => [x.id, x])); p.samples.forEach((id, i) => { const f = by.get(id).callFrame, w = where(f); if (!/^\((idle|program|root)\)/.test(w)) time.set(w, (time.get(w) ?? 0) + (p.timeDeltas[i] ?? 0) / 1000 / n); });
  await c.send('HeapProfiler.enable'); await c.send('HeapProfiler.startSampling', { samplingInterval: 2048, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true }); await page.evaluate(script, secs); const { profile: h } = await c.send('HeapProfiler.stopSampling'); const walk = (x) => { const w = where(x.callFrame); heap.set(w, (heap.get(w) ?? 0) + x.selfSize / 1024 / n); x.children.forEach(walk); }; walk(h.head); await c.detach();
  const best = (m) => [...m].sort((x, y) => y[1] - x[1]).slice(0, 24); return { time: best(time), heap: best(heap), garbageKB: [...heap.values()].reduce((s, x) => s + x, 0) };
};

const k = (n) => (n >= 1e6 ? (n / 1e6).toFixed(2) + ' M' : (n / 1e3).toFixed(0) + ' k').padStart(7), pad = (s, n) => String(s).padEnd(n), two = (p) => (p ? `${p[0].toFixed(0).padStart(4)}${k(p[1])}` : '   -      -'), MB = (n) => (n / 1048576).toFixed(0) + ' MB';
await takeSlot(); const base = await openServer(), all = {}; let bad = 0;
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--js-flags=--expose-gc', '--enable-precise-memory-info'] });
const table = []; const line = (s) => { console.log(s); };
for (const q of qs) for (const l of levels) {
  const p = await b.newPage({ viewport: { width, height }, deviceScaleFactor: 1 }), t0 = Date.now(); p.setDefaultTimeout(600000); const logs = new Set(); p.on('pageerror', (e) => logs.add('pageerror: ' + String(e.stack ?? e).slice(0, 500))); p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|ReadPixels|software WebGL/.test(m.text())) logs.add(m.text().slice(0, 300)); });
  try {
    await p.addInitScript(ledger); await p.goto(`${base}?shot=1&level=${l}&q=${q}&${extra}`); await p.waitForFunction(() => !!window.__v); const err = await p.evaluate(() => window.__v.ready.then(() => null, (e) => String(e?.stack ?? e))); if (err) throw new Error(err);
    for (let s = 0; s < step; s += 5) await p.evaluate((x) => window.__v.step(x, 1), Math.min(5, step - s));
    const r = await p.evaluate(count, 8 /* a whole round of the shadow map */); if (has('mem')) r.mem = await p.evaluate(memory); if (out) { await p.addStyleTag({ content: '#ui{display:none!important}' }); await p.screenshot({ path: path.join(out, `${l}-${q}.png`) }); } if (has('js')) r.js = { ...(await p.evaluate(script, 6)), ...(await profile(p, 4)) };
    all[`${l} ${q}`] = r; const o = old[`${l} ${q}`], row = `${pad(l, 9)} ${pad(q, 7)}${r.calls.toFixed(0).padStart(5)}${k(r.tris)} |${two(r.pass.shadow)} |${two(r.pass.solid)} |${two(r.pass['glass+fx'])} |${(r.pass.sims?.[0] ?? 0).toFixed(0).padStart(4)} |${((r.pass.screen?.[0] ?? 0) + (r.pass.sky?.[0] ?? 0)).toFixed(0).padStart(4)} |${(r.up.buf / 1024).toFixed(0).padStart(5)} +${(r.up.tex / 1024).toFixed(0).padStart(5)} KB${o ? ` | was ${o.calls.toFixed(0)}, ${k(o.tris).trim()}` : ''}`; table.push(row);
    line(`\n${l} ${q}  ${((Date.now() - t0) / 1000).toFixed(0)} s   ${r.calls.toFixed(0)} calls, ${k(r.tris).trim()} triangles, ${r.casters} casters, ${r.programs} programs${r.mem ? `, textures ${MB(r.mem.tex)} (${r.mem.nTex}), buffers ${MB(r.mem.buf)} (${r.mem.nBuf}), renderbuffers ${MB(r.mem.rb)}` : ''}${r.js ? `, script ${r.js.mean.toFixed(2)} ms (p95 ${r.js.p95.toFixed(2)}), ${r.js.garbageKB.toFixed(0)} KB garbage per frame, ${r.js.mobs} pests, ${r.js.objects} objects (matrices ${r.js.matrices.toFixed(2)} ms)` : ''}`);
    line(`    ${pad('', 40)}${'shadow'.padStart(11)} ${'solid'.padStart(12)} ${'glass+fx'.padStart(12)}`); for (const x of r.objs.slice(0, top)) line(`    ${pad(x.n.slice(-38), 40)}${two(x.shadow)}  ${two(x.solid)}  ${two(x['glass+fx'])}   ${x.at} x ${x.each}`);
    if (r.js) for (const [t, m, u] of [['ms', r.js.time, 3], ['KB', r.js.heap, 1]]) for (const [f, v] of m.slice(0, top + 4)) line(`    ${v.toFixed(u).padStart(7)} ${t}  ${f}`);
    if (r.mem) for (const [n, s, c] of r.mem.list.slice(0, top)) line(`    ${MB(s).padStart(7)}  ${c > 1 ? c + ' x ' : ''}${n}`);
  } catch (e) { bad++; line(`FAIL ${l} ${q} ${String(e).slice(0, 900)}`); }
  for (const s of logs) line('    ' + s); await p.close(); if (out) fs.writeFileSync(path.join(out, 'cost.json'), JSON.stringify(all));
}
line(`\n${pad('', 17)}  frame      |  shadow    |  solid     |  glass+fx  | sims| full | uploads per frame\n${table.join('\n')}`);
await b.close(); await closeServer(); releaseSlot(); process.exit(bad ? 1 : 0);
