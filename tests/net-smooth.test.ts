import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Rng } from '@/core/rng';
import { FramePacer } from '@/game/pacer';
import { LocalSession, type Session } from '@/game/session';
import { ManualClock } from '@/net/clock';
import { NetClientSession } from '@/net/client';
import { NetHostSession } from '@/net/host';
import { LoopNet } from '@/net/transport-loop';
import { def } from '@/levels/testbed/def';
import type { GameState } from '@/sim/types';
import { CameraRig } from '@/view/camera';
import type { ViewCtx } from '@/view/types';
import { runSetup } from './net-util';

/** Pixels per unit on a 1080p screen at the usual camera distance. */
const PX = 50;
/**
 * What an eye on the screen sees: positions as drawn, taken at the moments the pictures really appear. `shake` is how much the change from picture to picture
 * differs from an even glide (second differences, in pixels), over everything that moves; what one notices is not the average but the worst few per cent.
 */
class Eye {
  private last = new Map<string, { x: number; z: number; y: number; vx: number; vz: number; vy: number; n: number }>(); readonly d: Record<string, number[]> = {}; private seen = new Set<string>();
  private rig = new CameraRig(); private ctx = { engine: { camera: new THREE.PerspectiveCamera(), focus: new THREE.Vector3(), dof: { aperture: 0 } }, def, y: () => 0, vfx: { shake: 0, takeKick: () => 0 }, localSlots: [0] };
  /** `steady`: the heroes have been running straight on for a while; turns are meant to be seen. */
  look(s: Session, dt: number, steady: boolean): void {
    const st: GameState = s.state, a = s.alpha; this.seen.clear();
    const c = this.ctx as unknown as ViewCtx; c.localSlots[0] = s.slot; c.state = st; c.alpha = a; c.dt = dt; this.rig.update(c); if (steady) this.point('camera', 0, this.rig.target.x, this.rig.target.z, 0);
    if (steady) for (const h of st.heroes) this.point('hero' + (h.id === s.slot ? '' : 's'), h.id, h.px + (h.x - h.px) * a, h.pz + (h.z - h.pz) * a, 0);
    for (const e of st.enemies) this.point('pest', e.id, e.px + (e.x - e.px) * a, e.pz + (e.z - e.pz) * a, e.alt);
    for (const q of st.soldiers) this.point('soldier', q.id, q.px + (q.x - q.px) * a, q.pz + (q.z - q.pz) * a, 0);
    for (const q of st.projectiles) this.point('shot', q.id, q.px + (q.x - q.px) * a, q.pz + (q.z - q.pz) * a, q.py + (q.y - q.py) * a);
    for (const k of this.last.keys()) if (!this.seen.has(k)) this.last.delete(k);
  }
  private point(kind: string, id: number, x: number, z: number, y: number): void {
    const k = kind + id, p = this.last.get(k); this.seen.add(k); if (!p) { this.last.set(k, { x, z, y, vx: 0, vz: 0, vy: 0, n: 0 }); return; }
    const vx = x - p.x, vz = z - p.z, vy = y - p.y; if (++p.n > 3) (this.d[kind] ??= []).push(Math.hypot(vx - p.vx, vz - p.vz, kind === 'shot' ? vy - p.vy : 0) * PX); p.x = x; p.z = z; p.y = y; p.vx = vx; p.vz = vz; p.vy = vy;
  }
  q(kind: string, f: number): number { const a = [...(this.d[kind] ?? [0])].sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.floor(a.length * f))]; }
}
type Who = 'alone' | 'host' | 'guest';
/** One run on three machines with screens of `hz`; every machine's pictures come at even intervals, but its code runs a little late, and never equally late. */
async function watch(hz: number, o: { sloppy: boolean; weather?: { latency: number; jitter: number; loss: number }; seconds?: number }): Promise<Record<Who, Eye>> {
  const clock = new ManualClock(), rng = new Rng(5), setup = runSetup(2), net = new LoopNet(clock, () => rng.next(), o.weather ?? { latency: 40, jitter: 20, loss: 0.02 });
  const alone = new LocalSession(setup, def), host = new NetHostSession(setup, def, 0, { clock }), guest = new NetClientSession(setup, def, 1, { clock }), room = await net.transport().listen();
  room.onLink = (l) => { l.onMessage = (_, d) => { host.receive('g', d); }; host.attach('g', l, 1); }; const c = net.transport().connect(room.code); clock.advance(500); const l = await c; l.onMessage = (_, d) => { guest.receive(d); }; guest.setLink(l); host.begin();
  const T = 1000 / hz, all: [Who, Session][] = [['alone', alone], ['host', host], ['guest', guest]], pacers = all.map(() => new FramePacer()), eyes = { alone: new Eye(), host: new Eye(), guest: new Eye() }, late = all.map(() => 0);
  for (const s of [alone, host]) { s.send(0, { t: 'cheat', what: 'gold', v: 3000 }); for (const [i, t] of (['watch', 'thimble', 'lens', 'watch'] as const).entries()) s.send(0, { t: 'build', plot: i, tower: t }); s.send(0, { t: 'cheat', what: 'wave', v: 6 }); s.send(0, { t: 'cheat', what: 'start' }); }
  const base = clock.now(), frames = Math.round((o.seconds ?? 22) * hz);
  for (let k = 0; k < frames; k++) {
    const vs = base + k * T; if (o.sloppy) for (let i = 0; i < 3; i++) late[i] = rng.chance(0.06) ? rng.range(3, T * 0.9) : rng.range(0.1, 2.2); const order = [0, 1, 2].sort((a, b) => late[a] - late[b]);
    for (const i of order) {
      clock.advance(Math.max(0, vs + late[i] - clock.now())); const [who, s] = all[i], given = o.sloppy ? Math.round(vs) : vs, dt = pacers[i].step(given), t = k * T / 1000, turn = t / 2.4 % 1;
      const m = { mx: Math.floor(t / 2.4) & 1 ? 0.7 : -0.7, mz: 0, pour: false, focus: 0 }; s.setInput(s.slot, m); if (who === 'alone') s.setInput(1, m);
      s.update(Math.min(0.05, dt)); s.drainEvents(); if (k > hz * 4) eyes[who].look(s, Math.min(0.05, dt), turn > 0.35);
    }
  }
  return eyes;
}
const KINDS = ['hero', 'heros', 'camera', 'pest', 'shot'] as const;
const report = (label: string, e: Record<Who, Eye>): void => { if (process.env.NET_DEBUG) for (const w of ['alone', 'host', 'guest'] as const) process.stderr.write(`${label.padEnd(14)} ${w.padEnd(6)} ${KINDS.map((k) => `${k} ${e[w].q(k, 0.5).toFixed(3)}/${e[w].q(k, 0.9).toFixed(3)}/${e[w].q(k, 0.97).toFixed(3)}`).join('  ')}\n`); };

/** Shots fall in an arc and bounce off things, so only the common case counts for them; for the rest a quarter of a pixel now and then is the limit. */
const quiet = (e: Eye, w: string, k: string): void => { if (k === 'shot') expect(e.q(k, 0.9), `${w} ${k}`).toBeLessThan(0.8); else expect(e.q(k, 0.97), `${w} ${k}`).toBeLessThan(0.25); };

describe('nothing trembles', { timeout: 120000 }, () => {
  for (const hz of [60, 75, 120, 144, 165]) it(`${hz} pictures a second`, async () => {
    const e = await watch(hz, { sloppy: true }); report(`${hz} Hz`, e);
    for (const w of ['alone', 'host', 'guest'] as const) for (const k of KINDS) { expect(e[w].d[k].length, `${w} ${k}`).toBeGreaterThan(100); quiet(e[w], w, k); }
  });
  it('60 pictures, a bad line', async () => { const e = await watch(60, { sloppy: true, weather: { latency: 90, jitter: 60, loss: 0.08 } }); report('60 Hz bad', e); for (const k of KINDS) quiet(e.guest, 'guest', k); });
});
