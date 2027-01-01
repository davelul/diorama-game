/** What can be done to a monster beside hurting it (heroes.md 2.2), and the rules that keep four players from juggling one for ever. */
import { describe, expect, it } from 'vitest';
import { Rng } from '@/core/rng';
import { ENEMIES } from '@/content/enemies';
import { blind, bringDown, brittle, forget, halt, hunt, inAir, isFree, lift, lure, putBack, root, shakeLoose, STATE, taken, turn, weaken } from '@/sim/states';
import { jamTower } from '@/sim/towers/core';
import { EF, type EnemyId } from '@/sim/types';
import type { Mob, TowerX, World } from '@/sim/world';
import { finite, flat, Rig } from './sim-util';

const BOSSES = (Object.keys(ENEMIES) as EnemyId[]).filter((t) => ENEMIES[t].boss), WALKERS: EnemyId[] = ['beetle', 'silverfish', 'pillbug', 'ant', 'larva', 'centipede', 'earwig', 'dustbunny', 'knight', 'sapper'], FLYERS: EnemyId[] = ['moth', 'hornet', 'hawkmoth', 'balloon', 'wyvern'];
const rig = (): Rig => new Rig(flat(), {}).noHero();
const lost = (m: Mob): number => m.e.maxHp - m.e.hp;
/** one that walks, or flies, and cannot die */
const going = (r: Rig, t: EnemyId, s = 12): Mob => { const m = r.spawn(t, s); m.e.hp = m.e.maxHp = 1e6; m.ab = m.ab2 = 1e9; return m; };
/** seconds until this is no longer so */
const until = (r: Rig, so: () => boolean, most = 20): number => { let n = 0; while (so() && n < most * 30) { r.run(1 / 30); n++; } return n / 30; };
/** each blow counts as a cast of its own */
const cast = (w: World, f: () => void): void => w.with({ el: 0, great: { left: 0 }, jump: null }, f);

