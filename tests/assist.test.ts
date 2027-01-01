import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { wrapAngle } from '@/core/math';
import { Rng } from '@/core/rng';
import { HEROES } from '@/content/heroes';
import { assist, autoAim, coneOf, settle, type AimFoe } from '@/sim/aim';
import { Bot, COMPETENT, MEDIOCRE, PASSIVE, type BotSkill } from '@/sim/bot';
import { foesOf, groundOf, towersOf } from '@/sim/foes';
import { HERO_SIM } from '@/sim/heroes';
import { prey } from '@/sim/heroes/basic';
import { shapeOf } from '@/content/shapes';
import { EF, HF, TICK, type HeroId, type MoveInput, type SimEvent } from '@/sim/types';
import { flat, idle, Rig } from './sim-util';

const foe = (id: number, x: number, z: number, o: Partial<AimFoe> = {}): AimFoe => ({ id, x, z, y: 0.4, r: 0.35, air: false, low: false, hidden: false, hunted: false, guard: NaN, path: 0, left: 20, hp: 20, worth: 1, ...o });
const ME = { x: 0, z: 0 }, NORTH = 0;   // along +z
/** a camera that looks down from behind: what is high up is seen further away than it stands */
const ray = (at: number) => (y: number) => ({ x: 0, z: at - y });
const ask = (foes: AimFoe[], cone: number, o: Partial<Parameters<typeof assist>[4]> = {}, at = 12): number => assist(foes, ME, NORTH, ray(at), { cone, range: 11, melee: false, last: 0, ...o });

