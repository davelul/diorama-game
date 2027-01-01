/** What burns: the handful of embers, the lantern, the burning glass. */
import type { Area } from '../../types';
import type { Arm, AreaSpec, HeroX, SwarmWorld } from '../api';
import { TAU, aura, blast, blow, fire, makeRoom, memory, pose, ready, solo, spotOf, standing, thick, toward, used, type Spot } from './common';

// ---------- embers: the ground burns ----------
const hearth = memory(() => ({ lit: [] as Area[] })); const under: Spot[] = [{ x: 0, z: 0, n: 0 }];
export const matches: Arm = {
  tick(w, me, o, s, dt) {
    if (!ready(o, dt)) return; const h = me.h, hand = spotOf(me, o, 0.5, s.v.reach); let l: readonly Spot[]; if (hand) { under[0].x = hand.x; under[0].z = hand.z; l = under; } else l = thick(w, h.x, h.z, s.v.reach, s.area, s.amount); if (!l.length) return; used(o, s.cd); const first = toward(h.x, h.z, l[0].x, l[0].z); pose(w, me, o, first, s.cd); fire(w, me, o, first);
    // a few large fires rather than a sea of them: more, longer and faster make them hotter
    const lit = hearth(o).lit, most = s.v.pull > 0 ? solo(w, 5, 3) : solo(w, 6, 4), R = Math.min(3.4, s.area), hot = s.dmg * Math.max(1, s.amount * s.dur / s.cd / most) * (s.area / R);
    for (let i = 0; i < s.amount; i++) {
      const p = l[i % l.length], a = i * 2.4, off = i < l.length ? 0 : s.area * 1.5, x = p.x + Math.sin(a) * off, z = p.z + Math.cos(a) * off, d = Math.hypot(x - h.x, z - h.z), life = 0.5 + d * 0.02;
      w.shoot({ kind: 'matches', owner: me.slot, src: 'matches', x: h.x, z: h.z, h: 1, dir: toward(h.x, h.z, x, z), speed: d / life, r: 0.35, life, dmg: 0, lob: true, evolved: o.evolved, onEnd: (X, Z) => {
        if (s.v.blast > 0) blast(w, X, Z, R, s.dmg * s.v.blast, blow(me, 'matches', { crit: s.crit, critMul: s.critMul, knock: 0.6 }), o.evolved);
        const pull = s.v.pull, spec: AreaSpec = { kind: 'fire', owner: me.slot, src: 'matches', x: X, z: Z, r: R, dur: s.dur, dmg: hot, beat: 0.4, evolved: o.evolved };
        if (s.v.burn > 0) spec.onBeat = (m): void => w.ail(m, 'burn', s.v.burn, s.dmg * 1.5, me.slot);
        if (pull > 0) { let k = 0; spec.step = (A): void => { if (++k % 3) return; for (const m of w.query(A.x, A.z, A.r * 1.5)) { const dx = A.x - m.f.x, dz = A.z - m.f.z, q = Math.hypot(dx, dz); if (q > A.r * 0.35) w.push(m, dx / q * pull * 0.1 * (m.mass > 8 ? 1 : m.mass), dz / q * pull * 0.1 * (m.mass > 8 ? 1 : m.mass)); } }; }
        makeRoom(w, lit, most); lit.push(w.area(spec));
      } });
    }
  },
};

