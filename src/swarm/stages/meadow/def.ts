/** The Meadow. STAND-IN by the lead; owned by `arenaA`. */
import { fbm2 } from '@/core/math';
import { gridHeight } from '@/levels/helpers';
import { stageLand, type StageDef } from '../types';
const H = 56, height = gridHeight((x, z) => 1.2 + fbm2(x * 0.04, z * 0.04, 3) * 1.4, H, H, 0.4);
export const stage: StageDef = {
  id: 'meadow', index: 1, name: { en: 'The Meadow', no: 'Enga' }, place: { en: 'Night 1 — by the sea, Midsummer', no: 'Natt 1 — ved sjøen, sankthans' }, blurb: { en: 'The hay is in. Everything else is out.', no: 'Høyet er i hus. Alt annet er ute.' },
  land: stageLand('meadow', { bounds: { type: 'rect', hx: H, hz: H, r: 8 }, height, waterY: null, colliders: [] }),
  spawn: { x: 0, z: 0 },
  shrines: [{ kind: 'lamp', x: -30, z: -28 }, { kind: 'lamp', x: 32, z: -20 }, { kind: 'lamp', x: 24, z: 34 }, { kind: 'lamp', x: -34, z: 26 }, { kind: 'cursed', x: 2, z: -42 }, { kind: 'scales', x: 42, z: 8 }, { kind: 'fountain', x: -44, z: -2 }, { kind: 'stall', x: 4, z: 40 }],
  crates: { kind: 'milkcan', spots: Array.from({ length: 48 }, (_, i): [number, number] => [Math.sin(i * 2.4) * (12 + (i * 37) % 40), Math.cos(i * 2.4) * (12 + (i * 37) % 40)]) },
  trick: { id: 'hay', name: { en: 'Rolling hay', no: 'Rullende høy' }, desc: { en: 'A bale comes loose and takes whatever is in its way.', no: 'En ball løsner og tar det som står i veien.' }, every: 75, warn: 1.6, dur: 3, effect: { kind: 'lane', r: 2, len: 40, n: 2, dmg: 60, push: 6 } },
};