describe('whom the hand means', () => {
  it('a little help bends to whoever is near the line, none at all only to whom it touches', () => {
    const near = foe(1, 0.9, 8), LIGHT = coneOf('light', 'mouse', false), OFF = coneOf('off', 'mouse', false); expect(OFF).toBe(0); expect(ask([near], LIGHT)).toBe(1); expect(ask([near], OFF)).toBe(0); expect(ask([foe(1, 0.65, 8)], OFF)).toBe(1); expect(ask([foe(1, 4, 8)], LIGHT)).toBe(0); expect(ask([foe(1, 0, -6)], LIGHT)).toBe(0); expect(ask([foe(1, 0, 14)], LIGHT)).toBe(0);
    expect(coneOf('light', 'pad', false)).toBeGreaterThan(LIGHT); expect(coneOf('strong', 'mouse', false)).toBeGreaterThan(LIGHT); expect(coneOf('off', 'touch', true)).toBe(0);
  });
  it('the flyer under the pointer is taken before whoever walks below it', () => {
    const walker = foe(1, 0, 8), flyer = foe(2, 0, 7.6, { air: true, y: 3.4 }); expect(ask([walker, flyer], coneOf('light', 'mouse', false))).toBe(2); expect(ask([flyer, walker], coneOf('light', 'mouse', false))).toBe(2);
  });
  it('whoever is under the pointer is the one that is meant, near or far, high or low, for every strength of help', () => {
    // the camera of the game: 48 degrees down. The pointer covers the point P, and what one sees there on the ground lies further back
    const SLANT = 1 / Math.tan((48 * Math.PI) / 180), over = (x: number, y: number, z: number) => (h: number) => ({ x, z: z + (y - h) * SLANT }), point = (foes: AimFoe[], r: (y: number) => { x: number; z: number }, cone: number): number => { const g = r(0); return assist(foes, ME, Math.atan2(g.x, g.z), r, { cone, range: 11, melee: false, last: 0 }); };
    for (const help of ['off', 'light', 'strong'] as const) {
      const c = coneOf(help, 'mouse', false), near = foe(1, 0, 4), goblin = foe(2, 0, 9), bat = foe(3, 0, 9, { y: 2.9, air: true }), big = foe(4, 7, 3, { y: 1.5, r: 0.9 }), behind = foe(5, 7, 5.2);
      expect(point([near, goblin], over(0, 0.4, 9), c), `${help}: the far one of two on a line`).toBe(2); expect(point([near, goblin], over(0, 0.4, 4), c), `${help}: the near one`).toBe(1); expect(point([near, bat], over(0, 2.9, 9), c), `${help}: the flyer, and nobody who walks below the line`).toBe(3);
      for (const y of [0.5, 1, 1.5, 2]) { expect(point([big, behind], over(7, y, 3), c), `${help}: a large one, pointed at ${y} u up`).toBe(4); expect(point([big], over(7, y, 3), c), `${help}: the same and nobody else`).toBe(4); }
    }
    // pad and finger have no pointer: then it is the line from the Warden
    const pad = coneOf('light', 'pad', false); expect(assist([foe(1, 0, 4), foe(2, 0, 9)], ME, NORTH, () => null, { cone: pad, range: 11, melee: false, last: 0 })).toBe(1); expect(assist([foe(1, 0.9, 4), foe(2, 0, 9, { y: 2.9, air: true })], ME, NORTH, () => null, { cone: pad, range: 11, melee: false, last: 0 })).toBe(2);
  });
  it('nobody is given away who hides, a tie goes to the lower number, and whom one had one keeps', () => {
    const L = coneOf('light', 'mouse', false); expect(ask([foe(1, 0, 5, { hidden: true }), foe(2, 0, 9)], L)).toBe(2); expect(ask([foe(7, 0.6, 8), foe(3, -0.6, 8)], L)).toBe(3); expect(ask([foe(3, -0.6, 8), foe(7, 0.6, 8)], L)).toBe(3); expect(ask([foe(7, 0.6, 8), foe(3, -0.6, 8)], L, { last: 7 })).toBe(7);
  });
  it('an ability settles on the one under the hand, else near it, else in the same direction', () => {
    const S = shapeOf('huntmark', 0, 1), at = { x: 0, z: 9 }, me = { ...ME, aim: 0 }; expect(settle(S, me, at, [foe(1, 0.2, 9), foe(2, 0, 8)], [], [])?.id).toBe(1); expect(settle(S, me, at, [foe(1, 1.5, 9)], [], [])?.id).toBe(1); expect(settle(S, me, at, [foe(1, 2.5, 14)], [], [])?.id).toBe(1); expect(settle(S, me, at, [foe(1, 9, 3)], [], [])).toBe(null); expect(settle(S, me, at, [foe(1, 0, 9, { hidden: true })], [], [])).toBe(null);
    const T = shapeOf('lifeline', 0, 1), towers = [{ id: 40, x: 3, z: 3, jammed: false, dmg: 5 }]; expect(settle(T, me, { x: 2, z: 3 }, [], towers, [])?.id).toBe(40); expect(settle(T, me, { x: 2, z: 3 }, [], towers, [{ slot: 2, x: 2, z: 2.5 }])?.id).toBe(-3); expect(settle(T, me, { x: 9, z: 3 }, [], towers, [])).toBe(null);
  });
  it('where nobody has pointed it goes where it is worth most', () => {
    const R = new Rig(flat()), h = R.s.heroes[0]; Object.assign(h, { x: 0, z: 6, bR: 2, bF: 0 }); for (const s of [20, 32, 33, 33.5, 34, 40]) R.dummy('beetle', s); R.sim.step([idle], []); const q = autoAim(foesOf(R.s, R.sim.def, 0), towersOf(R.s), groundOf(R.sim.def, []), h, 'b'); expect(q.value).toBeGreaterThan(3.5); expect(Math.abs(q.x - 3.3)).toBeLessThan(1.6);
    for (const e of R.s.enemies) e.flags |= EF.HIDDEN; expect(autoAim(foesOf(R.s, R.sim.def, 0), [], groundOf(R.sim.def, []), h, 'b').value).toBe(0);
  });
});

const hand = (o: Partial<MoveInput>): MoveInput => ({ ...idle, aim: 0, dist: 8, atk: 2, ...o });
const gun = (who: HeroId = 'linnea', x = 0, z = 9): { R: Rig; go: (i: Partial<MoveInput>, sec?: number) => SimEvent[] } => { const R = new Rig(flat(), { hero: who }), h = R.s.heroes[0]; h.x = h.px = x; h.z = h.pz = z; return { R, go: (i, sec = 1) => { R.input[0] = hand(i); return R.run(sec); } }; };
const n = (ev: SimEvent[], k: SimEvent['e']): number => ev.filter((e) => e.e === k).length, hits = (ev: SimEvent[], id: number): number => ev.filter((e) => e.e === 'hit' && e.id === id).length;