describe('held, lifted, down, turned, lured', () => {
  it('a held one stands still, and then walks on', () => {
    const r = rig(), m = going(r, 'beetle'); r.run(0.5); const d = root(r.sim.w, m, 1.5); expect(d).toBeCloseTo(1.5, 5); r.run(1 / 30); const s = m.e.s; expect(m.e.held).toBe(1); r.run(1.3); expect(m.e.s).toBeCloseTo(s, 3); r.run(1.5); expect(m.e.s).toBeGreaterThan(s + 1.5); expect(m.e.held).toBe(0);
  });
  it('each new one lasts less, whichever it is, and after six seconds of peace it starts from the top', () => {
    const r = rig(), w = r.sim.w, m = going(r, 'beetle', 2), d = [root(w, m, 2)]; for (let i = 0; i < 3; i++) d.push(root(w, m, 2)); d.forEach((v, i) => expect(v).toBeCloseTo(2 * 0.62 ** i, 5)); for (let i = 0; i < 4; i++) root(w, m, 2); expect(root(w, m, 2), 'too short to bother').toBe(0); r.run(2.1 + STATE.lasts + 0.1); expect(root(w, m, 2)).toBeCloseTo(2, 5);
    const q = rig(), n = going(q, 'beetle', 8), v = q.sim.w; v.stun(n, 1, 'stun'); expect(root(v, n, 2), 'stunned counts').toBeCloseTo(2 * 0.62, 5); lift(v, n, 1, 0, 0); expect(n.liftT - v.time).toBeCloseTo(0.62 ** 2, 5); q.run(0.5); expect(lure(v, n, n.e.x, n.e.z + 3, 2)).toBe(true); expect(n.lureT - v.time).toBeCloseTo(2 * 0.62 ** 3, 5);
  });
  it('four who take turns cannot keep one on the spot', () => {
    for (const t of ['beetle', 'pillbug', 'knight'] as EnemyId[]) { const r = new Rig(flat()).noHero(), m = going(r, t, 1), free = new Rig(flat()).noHero(), n = going(free, t, 1); let k = 0; r.run(20, () => { const w = r.sim.w; if (k++ % 15 === 0) { const i = (k / 15) % 4; cast(w, () => { if (i < 1) root(w, m, 2.2); else if (i < 2) lift(w, m, 1.2, 0, 0); else if (i < 3) turn(w, m, 2); else root(w, m, 2); }); } }); free.run(20); expect(m.e.s, t).toBeGreaterThan(1 + (Math.min(n.e.s, 60) - 1) * 0.3); }
  });
  it('a thrown one goes up in an arc, counts as both, and lands hard on those who stand there', () => {
    const r = rig(), w = r.sim.w, m = r.dummy('beetle', 30), near = r.dummy('beetle', 30.9), far = r.dummy('beetle', 34); expect(lift(w, m, 1, 50, 1.6, { by: -1, src: 'blade' })).toBe(true); let top = 0, both = false, acts = false; const up = until(r, () => m.liftT > w.time, 3);
    expect(up).toBeCloseTo(1, 1); r.run(2 / 30); expect(m.e.alt).toBe(0); expect(lost(m)).toBeGreaterThan(40); expect(lost(near)).toBeGreaterThan(40); expect(lost(far)).toBe(0);
    const q = rig(), n = q.dummy('beetle', 30); lift(q.sim.w, n, 1.2, 0, 0); q.run(1.1, () => { top = Math.max(top, n.e.alt); both ||= n.e.held === 2 && inAir(q.sim.w, n); acts ||= isFree(n); }); expect(top).toBeGreaterThan(2); expect(top).toBeLessThan(2.6); expect(both).toBe(true); expect(acts).toBe(false); expect(inAir(q.sim.w, near)).toBe(false);
  });
  it('thrown once more while it is up there: longer by less each time, and every blow counts when it lands', () => {
    const r = rig(), w = r.sim.w, m = r.dummy('beetle', 30), got: number[] = []; lift(w, m, 1, 10, 0); for (let i = 0; i < 9; i++) { const was = m.liftT; expect(lift(w, m, 1, 10, 0)).toBe(true); got.push(m.liftT - was); } got.slice(0, 4).forEach((v, i) => expect(v).toBeCloseTo(0.62 ** (i + 1), 5)); expect(got[8], 'nothing left to give').toBe(0); expect(until(r, () => m.liftT > w.time, 9)).toBeLessThan(1 / (1 - STATE.falls)); r.run(0.1);
    const q = rig(), n = q.dummy('beetle', 30); lift(q.sim.w, n, 1, 10, 0); q.run(1.2); expect(lost(m), 'ten blows').toBeGreaterThan(lost(n) * 5);
  });
  it('four who throw it again whenever it comes down do not keep it up there', () => {
    for (const t of ['beetle', 'knight', 'moth'] as EnemyId[]) { const run = (on: boolean): { m: Mob; up: number; most: number } => { const r = rig(), m = going(r, t, 2), w = r.sim.w; let up = 0, now = 0, most = 0; r.run(40, () => { if (on && m.liftT < w.time + 0.2) cast(w, () => lift(w, m, 1.7, 0, 0)); if (m.e.held === 2) { up++; most = Math.max(most, ++now); } else now = 0; }); return { m, up: up / 1200, most: most / 30 }; }, a = run(true), b = run(false); expect(a.up, t).toBeLessThan(0.5); expect(a.most, t).toBeLessThan(1.7 / (1 - STATE.falls)); expect(a.m.e.s - 2, t).toBeGreaterThan((Math.min(b.m.e.s, 58) - 2) * 0.3); }
  });
  it('a flyer that is thrown comes down after it, for a moment', () => { const r = rig(), w = r.sim.w, m = going(r, 'moth', 20); lift(w, m, 0.8, 10, 0); r.run(0.9); expect(m.e.held).toBe(3); expect(w.isAir(m)).toBe(false); expect(until(r, () => m.downT > w.time)).toBeCloseTo(STATE.hauled, 0); r.run(1.5); expect(w.isAir(m)).toBe(true); expect(m.e.held).toBe(0); });
  it('one that has been brought down is within reach of a tower that only shoots at the ground', () => {
    const go = (down: boolean): number => { const r = rig(); r.tower(1, 'thimble'); const m = r.dummy('moth', 29), w = r.sim.w; r.run(6, () => { if (down && m.downT < w.time + 0.2) { m.ccN = 0; bringDown(w, m, 2); } }); return lost(m); }; expect(go(false)).toBe(0); expect(go(true)).toBeGreaterThan(20);
    const r = rig(), w = r.sim.w, m = going(r, 'moth', 20), b = going(r, 'hawkmoth', 20); expect(bringDown(w, going(r, 'beetle', 20), 2), 'one on foot').toBe(false); bringDown(w, m, 2); bringDown(w, b, 9); const d0 = Math.hypot(m.e.x - w.lampX, m.e.z - w.lampZ); r.run(1); expect(m.e.alt).toBeLessThan(0.4); const d1 = Math.hypot(m.e.x - w.lampX, m.e.z - w.lampZ); expect(d0 - d1).toBeGreaterThan(0.1); expect(d0 - d1).toBeLessThan(m.base * 0.55); r.run(1.2); expect(b.downT, 'a boss: two seconds at most').toBeLessThan(w.time); expect(bringDown(w, b, 2), 'and then not for a while').toBe(false);
  });
  it('a lured one goes there, and comes back to the very place it left', () => {
    const r = rig(), w = r.sim.w, m = going(r, 'beetle', 20), s = m.e.s, lane = m.e.lane; expect(lure(w, m, m.e.x + 1, m.e.z + 3, 3)).toBe(true); r.run(2.9); expect(m.e.z).toBeGreaterThan(2); expect(m.e.held).toBe(4); until(r, () => m.mode !== 'road'); expect(m.e.s).toBeCloseTo(s, 1); expect(m.e.lane).toBeCloseTo(lane, 2); expect(lure(w, m, 0, 5, 3), 'it does not fall for it twice').toBe(false); r.run(1); expect(m.e.s).toBeGreaterThan(s + 1);
  });
  it('a blinded one can do nothing but walk', () => {
    const heal = (b: boolean): number => { const r = rig(), w = r.sim.w, h = r.spawn('mold', 20, { hp: 100 }), m = r.dummy('beetle', 20.5); m.e.hp = 1e6 - 500; h.ab = 0.2; if (b) blind(w, h, 4); r.run(3); return m.e.hp - (1e6 - 500); }; expect(heal(false)).toBeGreaterThan(0); expect(heal(true)).toBe(0);
    const r = rig(), w = r.sim.w, b = going(r, 'mouse', 10); b.ab = 1; cast(w, () => { blind(w, b, 2); blind(w, b, 2); }); expect(b.ab, 'once for each cast').toBeCloseTo(1 + STATE.bossTricks, 5); expect(b.e.flags & EF.BLINDED).toBe(0);
  });
  it('bosses are slowed and never held, lifted, lured or turned, whatever is thrown at them', () => {
    for (const t of BOSSES) {
      const a = rig(), m = going(a, t, 2), b = rig(), n = going(b, t, 2), w = a.sim.w; let k = 0, bad = ''; a.run(8, () => { if (k++ % 20 === 0) { root(w, m, 2); lift(w, m, 1, 0, 0); lure(w, m, m.e.x, 8, 2); turn(w, m, 2); } if (m.e.held === 1 || m.e.held === 2 || m.e.held === 4) bad = `held ${m.e.held}`; if (m.confT > w.time) bad = 'turned'; }); b.run(8);
      expect(bad, t).toBe(''); expect(m.e.s - 2, t).toBeGreaterThan((n.e.s - 2) * 0.25); expect(m.e.s, t).toBeLessThan(n.e.s);
    }
    const r = rig(), m = going(r, 'mouse', 10); lift(r.sim.w, m, 1, 100, 0); expect(lost(m), 'half as much again instead').toBeGreaterThan(100 * STATE.bossBlow * 0.6);
  });
});

