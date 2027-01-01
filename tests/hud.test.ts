/** What the row, the ring and the tiles decide before anything is drawn (docs/round4/controls.md 10 and 15, growth.md 2.4 and 2.8, towers.md 2). */
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { InputManager, type Action } from '@/core/input';
import { HEROES, TOWERS, priceOf } from '@/content';
import { bitsOf } from '@/content/hand';
import { suggest } from '@/content/growth';
import { abilityOf } from '@/content/heroes';
import { blankHero } from '@/sim/setup';
import { ELEMENTS, HERO_IDS, SLOTS, TOWER_IDS, type AbilitySlot, type Command, type Hero, type TowerId } from '@/sim/types';
import { t } from '@/ui/dom';
import { ASK, FORMS, Raise, dashPart, dealt, grown, needs, slotPart, type Moment } from '@/ui/hud/cluster';
import { hearthPoints, hearthTint, shines } from '@/ui/hud/lamp';
import { free } from '@/ui/hud/plate';
import { fits, inHand, modesOf, nextMode, plateRows, ringItems } from '@/ui/hud/radial';
import { AWAY, HOME, Pull, THUMB } from '@/ui/hud/touch';
import { MODE_PIC, art, elementPic, formPic, slotPic } from '@/ui/icons/abilities';
import { icon } from '@/ui/icons';
import { S } from '@/ui/strings';
import { Rig } from './sim-util';

vi.stubGlobal('window', new EventTarget()); vi.stubGlobal('document', Object.assign(new EventTarget(), { hidden: false })); vi.stubGlobal('navigator', { language: 'en', getGamepads: () => [] }); vi.stubGlobal('innerWidth', 1280);
const keys = (): InputManager => new InputManager(Object.assign(new EventTarget(), { style: {} }) as unknown as HTMLElement);

type Rank = Extract<Command, { t: 'rank' }>;
const warden = (o: Partial<Hero> = {}): Hero => blankHero({ hero: 'linnea', hand: 0xffffff, ...o });
const moment = (h: Hero, o: Partial<Moment> = {}): Moment => ({ h, level: 6, calm: true, first: false, wave: 5, dealt: true, ring: false, ...o });
/** the row, and a host that says yes at once if it `hears` */
const desk = (h: Hero, hears = true): { r: Raise; sent: Rank[]; said: [AbilitySlot | '', string, number?][]; won: [AbilitySlot, number][] } => {
  const sent: Rank[] = [], said: [AbilitySlot | '', string, number?][] = [], won: [AbilitySlot, number][] = [];
  const r = new Raise((c) => { sent.push(c); if (hears) { h[`${c.slot}R`]++; if (c.form) h[`${c.slot}F`] = c.form; h.points--; } }); r.onSay = (k, x, n) => { said.push([k, t(x, { n: n ?? 0 }), n]); }; r.onRaise = (k, f) => { won.push([k, f]); }; return { r, sent, said, won };
};

