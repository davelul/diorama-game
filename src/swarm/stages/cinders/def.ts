/** The Cinders: a night below the old smithy. Numbers only; the picture is in art.ts. */
import { stageLand, type StageDef } from '../types';
import { BOUNDS, COLLIDERS, PLACES as P, SPAWN, VENTS, creekAt, height } from './land';

const at = <K extends string>(kind: K, p: readonly [number, number]): { kind: K; x: number; z: number } => ({ kind, x: p[0], z: p[1] });
export const stage: StageDef = {
  id: 'cinders', index: 5, name: { en: 'The Cinders', no: 'Askeheia' },
  place: { en: 'Fig. V — below the smithy, after the fire', no: 'Fig. V — nedenfor smia, etter brannen' },
  blurb: { en: 'The smith has left. The work has not been told. Follow the cold ground, use the bridges, and do not trust anything that breathes in before you do.', no: 'Smeden har gått. Arbeidet har ikke fått beskjed. Hold deg på den kalde bakken, bruk broene, og stol ikke på noe som trekker pusten før du gjør det.' },
  land: stageLand('cinders', { bounds: BOUNDS, height, waterY: null, colliders: COLLIDERS }),
  spawn: SPAWN,
  shrines: [at('lamp', P.anvil), at('lamp', P.slag), at('lamp', P.chain), at('lamp', P.columns), at('lamp', P.bellows), at('cursed', P.crucible), at('cursed', P.graves), at('scales', P.scales), at('fountain', P.quench), at('fountain', P.trough), at('stall', P.stall), at('secret', P.pond)],
  crates: { kind: 'slagpot', spots: [
    [-24.3, -52.9], [7, -48.3], [21.4, -48.2], [40.8, -47.7], [-5.4, -46], [-39.3, -45.3], [-50.5, -42.1], [51.7, -41.8], [-15.8, -41.7], [11.1, -35.6],
    [43.2, -33.7], [-8.5, -33.2], [31, -31.6], [-22.8, -31.3], [-34.3, -28.8], [20.3, -28.3], [-45.6, -24.5], [38.6, -21.2], [-13.8, -17.8], [25.4, -17.8],
    [6.3, -16], [-27.9, -13.6], [47.5, -11.2], [-45.9, -9.4], [19.9, -3.5], [30.7, -0.8], [-10, -0.3], [-40.7, 1.4], [45.8, 1.6], [37.4, 10.1],
    [-53, 11.3], [3.4, 12.3], [-26.5, 12.3], [19.9, 14.7], [-16.8, 17.8], [44.3, 19.5], [29.1, 21.7], [-5.9, 22.4], [-42.3, 24.2], [-27.2, 24.6],
    [6.2, 24.8], [17.9, 25.6], [-11.7, 31.8], [45.6, 33.2], [-52.3, 33.7], [-31.4, 35], [6.8, 40.4], [24.7, 41.5], [41.6, 44], [-42.8, 44.9],
    [-22.2, 47.2], [53.2, 49.1], [7.5, 51.8], [-4.7, 53.3],
  ] },
  trick: { id: 'geyser', name: { en: 'The bellows', no: 'Blåsebelgen' }, desc: { en: 'Twelve holes in the ground share one pair of lungs. When the first lets go, the next ones have already made up their minds.', no: 'Tolv hull i bakken deler ett par lunger. Når det første slipper, har de neste alt bestemt seg.' }, every: 50, warn: 1.5, dur: 5, effect: { kind: 'zone', r: 3.2, n: 6, dmg: 55, stun: 0.6, at: VENTS } },
  creek: { at: creekAt, slow: 0.55, dps: 6 },
  camera: { yaw: 0, pitch: 56, dist: 48 },
};