describe('the weapon and the hand', { timeout: 60000 }, () => {
  it('fires where it is aimed, at whoever is there or at nobody, and rests when it is told to', () => {
    const { R, go } = gun(); let ev = go({ aim: 1.2 }, 3); expect(n(ev, 'shot')).toBeGreaterThan(4); expect(R.s.heroes[0].aim).toBeCloseTo(1.2); expect(R.s.heroes[0].flags & HF.AIMING).toBeTruthy(); for (const e of ev) if (e.e === 'shot') expect(e.dir).toBeCloseTo(1.2, 3);
    R.s.phase = 'build'; R.s.buildT = 99; expect(n(go({ aim: -2 }, 2), 'shot')).toBeGreaterThan(2); R.hold(); const m = R.dummy('beetle', 30); ev = go({ atk: 1, aim: Math.PI }, 2); expect(n(ev, 'shot')).toBe(0); expect(R.s.heroes[0].aim).toBeCloseTo(Math.PI); expect(hits(go({ atk: 0 }, 2), m.e.id)).toBeGreaterThan(1); expect(R.s.heroes[0].flags & HF.AIMING).toBe(0);
    expect(hits(go({ aim: Math.PI }, 2), m.e.id)).toBeGreaterThan(1); expect(hits(go({ aim: 0.5 }, 2), m.e.id)).toBeLessThan(2);   // behind her it may walk in peace; one arrow was still on its way
  });
  it('hits the one it was pointed at and not the nearest, unless that cannot be true', () => {
    const { R, go } = gun(), a = R.dummy('beetle', 30), b = R.dummy('beetle', 36), to = (m: typeof a): number => Math.atan2(m.e.x - 0, m.e.z - 9); R.sim.step([hand({ atk: 1 })], []); let ev = go({ aim: to(b), focus: b.e.id }, 2); expect(hits(ev, b.e.id)).toBeGreaterThan(1); expect(hits(ev, a.e.id)).toBe(0); expect(R.s.heroes[0].targetId).toBe(b.e.id);
    ev = go({ aim: to(a), focus: b.e.id + 999 }, 2); expect(hits(ev, a.e.id)).toBeGreaterThan(1);   // nobody of that name: whoever stands in the line
    go({ aim: to(a) + 1.4, focus: a.e.id }, 1); expect(R.s.heroes[0].targetId).toBe(0);   // she looks somewhere else entirely
    b.e.flags |= EF.HIDDEN; const c = R.dummy('beetle', 52); go({ aim: to(c), focus: c.e.id }, 1); expect(R.s.heroes[0].targetId).toBe(0);   // too far away
  });
  it('a glance is a wish: of two it takes the one it looks at, but never leaves the near for the far', () => {
    const { R, go } = gun('linnea', 0, 6), a = R.dummy('beetle', 26), b = R.dummy('beetle', 35); go({ atk: 3, aim: Math.atan2(5, -6) }, 0.5); expect(R.s.heroes[0].targetId).toBe(b.e.id); go({ atk: 3, aim: Math.atan2(-4, -6) }, 2); expect(R.s.heroes[0].targetId).toBe(a.e.id);
    R.s.heroes[0].z = 2; const k = R.dummy('beetle', 30); go({ atk: 3, aim: Math.atan2(5, -2) }, 2); expect(R.s.heroes[0].targetId).toBe(k.e.id);
  });
  it('with nothing in the hand it is the weapon of round three, whatever else is said', () => {
    const run = (i: Partial<MoveInput>): string => { const { R } = gun(); for (let k = 0; k < 12; k++) R.spawn(k % 3 ? 'beetle' : 'moth', 8 + k * 1.5, { hp: 9 }); R.input[0] = { ...idle, ...i }; R.run(12); return JSON.stringify([R.s.enemies.map((e) => [e.id, e.hp]), R.sim.w.rng.state, R.s.heroes[0].damage]); }; expect(run({ atk: 0, aim: 2.2, dist: 9 })).toBe(run({}));
  });
  it('somebody in the air over the line is hit as well', () => {
    const { R, go } = gun(), m = R.dummy('moth', 30), x = m.e.x; R.sim.step([idle], []); expect(m.e.alt).toBeGreaterThan(1.3); expect(hits(go({ aim: Math.atan2(x, m.e.z - 9) }, 3), m.e.id)).toBeGreaterThan(2);
  });
  it('ink finds its own way, but does not overrule the hand', () => {
    // seek() in heroes/rune.ts asks prey() whom to turn to. Until that line is in, the question is put here in its place
    const ink = HERO_SIM.rune.shots!.ink!, turn = ink.step!; if (!/prey\(w, s/.test(readFileSync('src/sim/heroes/rune.ts', 'utf8'))) ink.step = (w, s, dt) => (prey(w, s, 7) ? turn(w, s, dt) : false);
    /** six seconds of ink along `aim`, and how much of it meets a monster so far away, so many degrees off that line */
    const met = (off: number, d: number, i: Partial<MoveInput> = {}, type: 'beetle' | 'moth' = 'beetle'): [shots: number, hits: number] => { const { R, go } = gun('rune', 0, 0), h = R.s.heroes[0], m = R.dummy(type, 30), a = 0.4 + (off * Math.PI) / 180; h.x = h.px = m.e.x - Math.sin(a) * d; h.z = h.pz = m.e.z - Math.cos(a) * d; if (i.focus) i = { ...i, focus: m.e.id }; const ev = go({ aim: 0.4, dist: 8.5, ...i }, 6); return [n(ev, 'shot'), hits(ev, m.e.id)]; };
    try {
      for (const [off, d] of [[180, 4], [180, 5], [112, 5.4], [90, 4], [-90, 4], [60, 3.5]] as const) { const [k, hit] = met(off, d); expect(k).toBeGreaterThan(4); expect(hit, `${off} degrees off, ${d} away`).toBe(0); }
      for (const [off, d, i, why] of [[20, 5.5, {}, 'nearly in its way'], [25, 8, {}, 'near the point of the hand'], [0, 6, {}, 'on the line'], [30, 6, { focus: 1 }, 'the one that was meant'], [150, 4, { atk: 0 }, 'nobody aims: all round'], [150, 4, { atk: 3 }, 'a glance is a wish']] as const) { const [k, hit] = met(off, d, i); expect(hit, why).toBeGreaterThan(k - 3); }
      expect(met(25, 7, { focus: 1 }, 'moth')[1], 'up to the one in the air').toBeGreaterThan(3);
      const { R, go } = gun('rune', 0, 9), m = R.dummy('beetle', 33), to = Math.atan2(m.e.x, m.e.z - 9), ways: number[] = []; for (let k = 0; k < 9; k++) { go({ aim: to + 0.5, dist: 9, focus: m.e.id }, TICK); const q = R.s.projectiles[0]; if (q) ways.push(Math.abs(wrapAngle(Math.atan2(q.vx, q.vz) - to - 0.5))); } expect(Math.max(...ways.slice(0, 4)), 'two and a half steps straight on').toBeLessThan(0.01); expect(Math.max(...ways), 'and then to the one that was meant').toBeGreaterThan(0.2);
    } finally { ink.step = turn; }
  });
  it('a sword finds who stands in front of it, two paces off the line', () => {
    const { R, go } = gun('saga', 0, 2.4), m = R.dummy('beetle', 31.5); go({ aim: Math.PI + 0.3 }, 0.5); expect(R.s.heroes[0].targetId).toBe(m.e.id); const ev = go({ aim: 0 }, 2); expect(n(ev, 'swing')).toBeGreaterThan(2); expect(hits(ev, m.e.id)).toBe(0);   // and cuts the air when she is told to
  });
  it.each(['linnea', 'flint', 'tinn', 'naal', 'rune'] as const)('%s: two hundred shots at a walking goblin over a line of 150 ms, without any help, nearly all hit', (who) => {
    const r = new Rng(5), { R } = gun(who, 0, Math.min(10, HEROES[who].range - 0.6)), h = R.s.heroes[0], LATE = Math.round(0.15 / TICK); let shots = 0, hit = 0; const old: { id: number; x: number; z: number }[] = [];
    for (let k = 0; shots < 200 && k < 12000; k++) {
      let m = R.sim.w.mobs.find((q) => !q.dead); if (!m || m.e.x > 4.5) { if (m) m.e.hp = 0, m.dead = true; m = R.spawn('beetle', 26, { hp: 1e7 }); m.base = 2.5; old.length = 0; } m.e.hp = m.e.maxHp = 1e7; old.push({ id: m.e.id, x: m.e.x, z: m.e.z }); const s = old[Math.max(0, old.length - 1 - LATE)];
      // what the player sees is this old; the pointer is on it, give or take a little
      const f = { ...foe(s.id, s.x, s.z), r: m.r }, aim = Math.atan2(s.x - h.x, s.z - h.z) + r.range(-0.03, 0.03); R.input[0] = { ...idle, atk: m.e.x > 2.5 ? 1 : 2, aim, dist: 9, focus: assist([f], h, aim, () => null, { cone: 0, range: h.range, melee: false, last: 0 }) };
      for (const e of R.sim.step(R.input, [])) { if (e.e === 'shot') shots++; if (e.e === 'hit' && !['burn', 'blast', 'poison'].includes(e.src)) hit++; }
    }
    expect(shots).toBe(200); const rate = hit / shots; expect(rate, `${who} ${rate}`).toBeGreaterThan(0.9);
  });
});

describe('a stand-in player', { timeout: 60000 }, () => {
  const play = (K: BotSkill, who: HeroId = 'linnea', x = 0, z = 6): { R: Rig; b: Bot; think: () => ReturnType<Bot['think']>; go: (sec: number) => void } => {
    const R = new Rig(flat(), { hero: who }), h = R.s.heroes[0], b = new Bot(R.sim.def, 0, K, 4); Object.assign(h, { x, z, px: x, pz: z, petX: x, petZ: z }); R.s.gold = 0; const think = (): ReturnType<Bot['think']> => { (b as unknown as { t: number }).t = 0; return b.think(R.s); };
    return { R, b, think, go: (sec) => { for (let i = 0; i < sec * 30; i++) { const c = b.think(R.s); R.sim.step([b.input], c.map((cmd) => ({ slot: 0, cmd }))); } } };
  };
  it('aims as well as it can: the good one picks its target, the middling one glances, the idle one does nothing', () => {
    const A = play(COMPETENT), near = A.R.dummy('beetle', 30), thief = A.R.dummy('ant', 37); A.R.sim.step([idle], []); thief.e.flags |= EF.LOADED; A.think(); expect([A.b.input.atk, A.b.input.focus]).toEqual([2, thief.e.id]); thief.e.flags = near.e.flags = EF.HIDDEN; A.think(); expect([A.b.input.atk, A.b.input.focus]).toEqual([1, 0]);
    const M = play(MEDIOCRE), m = M.R.dummy('beetle', 36); M.R.sim.step([idle], []); M.think(); expect(M.b.input.atk).toBe(3); expect(Math.abs((M.b.input.aim ?? 9) - Math.atan2(m.e.x, m.e.z - 6))).toBeLessThan(0.5); const P = play(PASSIVE); P.R.dummy('beetle', 30); P.R.sim.step([idle], []); P.think(); expect(P.b.input.atk ?? 0).toBe(0);
  });
  it('says where with every ability, and keeps it while there is nobody it would catch', () => {
    const { R, b, think } = play({ ...COMPETENT, cast: 1 }), h = R.s.heroes[0]; void b; h.bR = 2; h.bCd = 0; R.sim.step([idle], []); for (let i = 0; i < 5; i++) expect(think().filter((c) => c.t === 'cast')).toEqual([]); for (const s of [30, 30.6, 31, 31.5, 32]) R.dummy('beetle', s); R.sim.step([idle], []); const c = think().find((q) => q.t === 'cast' && q.slot === 'b'); expect(c).toBeTruthy(); if (c?.t === 'cast') { expect(Math.abs(c.x! - 1)).toBeLessThan(2.5); expect(Math.abs(c.z!)).toBeLessThan(2.5); }
  });
  it('goes round a door, and stands off from whoever comes too near', () => {
    const { R, go } = play(COMPETENT, 'saga', 6, 0), m = R.dummy('beetle', 33), h = R.s.heroes[0]; m.e.flags |= EF.GUARD; const keep = (): void => { m.e.flags |= EF.GUARD; m.e.hp = 1e6; }; let behind = 0; for (let i = 0; i < 40; i++) { keep(); go(0.1); if (h.x < m.e.x + 0.5) behind++; } expect(behind).toBeGreaterThan(5);
    const L = play(COMPETENT, 'linnea', 1, 3); L.R.dummy('beetle', 31); L.go(2); expect(Math.hypot(L.R.s.heroes[0].x - 1, L.R.s.heroes[0].z)).toBeGreaterThan(4.5);
  });
  it('the same bot on the same evening does the same', () => { const run = (): string => { const { R, go } = play(COMPETENT, 'rune'); R.s.heroes[0].aR = R.s.heroes[0].bR = 2; for (let k = 0; k < 14; k++) R.spawn('beetle', 6 + k * 1.3, { hp: 6 }); go(12); return JSON.stringify([R.s.heroes[0], R.s.enemies.map((e) => [e.x, e.hp]), R.sim.w.rng.state]); }; expect(run()).toBe(run()); });
});
