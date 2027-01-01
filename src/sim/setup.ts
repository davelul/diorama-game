/** What a player brings to the table, as the simulation reads it. Pure: the game, the room, tests, tools and labs make and read seats here and nowhere else. */
import { TALENTS } from '@/content/heroes';
import { CRAFT0, signOf, towersBuilt } from '@/content/towers';
import type { GameState, Hero, HeroId, PlayerSetup, PlotState, RunSetup, TowerId } from './types';

export { CRAFT0, signOf };
/** A seat with nothing special about it. An empty hand means everything that is built. */
export const player = (p: Partial<PlayerSetup> = {}): PlayerSetup => ({ playerId: 'p0', name: 'P0', hero: 'linnea', color: 0, perks: [], hand: [], craft: CRAFT0, talents: [], outfit: 0, mastery: 1, ...p });
/** The hand that counts in a run. Hero.hand is made from it when a seat is taken, and nowhere else. */
export const handOf = (setup: RunSetup, slot: number): TowerId[] => { const own = setup.players[slot]?.hand ?? []; return own.length ? own : [...(setup.unlockedTowers ?? towersBuilt())]; };
/** What counts of somebody's seat when they carry on with the figure of another who has left: hand, steps and stars as they are, of the talents those this Warden can have. Clothes and mastery were earned with their own. */
export const seatFor = (p: PlayerSetup, hero: HeroId): PlayerSetup => (p.hero === hero ? p : { ...p, hero, talents: p.talents.filter((id) => !TALENTS[id]?.hero || TALENTS[id].hero === hero), outfit: 0, mastery: 1 });
/** A Warden who has only just sat down: everything that is not said is at rest. For the simulation, and for pictures, labs and tests that need one without a run. */
export const blankHero = (o: Partial<Hero> = {}): Hero => ({
  id: 0, playerId: 'p0', name: 'P0', hero: 'linnea', color: 0, x: 0, z: 0, px: 0, pz: 0, dir: 0, pdir: 0, aim: 0, moving: 0, state: 'alive', shotT: -9, shotPeriod: 0.6, targetId: 0, range: 10, dashT: 0, dashCd: 0, dashCdMax: 2.4,
  aCd: 0, aCdMax: 10, bCd: 0, bCdMax: 10, cCd: 0, cCdMax: 10, aN: 0, bN: 0, cN: 0, aR: 0, bR: 0, cR: 0, rR: 0, aF: 0, bF: 0, cF: 0, rF: 0, rCharge: 0, hold: 0, points: 0, again: 0, againT: 0, againX: 0, againZ: 0, flags: 0, charms: [], nearPlot: -1, nearMech: -1, nearLamp: false, pourP: 0,
  kills: 0, damage: 0, coins: 0, built: 0, freed: 0, oil: 0, speed: 6, dashDir: 0, dashV: 0, stillT: 0, rerolls: 0, step: 0, over: false, dashD: 4.4, dashN: 1, petX: 0, petZ: 0, petDir: 0, petS: 0, petEl: 0, hand: 0, craft: CRAFT0, buy: 0, since: 0, ready: 0, free0: false, twice: false, kept: '', woke: '', ...o,
});
export const blankPlot = (o: Partial<PlotState> = {}): PlotState => ({ want: '', branch: '', up: false, poured: 0, cost: 0, by: -1, ...o });
export const blankStats = (): GameState['stats'] => ({ kills: 0, leaked: 0, built: 0, time: 0, byType: {}, perfect: 0, lampDmg: 0, lampBy: {}, bosses: 0, elites: 0, sold: 0, early: 0, mechs: 0, spent: 0, stolen: 0, freed: 0, oil: 0, reactions: 0, reactKinds: 0, react: [0, 0, 0, 0, 0, 0], reactDmg: 0, kegs: 0, chests: 0 });
