import { describe, expect, it } from 'vitest';
import type { L } from '@/core/i18n';
import type { HeroId } from '@/sim/types';
import { BOONS, BOON_IDS } from '@/swarm/content/boons';
import { PASSIVES } from '@/swarm/content/passives';
import { RELICS, RELIC_IDS } from '@/swarm/content/relics';
import { WEAPONS, armLine, armNums, evolutionOf } from '@/swarm/content/weapons';
import { ULTS } from '@/swarm/sim/arms';
import { PASSIVE_IDS, WEAPON_IDS, type PassiveId, type WeaponId } from '@/swarm/types';
import { Bench, HOURS, crowd, type Loadout } from '../tools/swarm-arms/bench';

const words = (t: L, where: string, most = 200): void => { for (const s of [t.en, t.no]) { expect(s.length, where).toBeGreaterThan(1); expect(s.length, `${where}: ${s}`).toBeLessThanOrEqual(most); expect(s, where).not.toMatch(/[{}!]|NaN|undefined|\b0 %/); } };
const run = (load: Loadout, sec: number, hour = HOURS['8'], seed = 7): Bench => { const b = new Bench(hour, [load], seed); b.w.god = true; for (let i = 0; i < sec * 30; i++) b.step('mid'); return b; };
const sound = (b: Bench): void => { const s = b.w.state; for (const o of [...s.shots, ...s.areas, ...s.foes, ...s.heroes, ...s.helpers]) for (const [k, v] of Object.entries(o)) if (typeof v === 'number') expect(Number.isFinite(v), `${k} of ${JSON.stringify(o).slice(0, 90)}`).toBe(true); };

describe('weapons, passive things, curiosities: words and numbers', () => {
  it('26 weapons say in both languages what each level does, short enough for a card', () => {
    expect(WEAPON_IDS.length).toBe(26);
    for (const id of WEAPON_IDS) { const d = WEAPONS[id]; words(d.name, id, 24); words(d.desc, id, 120); words(d.evo.name, id, 24); words(d.evo.desc, id, 130); expect(d.levels.length).toBe(7); d.levels.forEach((t, i) => { words(t, `${id} ${i + 2}`, 64); expect(armLine(id, i + 2)).toBe(t); }); expect(PASSIVE_IDS).toContain(d.evo.with); }
  });
  it('every level changes a number, and evolving changes more than one', () => { for (const id of WEAPON_IDS) { for (let l = 2; l <= 8; l++) expect(JSON.stringify(armNums(id, l)), `${id} ${l}`).not.toBe(JSON.stringify(armNums(id, l - 1))); expect(armNums(id, 8, true)).not.toEqual(armNums(id, 8)); } });
  it('16 passive things with five levels, each with a word for it, and the 26 evolutions among them', () => { expect(PASSIVE_IDS.length).toBe(16); let n = 0; for (const id of PASSIVE_IDS) { const p = PASSIVES[id]; words(p.name, id, 26); words(p.desc, id, 110); expect(p.levels.length).toBe(5); p.levels.forEach((t) => words(t, id, 64)); n += evolutionOf(id).length; } expect(n).toBe(26); });
  it('curiosities and boons: a name, a rule, and a card for the cabinet', () => { expect(RELIC_IDS.length).toBeGreaterThanOrEqual(30); for (const id of RELIC_IDS) { const r = RELICS[id]; words(r.name, id, 28); words(r.desc, id, 170); words(r.note, id, 130); } expect(RELIC_IDS.filter((id) => RELICS[id].start).length).toBeGreaterThanOrEqual(12); for (const id of BOON_IDS) { words(BOONS[id].name, id, 26); words(BOONS[id].desc, id, 80); } });
});

