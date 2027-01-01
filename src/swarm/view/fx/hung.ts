/**
 * Weapons one can see without their going off: what hangs on a Warden, floats beside him, or is called up for a moment.
 *   lantern  at the hip, on a short thread       lens     over the right shoulder, turned to where its beam goes      globe    beside the left shoulder, turning
 *   leyden   over the left shoulder              censer   behind him on a chain                                       musicbox a harp in the air for as long as a note takes
 *   cuckoo   a bell as high as a house over the middle of the picture, one swing a stroke
 * The mortar and the knights' horn show nothing here on purpose (horde.md 8.3). Everything is an instance of the batch `things`, the bell alone is see-through and has a batch of its own.
 */
import * as THREE from 'three';
import { damp, lerpAngle } from '@/core/math';
import { col, rnd } from '@/view/fx/common';
import { Q, mulQ, yawQ } from '@/view/fx/solids';
import { SHF, type SwarmEvent, type SwarmHero } from '../../types';
import type { MakeSystem } from '../types';
import { WHITE, kitOf, smoothstep } from './kit';
import { P } from './palette';
import { Lit, ST, thingShapes } from './shapes';

/** figures are drawn this much nearer to the eye than they stand (figures.ts): what hangs on them has to come along */ const PULL = 1.4;
/** where it hangs: to his right, up, forward (units of a Warden 1 high), the length of its thread (0 = floats), its size */
interface Place { side: number; up: number; ahead: number; thread: number; size: number }
const PLACE = {
  lantern: { side: 0.5, up: 1.02, ahead: 0.06, thread: 0.3, size: 0.68 }, censer: { side: 0.2, up: 1.3, ahead: -0.62, thread: 0.5, size: 0.72 },
  lens: { side: 0.66, up: 1.85, ahead: -0.22, thread: 0, size: 0.74 }, globe: { side: -0.74, up: 1.42, ahead: 0.05, thread: 0, size: 0.72 }, leyden: { side: -0.6, up: 2.1, ahead: -0.25, thread: 0, size: 0.72 },
} satisfies Record<string, Place>;
type Hung = keyof typeof PLACE;
const SHAPE: Record<Hung, number> = { lantern: ST.SPARK, censer: ST.KETTLE, lens: ST.SUNSTONE, globe: ST.ICEBALL, leyden: ST.THUNDER }, KINDS = Object.keys(PLACE) as Hung[];
/** a thing on a thread, or one that floats after him: where it is, where it was, how brightly it has just answered */
interface Bob { x: number; y: number; z: number; px: number; py: number; pz: number; live: boolean; hot: number }
const HARP = 0.42, SWING = 0.9, BREW = col('#5fcf8a'), BREW_PALE = col('#d4ffd0'), BRONZE = col('#ffd9a0');

