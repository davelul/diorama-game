/** The upgrade layer: what is offered, new forms of the abilities, partnerships between towers, money with a risk, the workbench and old saves. */
import { describe, expect, it } from 'vitest';
import { CHARM_IDS, CHARMS, charmFits } from '@/content/charms';
import { emptyProfile, migrateProfile, starsLeft, totalStars } from '@/content/progress';
import { earlyBonus, RULES } from '@/content/rules';
import { charmPartners, charmSummary, PARTNER_IDS } from '@/content/summary';
import { describeTower, TOWERS, towerStats } from '@/content/towers';
import { nth } from '@/content/text';
import * as content from '@/content';
import { canBuyPerk, mendPerks, PERK_IDS, PERKS, perksCost, returnPerk } from '@/content/workbench';
import { heroMods } from '@/sim/mods';
import { ABILITIES, abilityText } from '@/content/heroes';
import { HF, type Branch, type HeroId, type TowerId } from '@/sim/types';
import type { Mob } from '@/sim/world';
import { flat, Rig } from './sim-util';

const lost = (m: Mob): number => m.e.maxHp - m.e.hp;
/** nobody shoots, and the pests just placed are where a search finds them */
const still = (r: Rig): void => { r.sim.w.heroes[0].m.range = 0; r.run(0.1); };
const at = (hero: HeroId, charms: string[] = [], perks: string[] = [], n = 1): Rig => { const r = new Rig(flat(), { hero, perks, n }); const h = r.s.heroes[0]; h.x = h.px = 0; h.z = h.pz = 4; for (const c of charms) r.cmd({ t: 'cheat', what: `charm:${c}` }); return r; };

describe('what is offered', () => {
  it('only things that do something for this figure, with these towers, now', () => {
    const r = at('linnea'); const fits = (id: string): boolean => charmFits(id, r.s, 0);
    expect(fits('sewingkit')).toBe(false); r.tower(3, 'pins'); expect(fits('sewingkit')).toBe(true); expect(fits('tollbar')).toBe(true);
    expect(fits('readinglight')).toBe(false); r.s.gold = 1e4; r.cmd({ t: 'cheat', what: 'lamp', v: 1 }); expect(fits('readinglight')).toBe(true);
    expect(fits('perfume')).toBe(false); r.tower(1, 'leyden'); expect(fits('perfume')).toBe(true);
    expect(fits('fuse')).toBe(false); r.tower(2, 'thimble'); expect(fits('fuse')).toBe(false); r.cmd({ t: 'cheat', what: 'charm:sulphurtip' }); expect(fits('fuse')).toBe(true);
    expect(fits('steadyhand')).toBe(true); r.cmd({ t: 'cheat', what: 'charm:restless' }); expect(fits('steadyhand')).toBe(false); expect(fits('fulldraw')).toBe(false);
    expect(fits('overlock')).toBe(false); expect(fits('cloudburst')).toBe(true); r.cmd({ t: 'cheat', what: 'charm:followingrain' }); expect(fits('cloudburst')).toBe(false);
    expect(fits('advance')).toBe(true); r.s.wave = 5; expect(fits('advance')).toBe(false);
  });
  it('a partnership needs both towers within reach of the workbench, and one per team', () => {
    const r = new Rig(flat(), { unlockedTowers: ['leyden', 'watch'], n: 2 }); r.tower(1, 'leyden'); expect(charmFits('perfume', r.s, 0)).toBe(false); r.s.unlocked.push('lavender'); expect(charmFits('perfume', r.s, 0)).toBe(true); r.cmd({ t: 'cheat', what: 'charm:perfume' }); expect(charmFits('perfume', r.s, 1)).toBe(false);
  });
  it('the second draft has a new form of the first ability on it, the fourth one of the great', () => {
    for (const hero of ['linnea', 'tinn', 'flint', 'naal'] as HeroId[]) {
      const r = at(hero); const seen: (string | undefined)[][] = []; for (let k = 0; k < 6; k++) { r.s.phase = 'build'; r.s.buildT = 99; r.cmd({ t: 'cheat', what: 'draft' }); const o = r.s.draft!.options[0]; expect(new Set(o).size).toBe(o.length); seen.push(o.map((id) => CHARMS[id].evo).filter(Boolean)); r.cmd({ t: 'charm', id: o.find((id) => CHARMS[id].evo) ?? o[0] }); r.run(0.1); }
      expect(seen[0]).toEqual([]); expect(seen[1]).toEqual(['q']); expect(seen[2]).toEqual([]); expect(seen[3]).toEqual(['r']); expect(seen[4]).toEqual([]);
    }
  });
  it('never runs out of cards, even at the bottom of the drawer', () => { const r = at('naal'); for (let k = 0; k < 45; k++) { r.s.phase = 'build'; r.s.buildT = 99; r.cmd({ t: 'cheat', what: 'draft' }); const o = r.s.draft!.options[0]; expect(o.length).toBeGreaterThan(0); for (const id of o) expect(charmFits(id, r.s, 0), id).toBe(true); r.cmd({ t: 'charm', id: o[0] }); r.run(0.1); } });
  it('every text is finished, in both languages', () => { for (const id of CHARM_IDS) { const c = CHARMS[id]; for (const t of [c.desc.en, c.desc.no, c.name.en, c.name.no]) { expect(t.length, id).toBeGreaterThan(2); expect(/[{}]|NaN|undefined/.test(t), `${id}: ${t}`).toBe(false); } } for (const id of PERK_IDS) for (const t of [PERKS[id].desc.en, PERKS[id].desc.no]) expect(/[{}]|NaN|undefined/.test(t), `${id}: ${t}`).toBe(false); });
});