describe('a point', () => {
  it('has a plate over every ability that may have it, and over no other', () => {
    const h = warden({ aR: 1, points: 1 }), { r } = desk(h);
    expect(r.plates(moment(h, { level: 2 }))).toEqual(['a', 'b', 'c']); expect(r.plates(moment(h, { level: 3 })), 'the great one from level 3').toEqual(['a', 'b', 'c', 'r']); h.points = 0; expect(r.plates(moment(h))).toEqual([]);
    Object.assign(h, { points: 1, aR: 2 }); expect(r.plates(moment(h, { level: 4 })), 'no form before level 5').not.toContain('a'); expect(r.plates(moment(h, { level: 5 }))).toContain('a'); expect(r.twofold(h, 'a')).toBe(true); expect(r.twofold(h, 'b')).toBe(false); expect(needs(h, 'a')).toBe(5);
  });
  it('B and then the ability gives it a rank, and nothing is cast', () => {
    const h = warden({ aR: 1, points: 2 }), { r, sent } = desk(h), m = moment(h, { level: 3 }); expect(r.slot(m, 'b', false), 'without B the key belongs to the aimer').toBe(false);
    expect(r.rank(m, false)).toBe(true); expect(r.asking).toBe(ASK); expect(r.slot(m, 'b', false)).toBe(true); expect(sent).toEqual([{ t: 'rank', slot: 'b' }]); expect(r.asking).toBe(0); expect(h.bR).toBe(1);
    r.rank(m, false); r.rank(m, false); expect(r.asking, 'B once more puts it away').toBe(0); r.rank(m, false); expect(r.close(), 'and so does Esc').toBe(true); expect(r.close()).toBe(false);
    r.rank(m, false); r.update(m, ASK + 0.1, false); expect(r.asking, 'and so does time').toBe(0);
  });
  it('B raises at once when there is only one it can go to, and does nothing without a point', () => {
    const h = warden({ aR: 2, bR: 2, cR: 2, rR: 0, points: 1 }), { r, sent } = desk(h), m = moment(h, { level: 4 }); expect(r.plates(m)).toEqual(['r']); r.rank(m, false); expect(sent).toEqual([{ t: 'rank', slot: 'r' }]); expect(r.rank(m, false)).toBe(false);
  });
  it('an ability that may not have it says from which level', () => {
    const h = warden({ aR: 2, points: 1 }), { r, sent, said } = desk(h), m = moment(h, { level: 4 }); r.rank(m, false); expect(r.slot(m, 'a', false)).toBe(true); expect(sent).toEqual([]); expect(said[0][0]).toBe('a'); expect(said[0][2]).toBe(5); expect(r.asking, 'and the question stands').toBeGreaterThan(0);
  });
  it('is shown as given before the host has answered, and comes back if it says no', () => {
    const h = warden({ points: 1 }), { r } = desk(h, false), m = moment(h, { level: 2 }); r.raise(m, 'a'); expect(r.me(h).aR).toBe(1); expect(r.me(h).points).toBe(0); expect(r.plates(m)).toEqual([]); expect(h.aR).toBe(0); r.update(m, 1.1, false); expect(r.me(h).aR).toBe(0); expect(r.plates(m)).toContain('a');
    r.raise(m, 'a'); expect(r.known('a', 1)).toBe(true); h.aR = 1; h.points = 0; r.update(m, 0.01, false); expect(r.known('a', 1)).toBe(false); expect(r.me(h)).toBe(h);
  });
});
describe('the third rank', () => {
  it('opens two forms and costs nothing until one is taken', () => {
    const h = warden({ aR: 2, points: 1 }), { r, sent, won } = desk(h), m = moment(h); r.raise(m, 'a'); expect(r.forms).toBe('a'); expect(sent).toEqual([]); expect(h.points).toBe(1); r.choose(2); expect(sent).toEqual([{ t: 'rank', slot: 'a', form: 2 }]); expect(won).toEqual([['a', 2]]); expect(r.forms).toBe(''); expect(h.aF).toBe(2);
  });
  it('in the calm Q and E take one; in a wave they still cast, and the plates go by themselves', () => {
    const h = warden({ aR: 2, points: 1 }), { r, sent } = desk(h); r.raise(moment(h), 'a'); expect(r.slot(moment(h), 'c', false)).toBe(true); expect(sent[0].form).toBe(2);
    const g = warden({ bR: 2, points: 1 }), q = desk(g), w = moment(g, { calm: false }); q.r.raise(w, 'b'); expect(q.r.forms).toBe('b'); expect(q.r.slot(w, 'b', false)).toBe(false); q.r.update(w, FORMS + 0.1, false); expect(q.r.forms).toBe(''); expect(q.sent).toEqual([]);
  });
  it('waits for the calm on the pad, and says so', () => { const h = warden({ aR: 2, points: 1 }), { r, said } = desk(h); r.raise(moment(h, { calm: false }), 'a', true); expect(r.forms).toBe(''); expect(said[0][0]).toBe('a'); r.raise(moment(h), 'a', true); expect(r.forms).toBe('a'); });
});
describe('the very first run', () => {
  const first = (h: Hero, o: Partial<Moment>): Moment => moment(h, { first: true, level: 3, ...o });
  it('says nothing before the cards, then shows one plate, and from wave 4 all of them', () => {
    const h = warden({ aR: 1, points: 1 }), { r, sent } = desk(h); expect(r.plates(first(h, { wave: 1, dealt: false }))).toEqual([]); expect(r.rank(first(h, { wave: 1, dealt: false }), false)).toBe(false);
    const one = r.plates(first(h, { wave: 2 })); expect(one).toEqual([suggest(h, 3)]); r.rank(first(h, { wave: 2 }), false); expect(sent, 'and B needs no second press').toEqual([{ t: 'rank', slot: one[0] }]);
    h.points = 1; expect(r.plates(first(h, { wave: 4 })).length).toBeGreaterThan(1);
  });
  it('knows from the state alone when the cards were dealt', () => {
    expect(dealt({ wave: 0, phase: 'build', draft: null }, { charms: [] })).toBe(false); expect(dealt({ wave: 1, phase: 'wave', draft: null }, { charms: [] })).toBe(false); expect(dealt({ wave: 1, phase: 'build', draft: null }, { charms: ['x'] })).toBe(true); expect(dealt({ wave: 2, phase: 'wave', draft: null }, { charms: [] })).toBe(true);
  });
});
describe('points that look after themselves', () => {
  it('go one by one in the usual order, and stop at the two forms once in every calm', () => {
    const h = warden({ points: 3 }), { r, sent } = desk(h), m = moment(h, { level: 4 }); const want: AbilitySlot[] = []; { const g = { ...h } as Hero; for (let i = 0; i < 3; i++) { const k = suggest(g, 4)!; want.push(k); g[`${k}R`]++; g.points--; } }
    r.update(m, 0.3, true); expect(sent.length).toBe(0); for (let i = 0; i < 20; i++) r.update(m, 0.31, true); expect(sent.map((x) => x.slot)).toEqual(want); expect(h.points).toBe(0);
    for (const k of SLOTS) h[`${k}R`] = 2; Object.assign(h, { points: 1 }); const five = moment(h, { level: 5 }); r.update(five, 1, true); expect(r.forms).not.toBe(''); r.close(); r.update(five, 1, true); expect(r.forms, 'not again in the same calm').toBe(''); r.update({ ...five, wave: 6 }, 1, true); expect(r.forms).not.toBe('');
  });
  it('a latecomer spends all of it with one press, and never more than there is', () => { const h = warden({ points: 7 }), { r, sent } = desk(h, false); r.spend(moment(h, { level: 7 })); expect(sent.length).toBe(7); for (const c of sent) expect(c.form ?? 0).toBe(sent.filter((x) => x.slot === c.slot).indexOf(c) === 2 ? 1 : 0); expect(r.me(h).points).toBe(0); });
});