export const hung: MakeSystem = (c0) => {
  const kit = kitOf(c0)!, { core, things } = kit, bobs = Array.from({ length: 4 }, () => Object.fromEntries(KINDS.map((k) => [k, { x: 0, y: 0, z: 0, px: 0, py: 0, pz: 0, live: false, hot: 0 }])) as Record<Hung, Bob>);
  const harps: { by: number; x: number; z: number; t: number; deep: boolean }[] = [], eye = new THREE.Vector3(); let toll = 9, side = 1, loud = 1, still = 0, wan = 0;
  const bell = new Lit(c0.engine.scene, [thingShapes()[ST.BELL]], 1, 'swarm-bell', false), m = bell.mesh.material as THREE.MeshStandardMaterial; m.transparent = true; m.depthWrite = false; m.userData.ink = 0; bell.mesh.renderOrder = 44; bell.mesh.receiveShadow = false;
  /** put a thing where the eye sees (x, y, z), but as much nearer as the figure it belongs to */
  const put = (shape: number, x: number, y: number, z: number, k: number, glow: number): void => { const dx = eye.x - x, dy = eye.y - y, dz = eye.z - z, l = PULL / (Math.sqrt(dx * dx + dy * dy + dz * dz) || 1); things.push(shape, x + dx * l, y + dy * l, z + dz * l, Q.x, Q.y, Q.z, Q.w, k, k, k, WHITE, WHITE, glow); };
  function hang(h: SwarmHero, kind: Hung, evolved: boolean, dt: number, now: number, x: number, z: number, yaw: number, big: number): void {
    const b = bobs[h.id & 3][kind], p: Place = PLACE[kind], sn = Math.sin(yaw), cs = Math.cos(yaw), y = kit.core.ground.y(x, z), ax = x - cs * p.side * big + sn * p.ahead * big, az = z + sn * p.side * big + cs * p.ahead * big, ay = y + p.up * big, L = p.thread * big; b.hot = Math.max(0, b.hot - dt * 3);
    if (!b.live || (b.x - ax) ** 2 + (b.z - az) ** 2 > 9) { b.x = b.px = ax; b.y = b.py = ay - L; b.z = b.pz = az; b.live = true; }
    const k = p.size * big * (evolved ? 1.16 : 1) * (1 + 0.22 * b.hot), glow = 1 + 0.9 * b.hot;
    if (L > 0) { // a weight on a thread: it lags, swings out in turns and comes to rest
      const t = Math.min(dt, 0.05); if (t > 0) { const f = Math.exp(-2.2 * t), vx = (b.x - b.px) * f, vy = (b.y - b.py) * f, vz = (b.z - b.pz) * f; b.px = b.x; b.py = b.y; b.pz = b.z; b.x += vx; b.y += vy - 20 * t * t; b.z += vz; } let dx = b.x - ax, dy = b.y - ay, dz = b.z - az, l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1; dx /= l; dy /= l; dz /= l; if (dy > -0.5) { dy = -0.5; l = Math.sqrt(dx * dx + dy * dy + dz * dz); dx /= l; dy /= l; dz /= l; } b.x = ax + dx * L; b.y = ay + dy * L; b.z = az + dz * L;
      // the quaternion that turns straight down into the thread
      const w = 1 - dy, n = 1 / Math.sqrt(dz * dz + dx * dx + w * w), s = Math.sin(yaw / 2), c = Math.cos(yaw / 2); mulQ(-dz * n, 0, dx * n, w * n, 0, s, 0, c); put(SHAPE[kind], ax, ay, az, k, glow);
      if (kind === 'censer' && Math.random() < dt * 3.4 * (1 - 0.6 * kit.busy)) core.sprites.emit(P.steam, b.x, b.y - 0.1, b.z, -sn * 0.5 + rnd(-0.2, 0.2), 0.7, -cs * 0.5, 0.62, Math.random() < 0.5 ? BREW_PALE : BREW, BREW, 0, 0.8);
    } else {
      const f = 1 - Math.exp(-11 * dt); b.x += (ax - b.x) * f; b.z += (az - b.z) * f; b.y += (ay - b.y) * (1 - Math.exp(-16 * dt)); const bob = 0.06 * Math.sin(now * 2.1 + kind.length * 2 + h.id);
      if (kind === 'lens') { yawQ(yaw); const s = Math.sin(0.1 * Math.sin(now * 1.4)), c = Math.cos(0.1 * Math.sin(now * 1.4)); mulQ(Q.x, Q.y, Q.z, Q.w, 0, 0, s, c); } else if (kind === 'globe') yawQ(now * (evolved ? 2.2 : 0.9)); else { yawQ(now * 0.6 + h.id); mulQ(0.13, 0, 0.08, 0.988, Q.x, Q.y, Q.z, Q.w); }
      put(SHAPE[kind], b.x, b.y + bob, b.z, k, glow); if (kind === 'leyden' && Math.random() < dt * (1.6 + 5 * b.hot)) core.sprites.emit(P.zap, b.x + rnd(-0.2, 0.2), b.y + bob + rnd(-0.2, 0.3), b.z + 0.2, 0, 0, 0, 0.55); else if (kind === 'globe' && Math.random() < dt * 1.5) core.sprites.emit(P.rime, b.x + rnd(-0.2, 0.2), b.y, b.z + 0.1, 0, -0.3, 0, 0.7);
    }
  }
  return {
    update(c) {
      const dt = c.dt, now = c.now; eye.copy(c.engine.camera.position);
      for (const h of c.state.heroes) {
        const own = bobs[h.id & 3]; if (h.state !== 'alive' || (h.hero === 'saga' && h.ultT > 0)) { for (const k of KINDS) own[k].live = false; continue; } const x = kit.hx(h), z = kit.hz(h); if (!kit.near(x, z, 2)) continue; const yaw = lerpAngle(h.pdir, h.dir, c.alpha), big = h.flags & SHF.GIANT ? 1.55 : 1;
        for (const k of KINDS) { const w = h.weapons.find((q) => q.id === k); if (w) hang(h, k, w.evolved, dt, now, x, z, yaw, big); else own[k].live = false; }
      }
      for (let i = harps.length - 1; i >= 0; i--) { const q = harps[i], h = kit.hero(q.by); q.t += dt; if (q.t > HARP) { harps.splice(i, 1); continue; } const x = h ? kit.hx(h) : q.x, z = h ? kit.hz(h) : q.z, k = 1.3 * smoothstep(0, 0.07, q.t) * (1 - smoothstep(HARP - 0.1, HARP, q.t)) * (1 + 0.12 * Math.sin(q.t * 40) * Math.exp(-q.t * 9)); if (k < 0.03 || !kit.near(x, z, 2)) continue; yawQ(0.35 * Math.sin(q.t * 14) * Math.exp(-q.t * 6)); mulQ(-0.3, 0, 0, 0.954, Q.x, Q.y, Q.z, Q.w); put(ST.HARP, x + 0.1, kit.y(x, z) + 2.15 + 0.3 * q.t, z, k, 1.2); }
      // the bell: there before the clapper strikes, gone before the next but one
      toll += dt; if (toll < SWING) { const S = c.seen, a = toll / SWING, k = 3.9 * (0.88 + 0.12 * smoothstep(0, 0.1, a)), w = side * 0.42 * Math.cos(a * Math.PI * 1.5) * (1 - 0.5 * a), top = kit.y(S.x, S.z) + 8.6, h = 0.74 * k; m.opacity = 0.55 * loud * smoothstep(0, 0.08, a) * (1 - smoothstep(0.72, 1, a)); mulQ(0.06, 0, 0, 0.998, 0, 0, Math.sin(w / 2), Math.cos(w / 2)); bell.push(0, S.x + Math.sin(w) * h, top - Math.cos(w) * h, S.z - S.hz * 0.3, Q.x, Q.y, Q.z, Q.w, k, k, k, BRONZE, WHITE, 1.1); } bell.flush();
      // the deep bell takes the colour out of everything until its last stroke
      still = Math.max(0, still - dt); wan = damp(wan, still > 0 ? 1 : 0, still > 0 ? 9 : 5, dt); kit.pale = wan > 0.004 ? wan : 0;
    },
    onEvent(e: SwarmEvent, c) {
      if (e.e !== 'fire') return; const w = e.weapon as string; if (w in PLACE) { const b = bobs[e.by & 3]; if (b && e.by >= 0) b[w as Hung].hot = 1; }
      if (w === 'musicbox') { if (harps.length < 6 && kit.near(e.x, e.z, 2)) harps.push({ by: e.by, x: e.x, z: e.z, t: 0, deep: e.evolved }); }
      else if (w === 'cuckoo') { toll = 0; side = -side; loud = e.by === c.slot ? 1 : 0.6; if (e.evolved) still = e.step === 9 ? 0 : 1; }
    },
    dispose() { bell.dispose(); },
  };
};
