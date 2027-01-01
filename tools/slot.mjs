/** Machine-wide, first-come-first-served semaphore for headless browsers. `await takeSlot()` … `releaseSlot()`. */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const N = +(process.env.VITRINE_JOBS ?? 3), dir = '/tmp/vitrine-locks'; let mine = null, ticket = null;
const alive = (p) => { try { process.kill(p, 0); return true; } catch { return false; } };
const rm = (f) => { try { fs.rmSync(f); } catch { /* gone */ } };
export const releaseSlot = () => { if (mine) rm(mine); if (ticket) rm(ticket); mine = ticket = null; };
export async function takeSlot() {
  try { os.setPriority(+(process.env.VITRINE_NICE ?? 10)); } catch { /* not allowed here */ } // browsers paint with what tests and typechecks leave over
  fs.mkdirSync(dir, { recursive: true }); process.on('exit', releaseSlot); process.on('SIGINT', () => process.exit(1)); process.on('SIGTERM', () => process.exit(1));
  ticket = path.join(dir, `q-${Date.now()}-${process.pid}`); fs.writeFileSync(ticket, ''); const me = path.basename(ticket);
  for (;;) {
    const all = fs.readdirSync(dir); const queue = all.filter((f) => f.startsWith('q-')).filter((f) => alive(+f.split('-')[2]) || (rm(path.join(dir, f)), false)).sort();
    let free = []; for (let i = 0; i < N; i++) { const f = path.join(dir, 'slot' + i); try { const p = +fs.readFileSync(f, 'utf8'); if (p && !alive(p)) { rm(f); free.push(f); } } catch { free.push(f); } }
    if (queue.indexOf(me) < free.length) for (const f of free) { try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); mine = f; rm(ticket); ticket = null; return; } catch { /* taken */ } }
    await new Promise((r) => setTimeout(r, 250 + Math.random() * 250));
  }
}