describe('the keys', () => {
  const ACTIONS: Action[] = ['attack', 'a', 'b', 'c', 'r', 'dash', 'interact', 'rank', 'auto', 'ready', 'next', 'prev', 'cancel', 'pause', 'sell', 'ping', 'speed'];
  it('a release reaches the one below, for that is where the aimer listens', () => {
    const i = keys(); const heard: string[] = []; i.push((_s, a, down) => { heard.push(`${a}${down ? '+' : '-'}`); return false; }); const off = i.push((_s, a, down) => a === 'rank' && down); i.virtual(0, 'b', true); i.virtual(0, 'b', false); i.virtual(0, 'attack', true); i.virtual(0, 'attack', false); i.update(1 / 30); off(); expect(heard).toEqual(['b+', 'b-', 'attack+', 'attack-']);
  });
  it('each has a sign on every device', () => { const i = keys(); for (const d of ['kbm', 'pad', 'touch'] as const) { i.slots[0].last = d; for (const a of ACTIONS) { const g = i.glyph(0, a); expect(g.label.length + g.kind.length, `${d} ${a}`).toBeGreaterThan(0); } } });
});
describe('words and pictures', () => {
  it('everything the row and the ring say is said in both languages', () => {
    const walk = (o: unknown, at: string): void => { if (!o || typeof o !== 'object') return; const x = o as Record<string, unknown>; if (typeof x.en === 'string') { expect(x.en.length, at).toBeGreaterThan(0); expect(String(x.no ?? '').length, at).toBeGreaterThan(0); const vars = (v: unknown): string[] => [...new Set([...String(v).matchAll(/\{\w+\}/g)].map(String))].sort(); expect(vars(x.en), at).toEqual(vars(x.no)); return; } for (const k in x) walk(x[k], `${at}.${k}`); };
    for (const k of ['hud', 'row', 'rise', 'plot', 'wake', 'mode', 'denied', 'awake', 'element', 'mech', 'lamp', 'hints'] as const) walk(S[k], k); for (const id of TOWER_IDS) expect(S.awake[id], id).toBeTruthy();
  });
  it('every ability and every form has a picture, and no two forms of an ability share one', () => {
    const star = icon('star'), has = (k: string): boolean => icon(k as Parameters<typeof icon>[0]) !== star /* what an unknown name is drawn as */; const seen = new Set<string>();
    for (const id of HERO_IDS) { expect(HEROES[id].abilities.length).toBe(4); for (const k of SLOTS) { const p = slotPic(id, k), A = abilityOf(id, k), f = A.forms.map((x) => formPic(x.id)); expect(has(p), p).toBe(true); expect(seen.has(p), `${p} twice`).toBe(false); seen.add(p); for (const x of f) expect(has(x), x).toBe(true); expect(new Set(f).size, `${id} ${k}`).toBe(2); for (const x of A.forms) expect(formPic(x.id), x.id).not.toBe('star'); } }
    expect(seen.size).toBe(HERO_IDS.length * 4); for (const e of ELEMENTS.slice(-4) as readonly Exclude<(typeof ELEMENTS)[number], ''>[]) expect(elementPic(e) in art, e).toBe(true); for (const m of MODE_PIC) expect(m in art, m).toBe(true);
  });
  it('the bubble shows only what changes', () => { expect(grown('Roots it for 1.5 seconds, and two more.', 'Roots it for 2 seconds, and two more.')).toEqual([{ s: 'Roots it for ' }, { s: '1.5', up: '2' }, { s: ' seconds, and two more.' }]); expect(grown('One of them.', 'Now there are two.')).toEqual([{ s: 'Now there are two.' }]); });
});

