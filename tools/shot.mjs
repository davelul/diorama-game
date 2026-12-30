#!/usr/bin/env node
/**
 * Render the game headlessly (SwiftShader) and save a PNG.
 *   node tools/shot.mjs "level=cove&day=0.4" out.png [--step 4] [--frames 2] [--size 1280x720] [--eval "js run after ready"] [--ui] [--timeout 180]
 *   several: node tools/shot.mjs --batch jobs.json   ([{url,out,step,size,frames,eval,views}])
 *   MANY VIEWS FROM ONE LOAD (much faster, prefer this): --views "day=0.1;day=0.5&cam=0,45,60;beauty=1" → out-0.png, out-1.png ... plus a contact sheet out.png
 *     works in ?lab=level (cam, day, beauty, mech), in ?level= runs (day, yaw, zoom, hero=x,z) and in any lab that returns set(params). Each view advances --vstep seconds (default 0.3).
 *   --perf: prints what one whole frame costs, per pass (draw calls, triangles, target size)
 * Needs the shared dev server on :5173 (npm run dev). At most VITRINE_JOBS (default 3) shots run at once machine-wide.
 */
import { createRequire } from 'node:module';
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const { chromium } = createRequire('/')('playwright');
const a = process.argv.slice(2); const opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; };
const jobs = a.includes('--batch') ? JSON.parse(fs.readFileSync(opt('batch'), 'utf8')) : [{ url: a[0], out: a[1], step: +opt('step', 1), frames: +opt('frames', 2), size: opt('size', '1280x720'), eval: opt('eval', ''), ui: a.includes('--ui'), views: opt('views', '') ? opt('views').split(';') : null, vstep: +opt('vstep', 0.3) }];
const timeout = +opt('timeout', 240) * 1000; const base = process.env.VITRINE_URL ?? 'http://127.0.0.1:5173/';
// machine-wide semaphore
const N = +(process.env.VITRINE_JOBS ?? 3); const dir = '/tmp/vitrine-locks'; fs.mkdirSync(dir, { recursive: true }); let mine = null;
const release = () => { if (mine) { try { fs.rmSync(mine); } catch {} mine = null; } }; process.on('exit', release); process.on('SIGINT', () => process.exit(1)); process.on('SIGTERM', () => process.exit(1));
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
while (!mine) { for (let i = 0; i < N && !mine; i++) { const f = path.join(dir, 'slot' + i); try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); mine = f; } catch { try { const pid = +fs.readFileSync(f, 'utf8'); if (pid && !alive(pid)) fs.rmSync(f); } catch {} } } if (!mine) await new Promise((r) => setTimeout(r, 400 + Math.random() * 400)); }
const t0 = Date.now(); let bad = 0;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
for (const j of jobs) {
  const [w, h] = (j.size ?? '1280x720').split('x').map(Number);
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const logs = []; page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) || /^\[v\]/.test(m.text())) logs.push(m.type() + ': ' + m.text().slice(0, 1800)); }); page.on('pageerror', (e) => logs.push('pageerror: ' + (e.stack ?? e)));
  try {
    page.setDefaultTimeout(timeout);
    await page.goto(base + '?shot=1&' + j.url, { waitUntil: 'load' });
    await page.waitForFunction(() => !!window.__v, null, { timeout: 60000 });
    const err = await page.evaluate(async () => { try { await window.__v.ready; return null; } catch (e) { return String(e?.stack ?? e); } });
    if (err) throw new Error('boot failed: ' + err);
    if (j.eval) { const r = await page.evaluate(j.eval); if (r !== undefined) console.log('eval →', typeof r === 'string' ? r : JSON.stringify(r)); }
    await page.evaluate(([s, f]) => window.__v.step(s, f), [j.step ?? 1, j.frames ?? 2]);
    if (j.after) { const r = await page.evaluate(j.after); if (r !== undefined) console.log('after →', typeof r === 'string' ? r : JSON.stringify(r)); }
    fs.mkdirSync(path.dirname(path.resolve(j.out)), { recursive: true });
    if (!j.ui) await page.addStyleTag({ content: '#ui{display:none!important}' });
    if (j.views?.length) {
      const outs = []; for (let i = 0; i < j.views.length; i++) { await page.evaluate(async ([q, s, f]) => { window.__v.set?.(q); await window.__v.step(s, f); }, [j.views[i], j.vstep ?? 0.3, j.frames ?? 2]); const o = j.out.replace(/(\.\w+)$/, `-${i}$1`); await page.screenshot({ path: o, timeout }); outs.push(o); }
      const cols = outs.length > 4 ? 3 : outs.length > 1 ? 2 : 1; execFileSync('montage', [...outs, '-tile', `${cols}x`, '-geometry', `${Math.round(1440 / cols)}x+4+4`, '-background', '#111', '-depth', '8', 'PNG24:' + j.out]);
    } else await page.screenshot({ path: j.out, timeout });
    if (j.perf ?? a.includes('--perf')) console.log(await page.evaluate(async () => {
      const r = window.__v.engine.renderer, i = r.info, rows = []; const was = i.autoReset; i.autoReset = false; const orig = r.render.bind(r); let depth = 0;
      r.render = (sc, cam) => { const c0 = i.render.calls, t0 = i.render.triangles, rt = r.getRenderTarget(); depth++; orig(sc, cam); depth--; if (!depth) rows.push([sc.name || sc.type || sc.constructor.name, rt ? `${rt.width}x${rt.height}` : 'screen', i.render.calls - c0, i.render.triangles - t0]); };
      i.reset(); await window.__v.step(1 / 30, 1); const tot = [i.render.calls, i.render.triangles]; delete r.render; i.autoReset = was;
      const m = new Map(); for (const [n, s, c, t] of rows) { const k = n + ' ' + s, e = m.get(k) ?? [0, 0, 0]; e[0]++; e[1] += c; e[2] += t; m.set(k, e); }
      return `frame: ${tot[0]} calls, ${(tot[1] / 1e6).toFixed(2)} M tris, ${rows.length} render() calls\n` + [...m].sort((x, y) => y[1][2] - x[1][2]).slice(0, 14).map(([k, e]) => `  ${k}  ×${e[0]}  ${e[1]} calls  ${(e[2] / 1e3).toFixed(0)}k`).join('\n');
    }));
    const info = await page.evaluate(() => { const i = window.__v.engine.renderer.info; return { calls: i.render.calls, tris: i.render.triangles, geos: i.memory.geometries, tex: i.memory.textures, programs: i.programs?.length }; });
    console.log(`ok ${j.out} ${w}x${h} ${((Date.now() - t0) / 1000).toFixed(1)}s last-pass:${JSON.stringify(info)}`);
  } catch (e) { bad++; console.log('FAIL', j.url, String(e).slice(0, 2500)); }
  const uniq = [...new Set(logs)]; if (uniq.length) console.log(uniq.slice(0, 12).join('\n'));
  await page.close();
}
await browser.close(); release(); process.exit(bad ? 1 : 0);
