import type { L } from '@/core/i18n';
import type { ArtBuilder as LevelArtBuilder, ArtContext, LevelArt, LevelDef } from '@/levels/types';
import type { LevelId } from '@/sim/types';
import type { ShrineKind, StageId, SwarmEvent } from '../types';

/** An arena: one large diorama (about 110 × 110 units) without a road to guard. Pure data, no three.js values. */
export interface StageDef {
  id: StageId; index: number /* 1..6 */; name: L; place: L; blurb: L;
  /** What the kits of the tower game need (terrain, grass, plinth, water): height, bounds, colliders, blocked, waterY. `paths` are only painted trails here. Made with `stageLand`. */
  land: LevelDef;
  /** where the figures start */ spawn: { x: number; z: number };
  /** places worth walking to: 4–6 lamps, 1–2 cursed, 1 scales, 1–2 fountains, 1 stall, 1 secret; well apart, and never where they start */ shrines: { kind: ShrineKind; x: number; z: number }[];
  /** where jars, lanterns or whatever breaks may stand (40–60 places; the rules use some at a time), and what they are here */ crates: { kind: string; spots: [number, number][] };
  /** The arena's own trick: something that happens by itself every `every` seconds, announced `warn` seconds ahead, lasting `dur`. It can hurt figures AND foes: a clever player uses it. `effect` is read by the rules (sim/tricks.ts). */
  trick: { id: string; name: L; desc: L; every: number; warn: number; dur: number; effect: { kind: 'zone' | 'lane' | 'wind' | 'dark'; r: number; len?: number; n: number /* how many at once */; dmg?: number; slow?: number; push?: number; stun?: number; /** heading of lanes, 0 = +Z (down the picture): hay rolls downhill. Missing = any */ dir?: number; /** fixed places it comes from (a bell, a geyser); missing = near the figures */ at?: [number, number][]; /** a closed line (points about 1 u apart) something of length `len` runs along once per `dur`: its head stands at (t / dur) * (length of the line + len). The toy train */ path?: [number, number][] } };
  /** Ground that is no obstacle but costs something to stand in (lava creeks). `at`: 0 or less = dry, 1 = deep; bridges count as dry. `slow` = speed multiplier, `dps` = damage per second to figures; pests catch fire. Flyers ignore it. */
  creek?: { at(x: number, z: number): number; slow: number; dps: number };
  camera?: { yaw?: number; pitch?: number; dist?: number };
}
/** What an arena's art gives back: like a diorama's, and it hears what the arena does. The view calls `onEvent` for 'tell', 'arena', 'warn', 'phase' and 'shrine' (others are ignored): the art rolls the bales, swings the bell … `now` = the run's clock. */
export interface StageArt extends LevelArt { onEvent?(e: SwarmEvent, now: number): void }
export type ArtBuilder = (ctx: ArtContext) => StageArt | Promise<StageArt>;
export type { LevelArtBuilder };
/** Rules of thumb for the ground: gentle (no cliffs inside the playable part), colliders round or short boxes with 3 u and more between them, nothing concave that could catch a crowd. */
export function stageLand(id: StageId, o: Pick<LevelDef, 'bounds' | 'height' | 'waterY' | 'colliders'> & Partial<Pick<LevelDef, 'blocked' | 'paths'>>): LevelDef {
  return { id: `swarm-${id}` as LevelId, index: 0, name: { en: id, no: id }, place: { en: '', no: '' }, blurb: { en: '', no: '' }, paths: [], airPaths: [], plots: [], lamp: { x: 0, z: 0, y: -50 }, spawn: { x: 0, z: 0 }, mechs: [], roster: { intro: [], miniboss: { enemy: 'stag', wave: 1 }, boss: { enemy: 'spider' }, threat: 1 }, waveCount: 1, startGold: 0, camera: { yaw: 0, pitch: 54, dist: 46 }, ...o };
}