describe('weapons at work', { timeout: 120000 }, () => {
  it.each(WEAPON_IDS)('%s hurts at every stage and leaves the world in order', (id) => {
    let last = 0; for (const [l, ev] of [[1, false], [4, false], [8, false], [8, true]] as [number, boolean][]) { const b = run({ weapons: [[id, l, ev]] }, 6), h = b.w.state.heroes[0]; sound(b); expect(h.damage, `${id} ${l}${ev ? '*' : ''}`).toBeGreaterThan(last * 0.8); last = h.damage; expect(h.weapons[0].damage).toBeGreaterThan(0); expect(b.counts.shots).toBeLessThan(200); expect(b.counts.areas).toBeLessThan(120); }
  });
  it('an evolved weapon is clearly more than its eighth level', () => { for (const id of WEAPON_IDS) { const sum = (ev: boolean): number => (['near', 'mid'] as const).reduce((a, how) => a + crowd({ weapons: [[id, 8, ev]] }, HOURS['8'], how, 6).dps, 0); expect(sum(true) / sum(false), id).toBeGreaterThan(1.35); } });
  it('the same evening twice is the same evening', () => { const one = (): string => { const b = run({ hero: 'rune', weapons: [['quill', 8, true], ['leyden', 8, true], ['top', 8], ['toybox', 8, true], ['censer', 8, true], ['marbles', 8, true]], relics: ['metronome', 'stray', 'mothjar'] }, 8), s = b.w.state; return JSON.stringify([s.heroes[0].damage, s.kills, s.shots, s.foes.slice(0, 20)]); }; expect(one()).toBe(one()); });
  it('buttons pay back what they threw away and a little more, not a fortune', () => {
    for (const ev of [false, true]) { const b = new Bench({ ...HOURS['4'], hp: 0.3 }, [{ weapons: [['buttons', 8, ev]], gold: 150 }], 7); b.w.god = true; let coins = 0; const drop = b.w.drop.bind(b.w); b.w.drop = (kind, x, z, v): void => { if (kind === 'coin' && v === 1 && b.w.src === 'buttons') coins++; drop(kind, x, z, v); }; for (let i = 0; i < 1500; i++) b.step('mid'); expect(b.w.state.kills).toBeGreaterThan(400); expect(coins).toBeGreaterThan(20); expect(coins).toBeLessThanOrEqual(41 + (ev ? 0 : b.counts.fires / 5)); }
  });
  it('large things of ours never hide the picture: a dozen at most, whatever one carries', () => {
    const boost = [['spool', 5], ['magnifier', 5], ['clockwork', 5], ['candle', 5]] as [PassiveId, number][]; for (const id of ['marbles', 'top', 'scissors', 'matches', 'iron', 'toybox', 'opener', 'mortar', 'planes'] as WeaponId[]) for (const ev of [false, true]) { const b = new Bench(HOURS.e, [{ weapons: [[id, 8, ev]], passives: boost }], 7); b.w.god = true; let most = 0; for (let i = 0; i < 300; i++) { b.step('mid'); const s = b.w.state; most = Math.max(most, s.shots.filter((q) => q.owner >= 0 && q.r > 0.5).length + s.areas.filter((q) => q.owner >= 0 && q.r > 0.5 && q.to < 0 && q.bornT + q.dur - s.time > 0.3).length + s.helpers.length); } expect(most, `${id}${ev ? '*' : ''}`).toBeLessThanOrEqual(12); }
    const b = run({ weapons: [['marbles', 8, true]], passives: boost }, 10), l = b.w.state.shots.filter((q) => q.kind === 'marble'); expect(l.filter((q) => q.r > 1.2).length).toBe(1); expect(l.length).toBeLessThanOrEqual(5); expect(l.filter((q) => q.r > 0.61).length).toBe(1);
  });
  it('one more of everything is felt by whatever counts its shots', () => { for (const id of ['longbow', 'musket', 'mortar', 'planes', 'scissors', 'needle'] as WeaponId[]) { const b = run({ weapons: [[id, 1]] }, 18, HOURS['4']), c = run({ weapons: [[id, 1]], passives: [['spool', 5]] }, 18, HOURS['4']); expect(c.w.state.heroes[0].damage, id).toBeGreaterThan(b.w.state.heroes[0].damage * 1.1); } });
  it.each([[['naal', 'tinn', 'rune', 'saga'], 0], [['tora', 'embla', 'ylva', 'ravn'], 20]] as [HeroId[], number][])('four figures with six evolved weapons each among 450 pests: the air stays clear enough (%s)', (heroes, from) => {
    const b = new Bench({ ...HOURS.e, heads: 450, hp: 30 }, heroes.map((hero, i) => ({ hero, weapons: Array.from({ length: 6 }, (_, k) => [WEAPON_IDS[(from + i * 6 + k) % WEAPON_IDS.length], 8, true] as [WeaponId, number, boolean]), passives: [['spool', 5], ['magnifier', 5], ['clockwork', 5]] })), 3); b.w.god = true; const t: number[] = []; for (let i = 0; i < 240; i++) { const a = b.armMs; b.step('mid'); t.push(b.armMs - a); } sound(b); t.sort((x, y) => x - y);
    expect(b.counts.shots).toBeLessThanOrEqual(300); expect(t[60]).toBeLessThan(3);   // the machine may be busy: the quieter quarter must be quick
  });
});

