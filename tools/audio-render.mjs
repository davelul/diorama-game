#!/usr/bin/env node
/**
 * Render the sound engine to WAV files and print what a pair of ears would complain about.
 *   node tools/audio-render.mjs jobs.json outdir        (jobs: see Job in tools/audio/offline.ts)
 * Starts its own short-lived dev server.
 */
import fs from 'node:fs'; import path from 'node:path'; import { openAudio, writeWav } from './audio/session.mjs';
const [, , jf, out = '.'] = process.argv; const jobs = JSON.parse(fs.readFileSync(jf, 'utf8')); fs.mkdirSync(out, { recursive: true }); const au = await openAudio();
/** CPU seconds used so far by every thread of our browser, by thread name (Linux only). */
const cpu = () => { const o = {}; try { const kids = {}, all = fs.readdirSync('/proc').filter((d) => /^\d+$/.test(d)); for (const p of all) try { const st = fs.readFileSync(`/proc/${p}/stat`, 'utf8'); const pp = st.slice(st.lastIndexOf(')') + 2).split(' ')[1]; (kids[pp] ??= []).push(p); } catch {} const walk = (p) => { for (const k of kids[p] ?? []) { try { const q = fs.readFileSync(`/proc/${k}/stat`, 'utf8'), g = q.slice(q.lastIndexOf(')') + 2).split(' '); o['ALL'] = (o['ALL'] ?? 0) + (+g[11] + +g[12]) / 100; for (const t of fs.readdirSync(`/proc/${k}/task`)) { const st = fs.readFileSync(`/proc/${k}/task/${t}/stat`, 'utf8'), n = st.slice(st.indexOf('(') + 1, st.lastIndexOf(')')), f = st.slice(st.lastIndexOf(')') + 2).split(' '); o[n] = (o[n] ?? 0) + (+f[11] + +f[12]) / 100; } } catch {} walk(k); } }; walk(process.pid); } catch {} return o; };
for (const j of jobs) {
  try {
    const c0 = cpu(), r = await au.render(j), ch = r.ch, n = ch[0].length; writeWav(path.join(out, j.name + '.wav'), ch, r.sr); if (r.trace) fs.writeFileSync(path.join(out, j.name + '.trace.json'), JSON.stringify(r.trace)); console.log(`${j.name}: ${(n / r.sr).toFixed(1)}s rendered in ${(r.wall / 1000).toFixed(1)}s (js ${(r.steps / 1000).toFixed(2)}s) glue ${r.reduction[0].toFixed(1)} dB, limiter ${r.reduction[1].toFixed(1)} dB, voices ${r.voices}, bank ${(r.bytes / 1e6).toFixed(0)} MB`); const c1 = cpu(), top = Object.entries(c1).map(([k, v]) => [k, v - (c0[k] ?? 0)]).filter(([, v]) => v > 0.2).sort((a, b) => b[1] - a[1]).slice(0, 5); console.log('    cpu s:', top.map(([k, v]) => `${k} ${v.toFixed(2)}`).join(', ')); for (const l of r.log) console.log('   ', l);
  } catch (e) { console.log(j.name, 'FAILED', String(e).slice(0, 900)); }
}
await au.close(); process.exit(0);
