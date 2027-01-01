/**
 * The Star Mortar (towers.md 6.24): a rocket that bursts at the height of those who fly; those below it get the sparks. Where there is most to hit, wings count for three. With one branch stars fall out of it and land, with the other it is so bright that they come down. Awake, New Year's Eve.
 */
import { TOWERS, wakeOf } from '@/content/towers';
import { lerpAngle, wrapAngle } from '@/core/math';
import { memory } from '../memory';
import { bringDown } from '../states';
import { elCode } from '../types';
import { Q, type Mob, type TowerX, type World } from '../world';
import type { Bench } from './core';
import type { ActSim, TowerSim } from './index';

const way = (i: 0 | 1): Readonly<Record<string, number>> => TOWERS.mortar.ways[i].v;
/** What counts when it looks for a place; how long a rocket flies, and how much longer for each unit; how high it bursts when nobody flies, and with Low Burst. */
const AIM = { wing: 3, foot: 1, centre: 4 }, FLY = { t: 0.5, more: 0.03 }, OVER = { high: 2.6, low: 1.5 };
/** The stars: how far out they fall, how long that takes, how wide, for what share, and the armour they go through. */
const STAR = { ring: 2.6, t: 0.45, r: 1.6, mul: 0.25, ap: 3 };
/** Blinding Light: how long wings forget, and for how long those on the ground see nothing, if it was for them alone. */
const BLIND = { down: 2, foot: 0.6 };
/** The colours of the last rockets, if it has the signature. */
const LAST = [elCode('frost'), elCode('storm'), elCode('wild'), elCode('frost')];
const mem = memory(() => ({ show: null as { colours: boolean } | null }));

/** The best place: whoever has most round them. wings: only those who fly count. */
function crowd(w: World, list: readonly Mob[], r: number, wings = false): Mob | null {
  let m: Mob | null = null, bs = 0; const lim = Math.min(list.length, 40);
  for (let i = 0; i < lim; i++) { const a = list[i], air = w.isAir(a); if (wings && !air) continue; let v = (air ? AIM.centre : 0) + a.e.s / a.path.length; for (let j = 0; j < lim; j++) { const o = list[j]; if ((o.e.x - a.e.x) ** 2 + (o.e.z - a.e.z) ** 2 < r * r) v += w.isAir(o) ? AIM.wing : wings ? 0 : AIM.foot; } if (v > bs) { bs = v; m = a; } } return m;
}
interface Burst { dmg: number; /** share for those below */ ground: number; /** how wide, up there and down here */ up: number; r: number; ap: number; blind: number; stars: number; /** each star, and the armour it goes through */ star: number; through: number }
/** One rocket, to where this one will be. */
function rocket(w: World, x: TowerX, b: Bench, m: Mob, B: Burst, quiet: boolean): void {
  const t = x.t, tt = FLY.t + Math.hypot(m.e.x - t.x, m.e.z - t.z) * FLY.more, p = w.predict(m, tt), low = (b.way & 1) > 0 ? OVER.low : OVER.high, ty = w.ground(p.x, p.z) + (w.isAir(m) ? m.e.alt + m.h * 0.5 : low);
  w.lob('rocket', b.by, t.x + Math.sin(t.aim) * b.out, b.y, t.z + Math.cos(t.aim) * b.out, p.x, p.z, tt, 0, B.up, 'blast', { ty, quiet, tower: x, onLand: (s) => w.mute(() => burst(w, b, s.tx, s.ty, s.tz, B)) });
}
function burst(w: World, b: Bench, x: number, y: number, z: number, B: Burst): void {
  const all = [...w.query(x, z, Math.max(B.up, B.r), Q.yours)], near = (m: Mob, r: number): boolean => w.dist2(m, x, z) <= (r + m.r) ** 2, wings = all.filter((m) => w.isAir(m) && near(m, B.up)), alone = !wings.length;
  for (const m of wings) { if (B.blind) { w.stun(m, B.blind, 'stun'); w.after(B.blind, () => { if (!m.dead) bringDown(w, m, BLIND.down); }); } w.damage(m, B.dmg, 'blast', b.by, B.ap); }
  for (const m of all) { if (w.isAir(m) || !near(m, B.r) || wings.includes(m)) continue; if (B.blind && alone) w.stun(m, BLIND.foot, 'stun'); w.damage(m, B.dmg * B.ground, 'blast', b.by, B.ap); }
  for (let i = 0; i < B.stars; i++) { const a = (i / B.stars) * 6.283 + 0.4, sx = x + Math.sin(a) * STAR.ring, sz = z + Math.cos(a) * STAR.ring; w.lob('star', b.by, x, y, z, sx, sz, STAR.t, 0, STAR.r, 'fire', { quiet: true, onLand: () => w.mute(() => w.blast(sx, sz, STAR.r, B.star, 'fire', b.by, { ap: B.through, ground: true, flat: true })) }); }
}

const act: ActSim = {
  warn: 0.3,
  ready: (w, x, b) => { const t = x.t, r = b.range * wakeOf('mortar', t.branch).v.far; return w.spot(t.x, t.z, r, Q.towers).length ? { x: t.x, z: t.z, x2: t.x, z2: t.z, r } : null; },
  go: (w, x, b, g) => {
    const t = x.t, V = wakeOf('mortar', t.branch).v, show = { colours: false }, B: Burst = { dmg: V.dmg * b.D, ground: V.ground, up: V.r, r: V.r, ap: V.through, blind: 0, stars: 0, star: 0, through: 0 }; mem(x).show = show;
    for (let i = 0; i < V.n; i++) w.after((i * V.over) / V.n, () => {
      const l = w.spot(t.x, t.z, g.r, Q.yours), m = crowd(w, l, V.r, true) ?? crowd(w, l, V.r); if (!m) return; t.shotT = w.time; t.aim = Math.atan2(m.e.x - t.x, m.e.z - t.z); const j = i - (V.n - V.last), el = show.colours && j >= 0 ? LAST[j % LAST.length] : -1; w.with({ el }, () => rocket(w, x, b, m, B, false));
    });
  },
  // the last of them have other colours, and they mean it
  sig: (_w, x) => { const S = mem(x).show; if (S) S.colours = true; },
};

export const sim: TowerSim = {
  step: (w, x, b) => {
    if (x.cd > 0.2 && x.tick % 4) return; const t = x.t, st = x.st, m = crowd(w, b.list(), st.radius); t.targetId = m ? m.e.id : 0; if (!m) return;
    t.aim = wrapAngle(lerpAngle(t.aim, Math.atan2(m.e.x - t.x, m.e.z - t.z), 0.3)); t.pitch += (1 - t.pitch) * 0.2; if (x.cd > 0) return; x.cd = st.period; t.shotT = w.time;
    const thin = b.way === 1 ? TOWERS.mortar.ways[0].less?.air ?? 1 : 1, up = st.radius + (b.way & 2 ? way(1).wide : 0);
    w.blow(x, (k) => { const dmg = st.dmg * b.D * k; rocket(w, x, b, m, { dmg: dmg * thin, ground: st.bonus / thin, up, r: st.radius, ap: b.ap, blind: t.branch === 'b' ? st.stun : 0, stars: t.branch === 'a' ? st.count : 0, star: dmg * STAR.mul, through: b.ap > st.ap ? b.ap : STAR.ap }, false); });
  },
  fresh: (_w, x) => { mem(x).show = null; },
  act,
};