describe('new forms of the abilities', () => {
  /** total damage of one cast on a row of dummies */
  const cast = (hero: HeroId, key: 'q' | 'r', charms: string[], sec = 6, spots = [28, 29, 30, 31, 32, 33]): { r: Rig; l: Mob[]; sum: number } => { const r = at(hero, charms); const l = spots.map((s) => r.dummy('beetle', s)); still(r); if (key === 'r') r.s.heroes[0].rCharge = 1; if (key === 'q') r.q(0.5, 0); else r.cast('r', 0.5, 0); r.run(sec); return { r, l, sum: l.reduce((a, m) => a + lost(m), 0) }; };
  it('Linnea: a longer rain, a rain that follows', () => {
    const base = cast('linnea', 'q', []).sum; expect(base).toBeGreaterThan(0); expect(cast('linnea', 'q', ['cloudburst']).sum).toBeGreaterThan(base * 1.4);
    const walk = (c: string[]): number => { const r = at('linnea', c); const m = r.spawn('stag', 24); m.e.hp = m.e.maxHp = 1e6; m.cc = 0; m.base = 4; r.sim.w.heroes[0].m.range = 0; r.q(-4, 0); r.run(4); return lost(m); }; expect(walk(['followingrain'])).toBeGreaterThan(walk([]) * 1.4);
  });
  it('Linnea: three stags, or frozen survivors', () => {
    const r = at('linnea', ['herd']); r.s.heroes[0].rCharge = 1; r.cast('r'); expect(r.s.soldiers.filter((s) => s.kind === 'stag').length).toBe(3);
    const f = cast('linnea', 'r', ['frostriders'], 2.5); expect(f.l.some((m) => m.freezeT > r.s.time)).toBe(true); expect(f.l.some((m) => m.brittle >= CHARMS.frostriders.v.brittle)).toBe(true);
  });
  it('Tinn: twice, or nailed down', () => {
    const base = cast('tinn', 'q', []), two = cast('tinn', 'q', ['doubleload']), nail = cast('tinn', 'q', ['naileddown'], 0.6); expect(two.sum).toBeGreaterThan(base.sum * 1.3); const hit = nail.l.filter((m) => lost(m) > 0); expect(hit.length).toBeGreaterThan(0); for (const m of hit) { expect(m.stunT).toBeGreaterThan(nail.r.s.time); expect(m.brittle).toBeCloseTo(CHARMS.naileddown.v.brittle); }
  });
  it('Tinn: six guards, or guards that go off', () => {
    const r = at('tinn', ['reserves']); r.s.heroes[0].rCharge = 1; r.cast('r', 0, 0); expect(r.s.soldiers.length).toBe(CHARMS.reserves.v.n);
    const k = at('tinn', ['powderkegs']); k.s.heroes[0].rCharge = 1; k.cast('r', 0, 0); k.sim.w.heroes[0].m.range = 0; const m = k.dummy('beetle', 30); for (const s of k.s.soldiers) { s.x = s.px = 0; s.z = s.pz = 0; s.hp = 0; } k.run(0.2); expect(lost(m)).toBeGreaterThan(50); expect(k.s.soldiers.length).toBe(0);
  });
  it('Flint: two strokes before a rest, or a trail that slows', () => {
    const r = at('flint', ['twostrokes']); r.q(3, 0); expect(r.qCd).toBeLessThan(1); r.run(1); r.q(-3, 0); expect(r.qCd).toBeGreaterThan(5);
    const s = at('flint', ['slowburn']); s.s.heroes[0].z = 0; const m = s.spawn('beetle', 31); m.e.hp = m.e.maxHp = 1e6; s.q(3, 0); s.run(0.6); expect(m.slow).toBeLessThan(0.75);
  });
  it('Flint: midsummer pests burst when they fall, a beacon burns where he aims and hurries towers', () => {
    const r = at('flint', ['midsummer']); r.s.heroes[0].rCharge = 1; const a = r.dummy('beetle', 30), b = r.dummy('beetle', 31.5); still(r); r.cast('r'); r.s.zones.length = 0; r.sim.w.zones.length = 0; for (const m of [a, b]) m.burnT = -1; const before = lost(b); r.sim.w.kill(a, 0); r.run(0.3); expect(lost(b)).toBeGreaterThan(before + 10);
    const k = at('flint', ['beacon']); const t = k.tower(2, 'watch'); k.s.heroes[0].rCharge = 1; k.cast('r', 8, 0); k.run(0.2); expect(k.s.zones.some((z) => z.kind === 'fire' && z.x > 6)).toBe(true); expect(t.key).toBeCloseTo(CHARMS.beacon.v.rate);
  });
  it('Nål: more pests on the thread, or pulled together', () => {
    const o = cast('naal', 'q', ['overlock'], 0.2, [27, 28, 29, 30, 31, 32, 33, 34]); expect(o.l.filter((m) => m.stitch).length).toBe(8);
    const d = at('naal', ['drawstring']); const l = [27, 29, 31, 32].map((s) => d.dummy('beetle', s)); const lead = (): number => Math.max(...l.map((m) => m.e.s)), last = (): number => Math.min(...l.map((m) => m.e.s)); still(d); const a0 = lead(), b0 = last(); d.q(0, 0); d.run(0.5); expect(l.every((m) => m.stunT > d.s.time)).toBe(true); d.run(1); expect(lead()).toBeLessThan(a0 - 1.5); expect(last()).toBeCloseTo(b0, 1);
  });
  it('Nål: a thicker blanket, or a hurry', () => {
    const r = at('naal', ['lining']); r.s.lampHp = 50; r.s.heroes[0].rCharge = 1; r.cast('r'); expect(r.s.lampHp).toBe(50 + CHARMS.lining.v.heal); expect(r.s.lampShield).toBe(CHARMS.lining.v.shield);
    const t = at('naal', ['tailorsrush']); const w = t.tower(1, 'watch'); t.s.heroes[0].rCharge = 1; t.cast('r'); expect(w.key).toBeCloseTo(CHARMS.tailorsrush.v.haste); expect(t.sim.w.heroes[0].haste).toBeCloseTo(CHARMS.tailorsrush.v.haste);
  });
});