describe('the dials', () => {
  it('two dashes: one in store is ready although the next one is on its way', () => {
    expect(dashPart({ dashCd: 0, dashCdMax: 4, dashN: 1 }).left).toBe(0); const both = dashPart({ dashCd: 6, dashCdMax: 4, dashN: 0 }); expect(both.left).toBeLessThanOrEqual(1); expect(both.secs).toBe(2); expect(dashPart({ dashCd: 2, dashCdMax: 4, dashN: 1 })).toEqual({ left: 0.5, secs: 0, n: 1 }); expect(dashPart({ dashCd: 0, dashCdMax: 0, dashN: 0 }).left).toBe(0);
  });
  it('an ability: nothing without a rank, a number while it cools, percent when the great one is nearly there', () => {
    expect(slotPart(warden({ aR: 0, aCd: 3, aCdMax: 9 }), 'a', 1)).toEqual({ left: 0, text: '', on: false }); expect(slotPart(warden({ aR: 1, aCd: 3.2, aCdMax: 8 }), 'a', 1)).toEqual({ left: 0.4, text: '4', on: false }); expect(slotPart(warden({ aR: 1, aCd: 0.5, aCdMax: 8 }), 'a', 1).text).toBe('');
    const two = slotPart(warden({ bR: 1, bCd: 4, bCdMax: 8, bN: 1 }), 'b', 2); expect(two.on, 'one left').toBe(true); expect(two.text).toBe(''); expect(two.left).toBe(0.5); expect(slotPart(warden({ rR: 1, rCharge: 0.5 }), 'r', 1).text).toBe(''); expect(slotPart(warden({ rR: 1, rCharge: 0.949 }), 'r', 1).text).toBe('94 %'); expect(slotPart(warden({ rR: 1, rCharge: 1 }), 'r', 1).on).toBe(true);
  });
  it('the star: five colours, five points', () => { expect([1, 0.7, 0.45, 0.3, 0].map(hearthTint)).toEqual([0, 1, 2, 3, 4]); expect(hearthPoints(1)).toBe(5); expect(hearthPoints(0)).toBe(0); let was = 5; for (let f = 1; f >= 0; f -= 0.01) { const n = hearthPoints(f); expect(n).toBeLessThanOrEqual(was); was = n; } });
  it('nearly out it loses two points, and never one that still burns', () => { const css = readFileSync('src/ui/style/hud.css', 'utf8'), gone = [...(css.match(/\.low \.hearthstar \.a\d[^{]*\{ opacity: 0/)?.[0] ?? '').matchAll(/\.a(\d)/g)].map((x) => +x[1]); expect(gone).toHaveLength(2); for (const f of [0.3, 0.28, 0.15]) { expect(gone.some((a) => shines(a, hearthPoints(f)))).toBe(false); expect([0, 1, 2, 3, 4].some((a) => shines(a, hearthPoints(f)))).toBe(true); } });
});

describe('the ring', () => {
  const hand: TowerId[] = ['globe', 'watch', 'pins', 'toybox'], bits = bitsOf(hand);
  const rig = (): Rig => { const r = new Rig(); r.s.gold = 1e4; r.s.heroes[0].hand = bits; return r; };
  it('has only what is in the hand and may stand there, each under the digit of its place in the hand', () => {
    expect(inHand(bits, hand)).toEqual(hand); expect(inHand(bits, ['watch', 'watch', 'titan']).slice(0, 1), 'an order that no longer fits is mended').toEqual(['watch']); expect(inHand(bits, []).length).toBe(4);
    const r = rig(), road = ringItems(r.s, 3, 'path', 0, hand), side = ringItems(r.s, 0, 'std', 0, hand); expect(road.map((x) => x.tower)).toEqual(hand.filter((x) => fits(x, 'path'))); expect(side.map((x) => x.tower)).toEqual(hand.filter((x) => fits(x, 'std'))); for (const x of [...road, ...side]) expect(x.key).toBe(hand.indexOf(x.tower) + 1); expect(new Set(side.map((x) => x.ang)).size).toBe(side.length);
  });
  it('asks the price of whoever stands there', () => {
    const r = new Rig(undefined, { n: 2 }); r.s.gold = 1e4; for (const h of r.s.heroes) h.hand = bits; r.s.heroes[1].craft = '9'.repeat(24); r.s.heroes[1].buy = 1; for (const slot of [0, 1]) for (const x of ringItems(r.s, 0, 'std', slot, hand)) expect(x.cost).toBe(priceOf(r.s, slot, x.tower, 1, ''));
  });
  it('two ways at level 3, the great moment at level 4, and why not', () => {
    const r = rig(); r.tower(0, 'watch', 3); expect(ringItems(r.s, 0, 'std', 0, hand).filter((x) => x.kind === 'up').map((x) => x.branch)).toEqual(['a', 'b']); r.cmd({ t: 'upgrade', plot: 0, branch: 'a' }); const h = r.s.heroes[0]; const wake = (): string | undefined => ringItems(r.s, 0, 'std', 0, hand).find((x) => x.kind === 'wake')?.why;
    h.craft = '0'.repeat(24); expect(wake()).toBe('asleep'); h.craft = '1'.repeat(24); expect(wake()).toBeUndefined(); r.tower(1, 'globe', 4, 'a'); r.cmd({ t: 'upgrade', plot: 1 }); expect(r.sim.towerAt(1)!.t.level).toBe(5); expect(wake()).toBe('taken'); expect(ringItems(r.s, 1, 'std', 0, hand).map((x) => x.kind)).toContain('awake');
  });
  it('every token on a ring has its own digit, and the mode is always 3', () => { const r = rig(); r.s.heroes[0].craft = '1'.repeat(24); for (let l = 1; l <= 4; l++) { const q = rig(); q.tower(0, 'watch', l, 'a'); const keys = ringItems(q.s, 0, 'std', 0, hand).map((x) => x.key).filter((x) => x > 0); expect(new Set(keys).size).toBe(keys.length); expect(ringItems(q.s, 0, 'std', 0, hand).find((x) => x.kind === 'mode')?.key ?? 3).toBe(3); } });
  it('whom to shoot at goes round', () => { for (const id of TOWER_IDS) { const m = modesOf(id); if (m.length < 2) continue; let x = m[0]; const seen = new Set<number>(); for (let i = 0; i < m.length; i++) { seen.add(x); x = nextMode(id, x); } expect(x, id).toBe(m[0]); expect(seen.size, id).toBe(m.length); } });
  it('at most five rows, and the reach last', () => { const row = (key: string): Parameters<typeof plateRows>[0][number] => ({ key }) as never; const out = plateRows(['a', 'range', 'b', 'c', 'd', 'e', 'f'].map(row)); expect(out.length).toBe(5); expect(out[4].key).toBe('range'); for (const id of TOWER_IDS) expect(TOWERS[id].plot, id).toBeTruthy(); });
  it('a card keeps clear of the corners', () => { const box = (left: number, top: number, right: number, bottom: number): DOMRect => ({ left, top, right, bottom }) as DOMRect, P = [box(980, 0, 1280, 340), box(0, 600, 440, 720)]; expect(free(P, 800, 1100, 720, 10)).toEqual([350, 710]); expect(free(P, 300, 600, 720, 10)).toEqual([10, 590]); expect(free(P, 500, 800, 720, 10)).toEqual([10, 710]); });
});

describe('thumbs', () => {
  it('a pull that has been away and comes home puts the ability away; a short one does not', () => { const p = new Pull(); p.start(); p.to(0.4, 0); expect(p.home).toBe(false); p.to(AWAY + 0.1, 0); expect(p.home).toBe(false); p.to(HOME - 0.1, 0); expect(p.home).toBe(true); p.start(); expect(p.home).toBe(false); });
  it('no two of them lie on each other, on a tall screen and on a low one', () => { const all = Object.entries(THUMB); for (const [a, p] of all) for (const [b, q] of all) if (a < b) expect(Math.hypot(p[0] - q[0], p[1] - q[1]), `${a} ${b}`).toBeGreaterThan((p[2] + q[2]) / 2 - 0.45); for (const [a, p] of all) { expect(p[0] - p[2] / 2, a).toBeGreaterThan(0); expect(p[1] - p[2] / 2, a).toBeGreaterThan(0); } });
});