// ---------- lantern: close by ----------
const lamp = memory(() => ({ a: null as Area | null, spec: null as AreaSpec | null, moons: [] as { a: Area; spec: AreaSpec }[], beam: null as Area | null, bspec: null as AreaSpec | null }));
export const lantern: Arm = {
  tick(w, me, o, s) {
    const m = lamp(o), h = me.h, burn = (q: Parameters<NonNullable<AreaSpec['onBeat']>>[0]): void => { if (s.v.burn > 0) w.ail(q, 'burn', s.v.burn, s.dmg * 1.2, me.slot); }; o.cd = 0; o.cdMax = 1;
    m.a = aura(w, m.a, () => (m.spec = { kind: 'lantern', owner: me.slot, src: 'lantern', x: h.x, z: h.z, to: me.slot, r: s.area, dur: 1e9, evolved: o.evolved, onBeat: burn }));
    const p = m.spec!; m.a.r = s.area; m.a.evolved = o.evolved; p.dmg = s.dmg; p.beat = s.cd; p.crit = s.crit; p.critMul = s.critMul;
    // one more lantern = a small one that keeps you company
    const n = Math.min(4, s.amount - 1); while (m.moons.length > n) m.moons.pop()!.a.dur = 0;
    for (let i = 0; i < n; i++) { let q = m.moons[i]; if (!q || q.a.dur <= 0) { const spec: AreaSpec = { kind: 'lantern', owner: me.slot, src: 'lantern', x: h.x, z: h.z, r: 1, dur: 1e9, onBeat: burn, step: (A) => { if (!standing(me)) { A.dur = 0; return; } const a = w.state.time * 0.8 + A.v * TAU, R = m.a!.r * 1.3; A.x = h.x + Math.sin(a) * R; A.z = h.z + Math.cos(a) * R; } }; q = m.moons[i] = { spec, a: w.area(spec) }; } q.a.v = i / n; q.a.r = s.area * 0.55; q.spec.dmg = s.dmg; q.spec.beat = s.cd; q.spec.crit = s.crit; q.spec.critMul = s.critMul; }
    if (s.v.beam > 0) { m.beam = aura(w, m.beam, () => (m.bspec = { kind: 'lighthouse', owner: me.slot, src: 'lantern', x: h.x, z: h.z, to: me.slot, r: 1, len: s.v.beam, dir: h.dir, dur: 1e9, evolved: true, onBeat: burn, step: (A, dt) => { A.dir += 1.5 * dt; } })); m.beam.r = 0.32 * s.area; m.beam.len = s.v.beam; const b = m.bspec!; b.dmg = s.dmg * 1.6; b.beat = 0.2; b.crit = s.crit; b.critMul = s.critMul; }
  },
  deal(_w, me, _o, s, m, dmg, h) { return h.src === 'lantern' && s.v.core > 0 && (m.f.x - me.h.x) ** 2 + (m.f.z - me.h.z) ** 2 < (s.area * 0.5 + m.r) ** 2 ? dmg * (1 + s.v.core) : dmg; },
  drop(_w, _me, o) { const m = lamp(o); if (m.a) m.a.dur = 0; if (m.beam) m.beam.dur = 0; for (const q of m.moons) q.a.dur = 0; },
};

// ---------- burning glass: into the thick of them ----------
interface Beam { a: Area; spec: AreaSpec }
const glass = memory(() => ({ beams: [] as Beam[], lit: 0, t: 0, look: 0, want: 0, dir: 0, now: 0, burn: 0 }));
type Glass = ReturnType<typeof glass>;
function shine(w: SwarmWorld, me: HeroX, m: Glass, across: boolean): Beam {
  const spec: AreaSpec = { kind: across ? 'sunmirror' : 'lens', owner: me.slot, src: 'lens', x: me.h.x, z: me.h.z, to: me.slot, r: 0.5, len: 9, dir: m.now, dur: 1e9, beat: 0.2, evolved: across, step: (A) => { A.dir = m.now + A.v; }, onBeat: (q) => { if (m.burn > 0) w.ail(q, 'burn', m.burn, spec.dmg! * 2, me.slot); } }; return { spec, a: w.area(spec) };
}
export const lens: Arm = {
  tick(w, me, o, s, dt) {
    const m = glass(o), h = me.h, across = s.v.across > 0; m.burn = s.v.burn;
    if (across) m.lit = 1; else if (m.lit > 0) { m.lit -= dt; o.cd = o.cdMax = s.cd - s.dur > 0.4 ? s.cd - s.dur : 0.4; } else if (ready(o, dt) && w.nearest(h.x, h.z, s.v.len)) { m.lit = s.dur; m.t = 0; m.look = 0; const p = thick(w, h.x, h.z, s.v.len, 2.2, 1)[0]; m.want = m.dir = p ? toward(h.x, h.z, p.x, p.z) : h.dir; fire(w, me, o, m.dir); }
    const n = m.lit > 0 ? s.amount : 0; while (m.beams.length > n) m.beams.pop()!.a.dur = 0; if (!n) return; m.t += dt;
    // points into the thick of them, turns after them slowly, and wavers; the mirror turns all the way round
    if (across) m.now += 0.42 * s.speed * dt; else { if ((m.look += dt) > 0.6) { m.look = 0; const p = thick(w, h.x, h.z, s.v.len, 2.2, 1)[0]; if (p) m.want = toward(h.x, h.z, p.x, p.z); } const d = Math.atan2(Math.sin(m.want - m.dir), Math.cos(m.want - m.dir)), k = 0.9 * dt; m.dir += d > k ? k : d < -k ? -k : d; m.now = m.dir + Math.sin(m.t * s.speed * 1.4) * 0.4; }
    const heat = (1 + s.v.heat * Math.min(2, across ? 2 : m.t)) * (across ? h.stats.haste : 1);
    for (let i = 0; i < n; i++) { let b = m.beams[i]; if (!b || b.a.dur <= 0 || b.a.evolved !== across) { if (b) b.a.dur = 0; b = m.beams[i] = shine(w, me, m, across); } b.a.v = i / n * TAU; b.a.len = s.v.len; b.a.r = s.area; b.spec.dmg = s.dmg * heat; b.spec.crit = s.crit; b.spec.critMul = s.critMul; }
  },
  drop(_w, _me, o) { for (const b of glass(o).beams) b.a.dur = 0; glass(o).beams.length = 0; },
};
