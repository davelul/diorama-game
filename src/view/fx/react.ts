/**
 * Two elements meet on a monster: the six reactions, for both games (docs/round4/towers.md, 1.7). k = which of the six (REACTIONS in sim/elements.ts): 0 steam, 1 blast, 2 wildfire, 3 shatter, 4 ice roots, 5 storm seeds.
 * (x, y, z) = the middle of the monster, r = how far it reaches (1 = it stays on the one monster; the night has other numbers than the guard).
 * Each has a shape of its own, so that one learns to tell them apart without reading: a white column · a violet star · three curved tongues · splinters and a hard white star · six claws that close · three sparks that hop. Everything is over in half a second, except the claws, which stay as long as they hold.
 */
import * as THREE from 'three';
import { getLang } from '@/core/i18n';
import { REACTION_NAME } from '@/content/charms';
import { col, rnd, vfxSettings } from './common';
import type { Core } from './core';
import { D } from './decals';
import { P, T } from './recipes';
import { RB } from './ribbons';
import { SH } from './shapes';
import { lookQ } from './solids';

const WHITE = new THREE.Color('#ffffff'), PALE = col('#cfe6ff'), FOG = col('#a9c4ea'), ORANGE = col('#ff8a2a'), VIOLET = col('#a05cff'), FIRE = col('#ff7a1e'), DEEP = col('#e02c10'), SUN = col('#ffdc7a'), ICE = col('#9fdcff'), FROST = col('#eafeff'), BLUE = col('#46a8ff'), LEAF = col('#6fe05a'), LIME = col('#e6ffae'), STORM = col('#8a7cff');
/** the two colours of each, for its word: the first fills the letters, the second is for whoever draws an edge */
const INK: readonly THREE.Color[] = [PALE, ORANGE, FIRE, ICE, LEAF, STORM];
/** do something every frame for a while; u runs 0 → 1 */
function play(c: Core, dur: number, f: (u: number) => void): void { const t0 = c.now, step = (): void => { const u = (c.now - t0) / dur; if (u >= 1) return; f(u); c.later(0, step); }; c.later(0, step); }
const ease = (u: number): number => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };
/** where the n nearest others stand, for what jumps from body to body; who is missing is made up, evenly round */
const spots = Array.from({ length: 3 }, () => ({ x: 0, y: 0, z: 0 }));
function others(c: Core, x: number, z: number, r: number): typeof spots {
  const all = (c.ctx?.state as { enemies?: { x: number; z: number; alt?: number; scale?: number }[] } | undefined)?.enemies, got: { x: number; z: number; d: number; h: number }[] = []; if (Array.isArray(all)) for (const e of all) { const d = (e.x - x) ** 2 + (e.z - z) ** 2; if (d > 0.16 && d < r * r) got.push({ x: e.x, z: e.z, d, h: (e.alt ?? 0) + 0.5 * (e.scale ?? 1) }); }
  got.sort((a, b) => a.d - b.d); const a0 = Math.random() * 6.28; spots.forEach((s, i) => { const g = got[i]; if (g) { s.x = g.x; s.z = g.z; s.y = c.y(g.x, g.z) + g.h; } else { const a = a0 + i * 2.09, q = Math.min(r, 3) * rnd(0.55, 0.8); s.x = x + Math.sin(a) * q; s.z = z + Math.cos(a) * q; s.y = c.y(s.x, s.z) + 0.3; } }); return spots;
}
/** how big a mark on the ground is that belongs to the one monster alone */
const own = (r: number): number => Math.max(1, Math.min(1.5, r));