describe('partnerships between towers', () => {
  /** damage of these towers on a tough dummy, with and without the charm */
  const pair = (charm: string, build: (r: Rig) => void, prep: (m: Mob, r: Rig) => void = () => {}, sec = 8): number => { const go = (c: string[]): number => { const r = at('linnea', c); build(r); const m = r.dummy('pillbug', 30); still(r); m.armour = 0; const n = r.dummy('pillbug', 31.5); n.armour = 0; prep(m, r); r.run(sec, () => prep(m, r)); return lost(m) + lost(n); }; return go([charm]) / go([]); };
  it('lightning sets lavender off', () => expect(pair('perfume', (r) => r.tower(1, 'leyden'), (m, r) => { m.poison = 1; m.poisonT = r.s.time + 1; })).toBeGreaterThan(1.05));
  it('the first hit counts three times, for each hero once', () => { const r = at('linnea', ['firstimpression']); const m = r.dummy('stag', 34); r.sim.w.heroes[0].m.crit = 0; const h = r.run(3).flatMap((e) => (e.e === 'hit' && e.id === m.e.id && e.src === 'arrow' ? [e.dmg] : [])); expect(h.length).toBeGreaterThan(2); expect(h[0]).toBeGreaterThan(h[1] * 2); expect(h[2]).toBeCloseTo(h[1], 0); });
  it('second wind: every pest felled while it blows starts it over', () => {
    const r = at('linnea', ['afterdash']), x = r.sim.w.heroes[0], D = CHARMS.afterdash.v.dur; const m = r.dummy('beetle', 30), q = r.dummy('beetle', 31); still(r); x.dashEnd = r.s.time - D + 0.5; r.sim.w.kill(m, 0); expect(x.dashEnd).toBe(r.s.time); r.run(D - 0.3); expect(x.h.flags & HF.HASTE).toBeTruthy(); r.run(0.6); expect(x.h.flags & HF.HASTE).toBe(0); const e = x.dashEnd; r.sim.w.kill(q, 0); expect(x.dashEnd).toBe(e);
  });
  it('pinning needle: those beside the pinned one stop to look, those further off walk on', () => {
    const r = at('linnea', ['pinningneedle']); const m = r.dummy('beetle', 30), near = r.dummy('beetle', 31.5), far = r.dummy('beetle', 36); m.e.hp = m.e.maxHp * 0.3; r.input[0].focus = m.e.id; for (let i = 0; i < 60 && !m.dead; i++) r.run(1 / 30); expect(m.dead).toBe(true); r.run(2 / 30); expect(near.stunT).toBeGreaterThan(r.s.time); expect(far.stunT).toBeLessThan(r.s.time);
  });
  it('lampkeeper: faster and further by the Lamp, and only there', () => {
    const r = at('linnea', ['lampkeeper']), h = r.s.heroes[0], reach = r.sim.w.heroes[0].m.range; h.x = h.px = r.sim.w.lampX + 3; h.z = h.pz = r.sim.w.lampZ + 3; r.run(0.1); expect(h.range).toBeCloseTo(reach * (1 + CHARMS.lampkeeper.v.far), 4); h.x = h.px = r.sim.w.lampX + 20; h.z = h.pz = r.sim.w.lampZ + 3; r.run(0.1); expect(h.range).toBeCloseTo(reach, 4);
  });
  it('burning glasses love a chilled pest', () => { const k = pair('thermal', (r) => { r.tower(1, 'lens'); r.tower(5, 'globe'); }); expect(k).toBeGreaterThan(1.25); expect(k).toBeLessThan(1.7); });
  it('thimbles set off what burns', () => expect(pair('fuse', (r) => r.tower(1, 'thimble'), (m, r) => { m.burnT = r.s.time + 1; })).toBeGreaterThan(1.1));
  it('soldiers keep step with the music', () => expect(pair('parade', (r) => { r.tower(1, 'toybox', 3); r.tower(5, 'musicbox', 3); })).toBeGreaterThan(1.2));
  it('the pointer: watchtowers shoot what you aim at', () => { const r = at('linnea', ['spotter']); r.tower(1, 'watch'); const far = r.dummy('beetle', 34), near = r.dummy('beetle', 30); r.input[0].focus = near.e.id; r.run(1); const t = r.sim.towerAt(1)!; expect(t.t.targetId).toBe(near.e.id); void far; });
  it('the toll bar pays at a barricade and nowhere else', () => { const pay = (s: number, c: string[]): number => { const r = at('linnea', c); r.tower(3, 'pins'); r.s.gold = 0; r.sim.w.heroes[0].m.pickup = 99; r.sim.w.heroes[0].m.range = 0; for (let i = 0; i < 20; i++) r.sim.w.kill(r.dummy('beetle', s), -1); r.run(4); return r.s.gold; }; expect(pay(31, ['tollbar'])).toBeGreaterThan(pay(31, []) * 1.18); expect(pay(12, ['tollbar'])).toBe(pay(12, [])); });
});

