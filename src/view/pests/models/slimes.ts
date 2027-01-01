/** Slimes: dew from the cloud sea that has swallowed splinters of a star. The big one has the small ones inside already; when it bursts, they hop on. */
import { lerp } from '@/core/math';
import { blob, drop, hop, jellyFace, jellySkin, wag } from '../jelly';
import { crystal, SKIN, SKY } from '../kit';
import { hex, PAT, Sculpt, vec, type V3 } from '../sculpt';
import type { PestModel } from '../types';
import { crown } from './parts';

/** the big one: a hill of jelly with a crest like a wave about to break */
export function dustbunny(): PestModel {
  const s = new Sculpt(), aqua = hex('#20b2f0'), deep = hex('#1c2fc4'), pale = hex('#c8fbff'); // 1 body, 2 upper half, 3 crest, 4..6 drops
  const skin = jellySkin({ col: aqua, deep, star: [0.42, 0.165], hue: 0.105, brood: true });
  const b = blob(s, { rad: [[0, 0.52], [0.05, 0.565], [0.20, 0.555], [0.38, 0.47], [0.54, 0.315], [0.70, 0.180], [0.90, 0.112], [1.14, 0.064], [1.40, 0.004]], bend: { from: 0.60, turn: 2.9, side: 0.55, pow: 1.05 }, n: 22, m: 26 }, skin);
  for (const [x, y, z, dx, dz, l, q] of [[0.26, 0.47, -0.15, 0.75, -0.50, 0.42, 0.092], [0.04, 0.46, -0.33, 0.05, -1.0, 0.36, 0.080], [0.36, 0.32, -0.22, 1.0, -0.60, 0.24, 0.060]] as const) crystal(s, [x, y, z], [dx, 0.95, dz], l, q, SKIN.star(0.5), 2); // more than it could swallow
  swallowed(s, [-0.235, 0.475, -0.120], [-0.62, 1, -0.42], 2); // a knight's sword, not quite gone down
  jellyFace(s, b, { eye: { x: 0.205, y: 0.345, r: [0.108, 0.138], iris: hex('#2450e0'), lid: hex('#35c4f6'), slant: 0.90 }, mouth: { y: 0.185, r: [0.250, 0.135], fangs: 2 } }, skin);
  for (let i = 0; i < 3; i++) s.ball([0, 0, 0], [0.065, 0.065, 0.065], { col: aqua, col2: pale, pat: PAT.trim, a2: 0.5, gloss: 1, bone: 4 + i }, 7, 5);
  crown(s, [0.06, 1.06, -0.05], 0.19, 2);
  return {
    type: 'dustbunny', bones: 7, body: s.build(), top: 1.08, head: [2, 0, 0.66, 0.20], foot: [0.58, 0.58], dieDur: 0.24, dust: '#c8fbff', dust2: '#35c8f0', half: 0.45,
    pose(r, v) { const h = hop(r, v, { stride: 1.05, leap: 0.40, top: 0.30 }); wag(r, v, 3, 2, b.neck, h); for (let i = 0; i < 3; i++) drop(r, v, 4 + i, [0, 0, 0], 0.11 + i * 0.36, h, { out: 0.66, high: 0.34 + 0.08 * i }); },
  };
}

/** A sword to the hilt in jelly: blade, guard, grip, pommel. */
function swallowed(s: Sculpt, at: V3, dir: V3, bone: number): void {
  const D = vec.norm(dir), X = vec.norm(vec.cross(D, [0, 0, 1])), p = (a: number, x = 0): V3 => [at[0] + D[0] * a + X[0] * x, at[1] + D[1] * a + X[1] * x, at[2] + D[2] * a + X[2] * x];
  s.loft({ path: [p(-0.06), p(0.155)], sec: () => [0.046, 0.013], n: 4, m: -1, ts: 'lin', up: [0, 0, 1] }, { ...SKIN.steel(), bone }); s.tube([p(0.190, -0.135), p(0.160, -0.07), p(0.160, 0.07), p(0.190, 0.135)], [0.018, 0.026, 0.026, 0.018], { ...SKIN.gold(), bone }, 5, 4); s.tube([p(0.165), p(0.320)], [0.024, 0.021], { col: SKY.leather, col2: SKY.leatherDeep, pat: PAT.stripe, a2: 0.4, uv: (q) => [0, q.v * 4], bone }, 5, 2); s.ball(p(0.335), 0.034, { ...SKIN.gold(), bone }, 5, 4);
}

/** the small one: a drop with a curl, one splinter, and no brother it would not race */
export function dustling(): PestModel {
  const s = new Sculpt(), mint = hex('#22c4e2'), deep = hex('#1638c0'); // 1 body, 2 upper half, 3 curl
  const skin = jellySkin({ col: mint, deep, star: [0.225, 0.100], hue: 0.105, vary: 0.9 });
  const b = blob(s, { rad: [[0, 0.285], [0.03, 0.312], [0.12, 0.308], [0.23, 0.255], [0.33, 0.165], [0.44, 0.095], [0.58, 0.052], [0.76, 0.003]], bend: { from: 0.34, turn: 2.8, side: 0.45, pow: 1.05 }, n: 17, m: 19 }, skin);
  jellyFace(s, b, { eye: { x: 0.112, y: 0.190, r: [0.064, 0.086], iris: hex('#2450e0'), lid: hex('#6fe6dc'), slant: 0.16 }, mouth: { y: 0.100, r: [0.066, 0.050], fangs: 1 }, blush: hex('#ff8fc0') }, skin);
  crown(s, [0.03, 0.60, -0.03], 0.12, 2);
  return {
    type: 'dustling', bones: 4, body: s.build(), top: 0.60, head: [2, 0, 0.44, 0.08], foot: [0.32, 0.32], dieDur: 0.24, dust: '#d8fdff', dust2: '#48e0e8', half: 0.28,
    pose(r, v) { const h = hop(r, v, { stride: 0.72, leap: lerp(0.28, 0.36, v.seed), top: 0.17 }); wag(r, v, 3, 2, b.neck, h, { amp: 1.2 }); },
  };
}
