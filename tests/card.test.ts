/** What a player sits down with: the chosen hand, a Warden who is only lent, and the same run once more (src/ui/card.ts). */
import { beforeEach, describe, expect, it, vi } from 'vitest';
const box = new Map<string, string>(); vi.stubGlobal('localStorage', { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => { box.set(k, v); }, removeItem: (k: string) => { box.delete(k); } });
const { Store } = await import('@/ui/store'); const { playAgain, playerCard, playerSeat } = await import('@/ui/card');
import { applyRun, buyStep, buyTower, CABINET, daySeat, setHand, TOWERS, weekOf, type RunSummary } from '@/content';
import { TOWER_IDS, type RunSetup, type TowerId } from '@/sim/types';
import type { RunRequest } from '@/ui/flow';

const L = TOWER_IDS.indexOf('lavender');
const rich = (): InstanceType<typeof Store> => { const s = new Store(), level = { stars: { proper: 1 }, endlessWave: 0, endlessScore: 0, best: 1 }; s.setProfile(buyTower({ ...s.profile, dust: 5000, dustAll: 5000, runs: 30, levels: Object.fromEntries(CABINET.map((id) => [id, level])) }, 'lavender')!); return s; };
const request = (s: InstanceType<typeof Store>, x: Partial<RunSetup>, date?: string): RunRequest => ({ setup: { levelId: 'temple', mode: 'campaign', difficulty: 'proper', seed: 9, mutators: [], players: [playerSeat(s)], ...x }, localSlots: [0], online: false, date });
const woke = { levelId: 'temple', mode: 'daily', difficulty: 'infestation', won: false, stars: 0, score: 1, wave: 9, waves: 12, time: 1, hero: 'linnea', charms: [], players: 1, level: 6, freed: 0, oil: 0, stolen: 0, lampLevel: 0, flared: false, kills: 0, heroDamage: 0, towerDamage: 0, byType: {}, perfect: 0, lampDmg: 1, lampHp: 1, bosses: 0, elites: 0, early: 0, mechs: 0, built: 0, sold: 0, coins: 0, goldLeft: 0, towers: [], mutators: [], woken: ['lavender'], reactions: 0, reactKinds: 0, kegs: 0, chests: 0, ranks: [], forms: [], since: 0, towersBy: [] } as RunSummary;

describe('what a player sits down with', () => {
  beforeEach(() => { box.clear(); for (const t of TOWER_IDS) delete TOWERS[t].soon; });
  it('the hand is the chosen one, in its order', () => { const s = rich(), h: TowerId[] = ['lavender', 'pins', 'watch']; for (const t of ['toybox', 'moneybox', 'lens', 'leyden', 'falcon'] as TowerId[]) s.setProfile(buyTower(s.profile, t)!); s.setProfile(setHand(s.profile, h)!); expect(playerCard(s).hand).toEqual(h); expect(playerSeat(s).hand).toEqual(h); });
  it('a Warden who is lent comes with their own level, clothes and talents, not with those of the one who stays at home', () => {
    const s = rich(); s.update((d) => { d.hero = 'saga'; d.profile.heroXp = { saga: 7790, naal: 300 }; d.profile.talents = { saga: ['dash12a'] }; d.profile.outfit = { saga: 2 }; }); expect(playerSeat(s)).toMatchObject({ hero: 'saga', mastery: 20, talents: ['dash12a'], outfit: 2 }); expect(playerSeat(s, 'naal')).toMatchObject({ hero: 'naal', mastery: 3, talents: [], outfit: 0, hand: playerSeat(s).hand, craft: playerSeat(s).craft }); expect(playerSeat(s, 'embla').mastery).toBe(1); expect(playerCard(s, 'naal').kit).not.toEqual(undefined);
  });
  it('once more, the week: the same island and rules, but with what one has by now, and no second free awakening', () => {
    const s = rich(), week = weekOf('2027-01-01'); let q = request(s, { mode: 'daily', difficulty: 'infestation', mutators: ['haste', 'solo'] }, week); expect(q.setup.players[0].craft[L], 'the first one is free').toBe('w'); s.setProfile(applyRun(s.profile, { ...woke, date: week }).profile); s.setProfile(buyStep(buyTower(s.profile, 'titan')!, 'globe')!);
    q = playAgain(q, s); expect(q).toMatchObject({ date: week, setup: { seed: 9, mode: 'daily', mutators: ['haste', 'solo'] } }); expect(q.setup.players[0].craft[L]).toBe('0'); expect(q.setup.players[0].craft[TOWER_IDS.indexOf('globe')]).toBe('1'); expect(q.setup.players[0].hand).toContain('titan');
  });
  it('once more, the day: the very same seat, whatever one has bought', () => { const s = rich(), day = '2027-01-01', q = request(s, { mode: 'daily', players: [daySeat(playerSeat(s), day)] }, day); s.setProfile(buyTower(s.profile, 'titan')!); expect(playAgain(q, s)).toEqual(q); });
  it('once more, any other run: another seed, one’s own new seat, and the friends’ as they were', () => { const s = rich(), mate = { ...playerSeat(s), playerId: 'p7', name: 'Bo' }, q = request(s, { players: [playerSeat(s), mate] }); s.setProfile(buyTower(s.profile, 'titan')!); const n = playAgain(q, s).setup; expect(n.seed).not.toBe(9); expect(n.players[0].hand).toContain('titan'); expect(n.players[0].playerId).toBe('local0'); expect(n.players[1]).toEqual(mate); });
});