export function react(c: Core, k: number, x: number, y: number, z: number, r: number): void {
  const g = c.y(x, z), S = c.sprites;
  switch (k) {
    case 0: { // steam: a white column that shoots straight up, and pale lines running out from under it
      for (let i = S.count(7); i > 0; i--) S.emit(P.steam, x + rnd(-0.14, 0.14), y + rnd(-0.2, 0.3), z + rnd(-0.14, 0.14), rnd(-0.25, 0.25), rnd(2.6, 6.2), rnd(-0.25, 0.25), rnd(0.85, 1.5), WHITE, FOG);
      S.emit(P.pop, x, y + 0.1, z, 0, 0, 0, 1.5 * own(r), WHITE, PALE); c.decals.add(D.BURST, x, z, 1.5 * own(r), PALE, 0.4, { p: 1 }); c.flash(x, y + 0.9, z, WHITE, 16, 5, 0.22); break;
    }
    case 1: { // blast: one orange star in a violet one, with lightning in its edge
      S.emit(P.crit, x, y, z, 0, 0, 0, 0.72 * r, VIOLET, col('#4a1f9a'), 0, 0.75); S.emit(P.flare, x, y, z, 0, 0, 0, 1.0 * r, SUN, ORANGE); c.decals.add(D.BURST, x, z, r, ORANGE, 0.42, { p: 1 }); c.decals.add(D.RING, x, z, r, VIOLET, 0.36, { p: 1 });
      for (let i = 0; i < 3; i++) { const a = i * 2.09 + rnd(0, 1), q = r * rnd(0.55, 0.8); S.emit(P.zap, x + Math.sin(a) * q, y + rnd(-0.1, 0.5), z + Math.cos(a) * q, 0, 0, 0, 0.9, WHITE, VIOLET, 0.04 + i * 0.05); } c.puff(P.ember, 6, x, y, z, r * 1.5, 3, 0.2, 1.4, SUN, ORANGE); c.flash(x, y + 0.8, z, '#ff9a50', 26, r * 2.4, 0.26); break;
    }
    case 2: { // wildfire: three tongues leap in a bow from the one to the next, and something burns where they land
      const P0 = others(c, x, z, Math.max(2.5, r)).map((q) => ({ ...q })); c.puff(P.flame, 3, x, y - 0.2, z, 0.8, 1.6, 0.2, 1.3);
      P0.forEach((q, i) => { const dx = q.x - x, dz = q.z - z, l = Math.hypot(dx, dz) || 1, side = (i % 2 ? -1 : 1) * l * 0.3, mx = (x + q.x) / 2 - (dz / l) * side, mz = (z + q.z) / 2 + (dx / l) * side, my = Math.max(y, q.y) + 0.35 + l * 0.16; let hit = false;
        play(c, 0.34, (u) => { const hd = Math.min(1, u / 0.62), tl = Math.max(0, (u - 0.3) / 0.7); for (const [w, cl, glow] of [[0.3, FIRE, 0], [0.15, SUN, 1]] as const) { c.ribbons.begin(RB.STREAK, w * (1 - 0.55 * u), cl, 1, glow, i * 0.3); for (let j = 0; j <= 10; j++) { const t = tl + (hd - tl) * (j / 10), v = 1 - t; c.ribbons.pt(x * v * v + mx * 2 * v * t + q.x * t * t, y * v * v + my * 2 * v * t + q.y * t * t, z * v * v + mz * 2 * v * t + q.z * t * t); } } if (hd >= 1 && !hit) { hit = true; c.puff(P.flame, 4, q.x, q.y - 0.3, q.z, 0.5, 1.5, 0.3, 1.25); S.emit(P.star, q.x, q.y, q.z, 0, 0, 0, 0.9, SUN, DEEP); } }); });
      c.flash(x, y + 0.8, z, '#ff7a2a', 14, 6, 0.3); break;
    }
    case 3: { // shatter: it cracks like glass, and one hard white star says that the armour is gone
      c.toss(T.ice, 8, x, y, z, 4.2, 5.2, FROST, ICE, 1.05); c.decals.add(D.CRACK, x, z, own(r), col('#6a7ac8'), 1.0); S.emit(P.clang, x, y, z, 0, 0, 0, 2.3, WHITE, BLUE, 0, 1.2); S.emit(P.glint, x, y + 0.1, z, 0, 0, 0, 3.4 * 1.2, WHITE, null, 0.03, 1.1); c.puff(P.rime, 5, x, y, z, 2.6, 2.2, 0.2, 1.1); c.flash(x, y + 0.7, z, '#cfe4ff', 18, 5, 0.18); break;
    }
    case 4: { // ice roots: six claws come out of the ground in a ring, bend inward and close over it
      const R = own(r) * 0.92, a0 = Math.random() * 6.28, h = Math.max(0.9, (y - g) * 1.7); c.decals.add(D.FROST, x, z, 1.15 * own(r), ICE, 1.5); c.puff(P.rime, 5, x, g + 0.2, z, 1.6, 2, R, 1.1); c.flash(x, g + 0.8, z, '#9fe6d8', 9, 4, 0.3);
      play(c, 1.4, (u) => { const t = u * 1.4, up = ease(t / 0.16), shut = ease((t - 0.1) / 0.24), off = ease((t - 1.22) / 0.18); for (let i = 0; i < 6; i++) { const a = a0 + i * 1.047, s = Math.sin(a), q = Math.cos(a), big = (i % 2 ? 0.82 : 1) * up * (1 - off), lo = 0.34 * shut, hi = 0.5 + 0.72 * shut; if (big < 0.03) continue; const l1 = h * 0.62 * big, l2 = h * 0.6 * big, bx = x + s * R, bz = z + q * R, d1x = -s * lo, d1z = -q * lo, n1 = Math.hypot(d1x, 1, d1z), tx = bx + (d1x / n1) * l1, ty = g - 0.05 + l1 / n1, tz = bz + (d1z / n1) * l1, d2x = -s * hi, d2z = -q * hi, n2 = Math.hypot(d2x, 0.75, d2z);
        let o = lookQ(d1x, 1, d1z, a); c.light.push(SH.ICE, (bx + tx) / 2, (g - 0.05 + ty) / 2, (bz + tz) / 2, o.x, o.y, o.z, o.w, 1.5 * big, 1.5 * big, l1 * 1.25, LEAF, LEAF, 0.55); o = lookQ(d2x, 0.75, d2z, a); c.light.push(SH.ICE, tx + (d2x / n2) * l2 * 0.34, ty + (0.75 / n2) * l2 * 0.34, tz + (d2z / n2) * l2 * 0.34, o.x, o.y, o.z, o.w, 1.25 * big, 1.25 * big, l2 * 0.95, FROST, ICE, 0.9); } }); break;
    }
    case 5: { // storm seeds: three sparks hop away in a high bow and crack where they come down
      S.emit(P.pop, x, y, z, 0, 0, 0, 1.0, LIME, STORM); const P0 = others(c, x, z, Math.max(3, r)).map((q) => ({ ...q })), id = 7e5 + Math.floor(Math.random() * 1e5) * 3;
      P0.forEach((q, i) => { let down = false; play(c, 0.44, (u) => { const t = Math.min(1, u / 0.82), px = x + (q.x - x) * t, pz = z + (q.z - z) * t, py = y + (q.y - y) * t + 4 * 1.2 * t * (1 - t), cl = i % 2 ? STORM : LEAF; if (t < 1) { c.trail(id + i, px, py, pz, 0.11, cl, 0.2, RB.STREAK, 1); S.emit(P.firefly, px, py, pz, 0, 0, 0, 2.3, LIME, cl, 0, 0.1); } else if (!down) { down = true; S.emit(P.zap, q.x, q.y, q.z, 0, 0, 0, 1.15, LIME, cl); c.puff(P.cold, 4, q.x, q.y, q.z, 3.4, 2.4, 0.1, 1, LIME, cl); } }); });
      c.flash(x, y + 0.7, z, '#b8a8ff', 10, 5, 0.24); break;
    }
  }
}

/** One word each .4 s and three at a time on the whole screen. What the own hand has set off always gets its word. */
let last = -9, until: number[] = [];
/** The name of a reaction over the one it has happened to, in small ink type. `mine`: set off by the own hand. Call it after `react`, and not at all when settings.words is off. Returns whether it was written. */
export function reactWord(c: Core, k: number, x: number, y: number, z: number, mine: boolean): boolean {
  const n = REACTION_NAME[k], now = c.now; if (!n || vfxSettings.damageNumbers === 'off') return false; if (now < last - 1) { last = -9; until = []; } until = until.filter((t) => t > now); if (!mine && (now - last < 0.4 || until.length >= 3)) return false; last = now; until.push(now + 0.6); c.texts.add(n.name[getLang()], x, y + 1.15, z, INK[k], 0.52, 0.6, 1, mine ? 3 : 2); return true;
}