describe('money with a risk, and the Lamp', () => {
  it('an advance is paid back pest by pest', () => { const r = at('linnea'); const g = r.s.gold; r.cmd({ t: 'cheat', what: 'charm:advance' }); expect(r.s.gold).toBe(g + CHARMS.advance.v.gold); expect(r.sim.w.team.bounty).toBeCloseTo(1 - CHARMS.advance.v.less); });
  it('an open purse banks nothing by itself', () => { const r = at('linnea', ['openpurse']); r.s.gold = 0; r.s.heroes[0].z = 25; const m = r.dummy('stag', 5); r.sim.w.kill(m, -1); expect(r.s.gold).toBe(0); expect(r.s.pickups.reduce((a, p) => a + (p.kind === 'coin' || p.kind === 'bigcoin' ? p.value : 0), 0)).toBeGreaterThanOrEqual(Math.floor(m.bounty * (1 + CHARMS.openpurse.v.more))); });
  it('high stakes are not offered before the last wave: nothing pays after it', () => { const r = at('linnea'); r.s.wave = r.s.waves - 1; expect(charmFits('stakes', r.s, 0)).toBe(true); r.s.wave = r.s.waves; expect(charmFits('stakes', r.s, 0)).toBe(false); });
  it('high stakes: all or nothing', () => {
    const clear = (hurt: boolean): number => { const r = new Rig(flat(), {}, false); r.cmd({ t: 'cheat', what: 'charm:stakes' }); r.cmd({ t: 'cheat', what: 'start' }); r.run(0.2); if (hurt) r.s.stats.lampDmg += 3; (r.sim as unknown as { queue: unknown[] }).queue = []; for (const m of r.sim.w.mobs) m.dead = true; const ev = r.run(0.2); const c = ev.find((e) => e.e === 'waveclear'); return c && c.e === 'waveclear' ? c.bonus : -1; };
    expect(clear(true)).toBe(0); expect(clear(false)).toBe(Math.round(RULES.clearBase + RULES.clearPer + RULES.perfect + CHARMS.stakes.v.win));
  });
  it('reading light: whatever stands in it takes more, and it reaches further', () => { const go = (c: string[]): { d: number; r: number } => { const r = at('linnea'); r.cmd({ t: 'cheat', what: 'lamp', v: 2 }); for (const k of c) r.cmd({ t: 'cheat', what: `charm:${k}` }); r.sim.w.heroes[0].m.range = 0; const m = r.dummy('beetle', 55); r.run(3); return { d: lost(m), r: r.s.lamp.r }; }; const a = go([]), b = go(['readinglight']); expect(b.d).toBeGreaterThan(a.d * 1.04); expect(b.r).toBeGreaterThan(a.r * 1.05); });
  it('oil turns up although nothing needs mending, and charges the great ability', () => { const r = at('linnea', ['oilcan']); const m = r.dummy('beetle', 30); m.elite = true; const c = r.s.heroes[0].rCharge; r.sim.w.kill(m, 0); expect(r.s.pickups.some((p) => p.kind === 'oil')).toBe(true); r.sim.w.heroes[0].m.range = 0; r.s.heroes[0].z = 1; r.run(3); expect(r.s.heroes[0].rCharge).toBeGreaterThan(c + CHARMS.oilcan.v.charge); });
  it('a burning glass in the light of the Lamp does not care about the hour', () => { const go = (lamp: number): number => { const d = flat(); d.plots[2] = { x: 25, z: 4, kind: 'std' }; const r = new Rig(d); const t = r.tower(2, 'lens'); void t; if (lamp) r.cmd({ t: 'cheat', what: 'lamp', v: lamp }); r.cmd({ t: 'cheat', what: 'day', v: 0.8 }); r.noHero(); const m = r.dummy('beetle', 51); r.run(6); return lost(m); }; expect(go(1)).toBeGreaterThan(go(0) * 1.6); });
});