describe('put back', () => {
  const far = (t: EnemyId, dist: number, n = 1): number[] => { const r = rig(), w = r.sim.w, m = r.dummy(t, 30), out: number[] = []; for (let i = 0; i < n; i++) { const s = m.e.s; cast(w, () => putBack(w, m, dist)); r.run(1.5); out.push(s - m.e.s); } return out; };
  it('goes as far as it says, a boss a quarter of it, and never behind the gate', () => { expect(far('beetle', 3)[0]).toBeCloseTo(3, 1); expect(far('mouse', 4)[0]).toBeCloseTo(1, 1); const r = rig(), w = r.sim.w, m = r.dummy('beetle', 4), d = putBack(w, m, 50); r.run(3); expect(m.e.s).toBeGreaterThanOrEqual(m.path.gate); expect(d).toBeLessThan(5); expect(m.e.s).toBeCloseTo(4 - d, 1); expect(w.safe(m)).toBe(false); });
  it('whoever has gone more than four steps by one cast goes only a third of the way for six seconds', () => { const d = far('beetle', 5, 3); expect(d[0]).toBeCloseTo(5, 1); expect(d[1]).toBeCloseTo(5 * STATE.share, 1); expect(d[2]).toBeCloseTo(5 * STATE.share, 1); const e = far('beetle', 3, 3); e.forEach((v) => expect(v).toBeCloseTo(3, 1)); });
  /** a hornet on its way to a tower beside the road, or sitting on it */
  const raid = (sits: boolean): { r: Rig; w: World; t: TowerX; m: Mob } => { const r = rig(), t = r.tower(1, 'watch'), w = r.sim.w, m = going(r, 'hornet', 24); until(r, () => (sits ? m.e.act !== 'jam' : m.mode !== 'raid')); r.run(0.3); return { r, w, t, m }; };
  it('one that is off its road goes straight to where it was, and not a step past it', () => {
    for (const k of [1, 0.5]) { const { r, w, m } = raid(false), was = { x: m.e.x, z: m.e.z, s: m.e.s }; r.run(0.5); const d = Math.hypot(m.e.x - was.x, m.e.z - was.z), x = m.e.x + (was.x - m.e.x) * k, z = m.e.z + (was.z - m.e.z) * k; let best = 9; expect(d).toBeGreaterThan(1); expect(putBack(w, m, k < 1 ? d * k : 40, undefined, was)).toBeCloseTo(d * k, 5); r.run(0.5, () => { best = Math.min(best, Math.hypot(m.e.x - x, m.e.z - z)); }); expect(best).toBeLessThan(0.05); expect(m.mode, 'and goes on with what it had in mind').toBe('raid'); }
  });
  it('a tower works again when whoever sat on it is put away from it, and is stuck again when it is back', () => { const { r, w, t, m } = raid(true); expect(t.t.disabledT).toBeGreaterThan(0); putBack(w, m, 3, undefined, { x: m.e.x - 3, z: m.e.z - 2, s: m.e.s }); r.run(0.2); expect([t.t.jam, t.t.disabledT]).toEqual(['', 0]); r.run(2); expect(t.t.jam).toBe('sting'); });
  it("'road': whatever it was at, it is on its road again so much further out, or at the mouth of its gate", () => {
    for (const [d, sits] of [[6, false], [6, true], [99, true]] as const) { const { r, w, t, m } = raid(sits), s = m.e.s; putBack(w, m, d, undefined, 'road'); let away = 0; until(r, () => m.mode !== 'road', 3); away = m.e.s; expect(away).toBeCloseTo(Math.max(m.path.gate + m.r + 0.05, s - d), 0); expect(Math.abs(m.e.z), 'on the road itself').toBeLessThan(1); expect(t.t.jam).toBe(''); }
  });
  it('nobody is pushed off the island, however far it is, when nobody says where to', () => {
    for (const t of ['hornet', 'moth'] as EnemyId[]) { const r = rig(), w = r.sim.w; r.tower(1, 'watch'); const m = going(r, t, 30); if (t === 'moth') { bringDown(w, m, 2); m.e.x = 10; m.e.z = 18; } else until(r, () => m.mode !== 'raid'); let out = 0, far = 0; putBack(w, m, 60); const x = m.e.x, z = m.e.z; r.run(2, () => { out = Math.max(out, Math.abs(m.e.z) - 26, Math.abs(m.e.x) - 30); far = Math.max(far, Math.hypot(m.e.x - x, m.e.z - z)); }); expect(far, t).toBeGreaterThan(5); expect(out, t).toBeLessThan(1); }
  });
  it('whoever runs home with the loot is not helped along', () => { const r = rig(), w = r.sim.w, m = going(r, 'earwig', 30); m.mode = 'flee'; expect(putBack(w, m, 5)).toBe(0); });
});