describe('what bends the rules', { timeout: 120000 }, () => {
  it.each([...RELIC_IDS, ...BOON_IDS])('%s: an evening with it goes well', (id) => { const relic = RELIC_IDS.includes(id), b = run({ weapons: [['globe', 8, true], ['lantern', 8], ['censer', 8], ['quill', 8], ['buttons', 6]], relics: relic ? [id] : [], boons: relic ? {} : { [id]: 1 } }, 5); sound(b); expect(b.w.state.heroes[0].damage).toBeGreaterThan(0); });
  const alone = (relics: string[], more: Partial<Loadout> = {}): { b: Bench; me: Bench['w']['heroes'][0] } => { const b = new Bench({ ...HOURS['1'], heads: 0 }, [{ weapons: [['pins', 1]], relics, ...more }], 3); return { b, me: b.w.heroes[0] }; };
  const struck = (me: Bench['w']['heroes'][0], b: Bench, dmg = 12): number => { const was = me.h.hp; me.h.hurtT = -9; me.safe = 0; const m = b.w.spawn('beetle', me.h.x + 1, me.h.z); b.w.rehash(); b.heroes.strike(me, m.f.x, m.f.z, dmg, m); return was - me.h.hp; };
  it('China Cup: half the health, more damage', () => { const a = alone([]).me.h, c = alone(['chinacup']).me.h; expect(c.maxHp).toBeCloseTo(a.maxHp / 2, 0); expect(c.stats.might).toBeCloseTo(a.stats.might + 0.6, 2); });
  it('Tin Savings Box pays, the umbrella lets one glide off, the thimble strikes back', () => {
    const p = alone(['savings'], { gold: 100 }); expect(struck(p.me, p.b)).toBe(0); expect(p.me.h.gold).toBeLessThan(100); p.me.h.gold = 0; expect(struck(p.me, p.b)).toBeGreaterThan(3);
    const u = alone(['umbrella']); expect(struck(u.me, u.b)).toBe(0); expect(struck(u.me, u.b)).toBeGreaterThan(3); const t = alone(['thorns']); struck(t.me, t.b); expect(t.me.h.damage).toBeGreaterThan(0);
  });
  it('a Loose Thread holds once', () => { const t = alone(['loosethread']); struck(t.me, t.b, 900); expect(t.me.h.state).toBe('alive'); expect(t.me.h.hp).toBeGreaterThan(0); t.b.w.state.time += 5; struck(t.me, t.b, 900); expect(t.me.h.hp).toBeLessThanOrEqual(0); });
  it('Ice Tongs: the first blow on ice counts threefold', () => { const blow = (relics: string[]): number => { const { b, me } = alone(relics), m = b.w.spawn('stag', 5, 0, { hp: 1e5 }); m.armour = 0; b.w.ail(m, 'freeze', 2); const was = m.f.hp; b.w.hurt(m, 100, { by: me.slot, src: 'iron' }); return was - m.f.hp; }; expect(blow(['icetongs']) / blow([])).toBeCloseTo(3, 1); });
  it('all ten great abilities are felt', () => { expect(Object.keys(ULTS).length).toBe(10); for (const hero of Object.keys(ULTS) as HeroId[]) { const b = new Bench(HOURS['4'], [{ hero, weapons: [['pins', 1]] }], 4); b.w.god = true; for (let i = 0; i < 60; i++) b.step('near'); const h = b.w.state.heroes[0]; h.weapons.length = 0; const was = h.damage; h.ult = 1; b.heroes.ult(b.w.heroes[0]); for (let i = 0; i < 210; i++) b.step('near'); sound(b); expect(h.damage - was, hero).toBeGreaterThan(200); } });
});