describe('workbench', () => {
  it('a choice is a choice', () => { expect(canBuyPerk('foreman', ['soles', 'bowyer'], 99)).toBe(false); expect(canBuyPerk('foreman', ['soles'], 99)).toBe(true); for (const id of PERK_IDS) { const p = PERKS[id]; if (p.not) expect(PERKS[p.not].not).toBe(id); } });
  it('stars come back, and take along what was built on them', () => { expect(returnPerk('yew1', ['yew1', 'yew2', 'metronome', 'purse1'])).toEqual(['purse1']); expect(returnPerk('yew2', ['yew1', 'yew2'])).toEqual(['yew1']); });
  it('foreman hurries towers nearby, bowyer the bow, the screwdriver frees towers faster, the early bird is paid', () => {
    const r = at('linnea', [], ['soles', 'foreman']); const t = r.tower(1, 'watch'); r.run(0.2); expect(t.rate).toBeCloseTo(1 + PERKS.foreman.v.rate, 2); expect(heroMods('linnea', [], ['bowyer']).rate).toBeCloseTo(PERKS.bowyer.v.rate); expect(heroMods('linnea', [], ['loosen']).free).toBeGreaterThan(1.5);
    const a = new Rig(flat(), { perks: ['earlybird'] }, false), b = new Rig(flat(), {}, false); expect(earlyBonus(a.s)).toBeGreaterThan(earlyBonus(b.s) * 1.4);
  });
});