describe('nobody comes nearer the Hearth by it', () => {
  it('two hundred times at random, against one that is left alone', { timeout: 60000 }, () => {
    for (let seed = 0; seed < 200; seed++) {
      const g = new Rng(seed + 1), t = g.pick([...WALKERS, ...FLYERS, ...BOSSES]), s0 = 6 + g.next() * 20, a = rig(), b = rig(), m = going(a, t, s0), n = going(b, t, s0), w = a.sim.w, home = (q: Mob): number => (q.mode === 'flee' ? 99 : Math.hypot(q.e.x - w.lampX, q.e.z - w.lampZ)), what: string[] = []; let over = 0, near = 0;
      for (let i = 0; i < 6; i++) {
        const d = 0.5 + g.next() * 2, x = m.e.x + g.range(-5, 5), z = m.e.z + g.range(-5, 5), k = g.int(0, 5); cast(w, () => { if (k === 0) root(w, m, d); else if (k === 1) lift(w, m, d, 5, 1); else if (k === 2) bringDown(w, m, d); else if (k === 3) lure(w, m, x, z, d); else if (k === 4) turn(w, m, d); else putBack(w, m, d * 3); }); what.push('root lift down lure turn back'.split(' ')[k]);
        for (let j = 0; j < 20; j++) { a.run(1 / 30); b.run(1 / 30); if (m.mode === 'road') over = Math.max(over, m.e.s - n.e.s); if (m.air && m.lureT <= w.time && m.mode !== 'return') near = Math.max(near, home(n) - home(m)); }
      }
      finite(m.e); expect(over, `${t} ${seed} ${what.join(' ')}`).toBeLessThan(0.6); expect(near, `${t} ${seed} ${what.join(' ')}`).toBeLessThan(1.6);
    }
  });
});