describe('old saves', () => {
  it('perks that are gone give their stars back, everything else stays', () => {
    const old = { levels: { cove: { stars: { proper: 3, calm: 3 }, endlessWave: 4, endlessScore: 9, best: 100 }, mill: { stars: { proper: 2 }, endlessWave: 0, endlessScore: 0, best: 1 } }, kills: { beetle: 50 }, perks: ['yew1', 'varnish1', 'glue', 'purse1'], achievements: ['firstlight', 'nosuchthing'], runs: 5, wins: 3, time: 1000, coins: 900, built: 9, revives: 4, wavesCleared: 20, earlyCalls: 1, heroWins: { linnea: 3 }, daily: {} };
    const { profile, refunded } = migrateProfile(old); expect(profile.perks).toEqual(['yew1', 'purse1']); expect(refunded).toEqual(['varnish1', 'glue']); expect(profile.achievements).toEqual(['firstlight']); expect(profile.freed).toBe(0); expect(profile.oil).toBe(0); expect(profile.kills.beetle).toBe(50); expect('revives' in profile).toBe(false); expect(starsLeft(profile)).toBe(totalStars(profile) - perksCost(['yew1', 'purse1']));
  });
  it('a bench that costs more than it did is taken apart from the newest purchase', () => { expect(mendPerks(['yew1', 'purse1', 'yew2'], 4)).toEqual(['yew1', 'purse1']); expect(mendPerks(['soles', 'foreman', 'bowyer'], 99)).toEqual(['soles', 'foreman']); expect(migrateProfile({}).profile).toEqual(emptyProfile()); });
});
it('a drum corps and a music box say what they do for bows', () => { expect(towerStats('musicbox', 1).bow).toBeGreaterThan(0); const T: TowerId = 'musicbox'; const r = at('linnea'); const h = r.s.heroes[0]; r.run(0.1); const p = h.shotPeriod; r.tower(1, T, 3); r.run(0.2); expect(h.shotPeriod).toBeLessThan(p); });
describe('in plain numbers', () => {
  it('says what charms add up to, and what one more would change', () => { expect(charmSummary('linnea', [])).toEqual([]); const r = charmSummary('linnea', ['waxstring', 'waxstring'], ['yew1'], 'brasstip'); const rate = r.find((q) => q.key === 'rate')!, dmg = r.find((q) => q.key === 'dmg')!; expect(rate.value.en).toBe(`+${Math.round(CHARMS.waxstring.v.rate * 200)} %`); expect(rate.next).toBeUndefined(); expect(dmg.better).toBe(1); expect(dmg.next!.no).toContain('%'); });
  it('partners exist, and nobody is praised for a pair that cannot be had', () => { for (const [a, b] of PARTNER_IDS) { expect(CHARMS[a], a).toBeTruthy(); expect(CHARMS[b], b).toBeTruthy(); expect(CHARMS[a].not?.includes(b) ?? false).toBe(false); const h = CHARMS[a].heroes, k = CHARMS[b].heroes; if (h && k) expect(h.some((x) => k.includes(x)), `${a} ${b}`).toBe(true); } expect(charmPartners('snowbead', ['sharpeye', 'thrift'])[0].with).toBe('sharpeye'); });
});
describe('every word on every card, in both languages', () => {
  const walk = (o: unknown, at: string, out: [string, string, 'en' | 'no'][], seen = new Set<unknown>()): void => { if (!o || typeof o !== 'object' || seen.has(o)) return; seen.add(o); const q = o as Record<string, unknown>; if (typeof q.en === 'string' && typeof q.no === 'string') { out.push([at, q.en, 'en'], [at, q.no, 'no']); return; } for (const k in q) walk(q[k], `${at}.${k}`, out, seen); };
  const all: [string, string, 'en' | 'no'][] = []; walk(content, 'content', all); for (const t of Object.keys(TOWERS) as TowerId[]) for (const [lv, b] of [[1, ''], [2, ''], [3, ''], [4, 'a'], [4, 'b']] as [number, Branch][]) walk(describeTower(t, lv, b), `${t}${lv}${b}`, all);
  const heroes: HeroId[] = ['linnea', 'tinn', 'flint', 'naal']; for (const h of heroes) for (const c of CHARM_IDS) walk(charmSummary(h, [c], [], c), `sum.${h}.${c}`, all); for (const a of Object.values(ABILITIES)) for (const r of [1, 2, 3, 4]) walk(abilityText(a, r), `${a.id}${r}`, all);
  /** sentences with a gap in them: abilities are read above with the numbers in, the others nobody is shown yet */ const gaps = /\.ABILITIES\.|\.TALENTS\.|\.TOWERS\.\w+\.(wake|ways|sig)\b/;
  it('ordinals and plurals', () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 103].map((n) => nth(n).en)).toEqual(['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '22nd', '103rd']); expect(nth(3).no).toBe('3.'); expect(all.length).toBeGreaterThan(600);
    const ordinals = (t: string): boolean => [...t.matchAll(/(\d+)(st|nd|rd|th)\b/g)].every((m) => m[0] === nth(Number(m[1])).en);
    const one = { en: /(^|[^\d.,])1 (steps|seconds|coins|pests|waves|arrows|stars|times|points|shots|guards|beams|soldiers)\b/, no: /(^|[^\d.,])1 (sekunder|mynter|bølger|piler|stjerner|ganger|vakter|stråler|soldater|amuletter)(?![a-zæøå])/ };
    expect(all.filter(([at, t, g]) => (!gaps.test(at) && /[{}]/.test(t)) || /undefined|NaN| {2}/.test(t) || !ordinals(t) || one[g].test(t))).toEqual([]);
  });
  it('numbers have a decimal comma in Norwegian and a point in English', () => { expect(all.filter(([, s, g]) => (g === 'no' ? /\d\.\d/.test(s) : /\d,\d(?!\d\d)/.test(s)))).toEqual([]); });
});