describe('a tower somebody sits on', () => {
  const sat = (): { r: Rig; w: World; t: TowerX; m: Mob } => { const r = rig(), t = r.tower(1, 'watch'), w = r.sim.w, m = going(r, 'hornet', 24); until(r, () => t.t.jam !== 'sting'); r.run(1.5); return { r, w, t, m }; };
  const stuck = (r: Rig, t: TowerX, sec: number): number => { let n = 0; r.run(sec, () => { if (t.t.disabledT > 0) n++; }); return n / 30; };
  it('is free when it has been shaken loose, and stays so for a while', () => { const a = sat(); expect(a.t.t.jam).toBe('sting'); expect(stuck(a.r, a.t, 4), 'left alone').toBeCloseTo(4, 1); const b = sat(); shakeLoose(b.w, b.t); expect([b.t.t.jam, b.t.t.disabledT, b.m.seat]).toEqual(['', 0, null]); expect(stuck(b.r, b.t, 4)).toBe(0); });
  it('cannot be held by anybody while it is protected, whoever was there first', () => { for (const how of ['free', 'line'] as const) { const { r, w, t, m } = sat(); if (how === 'free') t.free = w.time + 12; else t.line = { t: w.time + 12, far: 0 }; expect(stuck(r, t, 11.5), how).toBe(0); expect(m.dead).toBe(false); } });
  it('whatever else holds it goes as well', () => { const { r, w, t } = sat(); jamTower(w, t, 30, 'web'); shakeLoose(w, t); expect(t.t.disabledT).toBe(0); expect(stuck(r, t, 2)).toBe(0); });
});

describe('takes more from everybody', () => {
  it('the largest counts in full, the others half, and there is a roof', () => {
    const r = rig(), w = r.sim.w, m = r.dummy('beetle', 30), b = r.dummy('mouse', 20); expect(taken(w, m)).toBe(1); for (const q of [m, b]) { hunt(w, q, 0, 0.3, 5); expect(taken(w, q)).toBeCloseTo(1.3); } weaken(w, m, 'air', 0.2, 5); expect(taken(w, m)).toBeCloseTo(1.4); weaken(w, b, 'air', 0.2, 5); expect(taken(w, b)).toBeCloseTo(1.4);
    for (const q of [m, b]) { brittle(w, q, 0.6, 5); for (const k of ['thread', 'dark', 'backs', 'chain', 'curse', 'react']) weaken(w, q, k, 0.3, 5); } expect(taken(w, m)).toBeCloseTo(1.8); expect(taken(w, b)).toBeCloseTo(1.5); r.run(5.1); expect(taken(w, m)).toBe(1); expect(taken(w, b)).toBe(1);
  });
  it('one of each name, and it is what the damage is made of', () => {
    const r = rig(), w = r.sim.w, m = r.dummy('beetle', 30), blow = (): number => { const v = lost(m); w.damage(m, 100, 'bolt', -1, 99); return lost(m) - v; }, plain = blow(); weaken(w, m, 'thread', 0.4, 5); weaken(w, m, 'thread', 0.2, 9); expect(taken(w, m)).toBeCloseTo(1.4); expect(blow() / plain).toBeCloseTo(1.4, 2);
  });
  it('of two hunters the stronger counts, and the one who lets go leaves nothing behind', () => { const r = rig(), w = r.sim.w, m = r.dummy('beetle', 30); hunt(w, m, 1, 0.3, 5); hunt(w, m, 2, 0.2, 9); expect([m.huntBy, m.huntK]).toEqual([1, 0.3]); forget(w, m, 2); expect(taken(w, m)).toBeCloseTo(1.3); forget(w, m, 1); expect(taken(w, m)).toBe(1); });
});

describe('a line on the ground', () => { it('holds as long as somebody says so in every step, and not a moment longer', () => { const r = rig(), m = going(r, 'beetle', 10); r.run(0.2); const s = m.e.s; r.run(1, () => halt(m, 0)); expect(m.e.s - s).toBeLessThan(0.15); r.run(1); expect(m.e.s - s).toBeGreaterThan(1.5); }); });
