/**
 * Where the companions are: Glo in the air, Grim at her heel. Pure, and the same on both sides of the line: the host calls it once a tick after the Warden's own step, and a guest calls it again for every step the host has not seen yet, so that one's own dragon leaves the moment one points.
 * It knows what a guest knows, and nothing else: the Warden, the hand, the time. Where they go after a monster, carry one or hold one, the host alone decides (heroes/embla.ts, heroes/ylva.ts), and here they stay where they are.
 */
import { ABILITIES } from '@/content/heroes';
import { GLO } from '@/content/heroes/embla';
import { lerpAngle } from '@/core/math';
import type { Ground } from './landing';
import { TICK, type AbilitySlot, type Hero, type HeroId, type MoveInput } from './types';

/** Hero.petS */
export const PET = { home: 0, attacks: 1, carries: 2, holds: 3, swallows: 4, ridden: 5 } as const;
/** So near her shoulder it sits on it, and goes along however fast she is. */
const ON = 0.06;
/** Grim's place, to her left and a little behind; how fast he makes up for what he is behind (a share of it in a second, and u a second at most); so far away he does not walk, he is simply there again */
const HEEL = { left: 0.85, back: 0.3, share: 8, most: 14, lost: 18 } as const;
/** What goes over the wire is rounded, and whoever has a hand is on that grid to begin with (as in move.ts). The numbers are those of the table `heroes` in net/schema.ts. */
const GRID = 64, TURN = 4096, TAU = Math.PI * 2, on = (v: number): number => Math.round(v * GRID) / GRID;
function turnOn(a: number): number { let q = Math.round((a / TAU) * TURN) % TURN; if (q < 0) q += TURN; return ((q > TURN / 2 ? q - TURN : q) * TAU) / TURN; }

/** A step of at most `d` toward this place, and it looks where it goes. True when it is there. */
export function flyTo(h: Hero, x: number, z: number, d: number): boolean {
  const dx = x - h.petX, dz = z - h.petZ, l = Math.sqrt(dx * dx + dz * dz); if (l > 0.02) h.petDir = Math.atan2(dx, dz); if (l <= d) { h.petX = x; h.petZ = z; return true; } h.petX += (dx * d) / l; h.petZ += (dz * d) / l; return false;
}
const at = (h: Hero, x: number, z: number): boolean => (h.petX - x) ** 2 + (h.petZ - z) ** 2 < ON * ON;
/** Glo. To the hand's point and not past its leash, which is as long as the weapon reaches; home when the button is up; and while the breath is being aimed it stays where it is, for it is the tip of the cone. */
function glo(h: Hero, i: MoveInput | undefined, dt: number): void {
  const go = i?.atk === 2 && i.hold !== 2, sits = h.petS === PET.ridden || h.petS <= PET.attacks && !go && (at(h, h.px, h.pz) || at(h, h.x, h.z)); if (sits) { h.petX = h.x; h.petZ = h.z; h.petDir = h.dir; return; }
  if (h.petS > PET.attacks || i?.hold === 2) return;
  if (go) { const far = on(h.range) /* as it arrives */, a = i!.aim ?? h.aim, d = Math.min(far, i!.dist ?? far); flyTo(h, h.x + Math.sin(a) * d, h.z + Math.cos(a) * d, GLO.speed * dt); return; }
  if (h.petS === PET.attacks && i?.atk !== 1) return;   // it has found somebody by itself: the host flies it there
  if (flyTo(h, h.x, h.z, GLO.speed * dt)) h.petDir = h.dir;
}
/** Grim, as long as he has nobody between his teeth. */
function grim(h: Hero, dt: number): void {
  if (h.petS !== PET.home) return; const s = Math.sin(h.dir), c = Math.cos(h.dir), x = h.x + c * HEEL.left - s * HEEL.back, z = h.z - s * HEEL.left - c * HEEL.back, dx = x - h.petX, dz = z - h.petZ, l = Math.sqrt(dx * dx + dz * dz);
  if (l > HEEL.lost) { h.petX = x; h.petZ = z; h.petDir = h.dir; return; } const d = l * Math.min(1, dt * HEEL.share), v = Math.min(d, HEEL.most * dt); if (l > 1e-4) { h.petX += (dx * v) / l; h.petZ += (dz * v) / l; }
  h.petDir = lerpAngle(h.petDir, v > dt ? Math.atan2(dx, dz) : h.dir, Math.min(1, dt * 12));
}
/** One tick, after the Warden's own. Changes nothing but petX, petZ and petDir. Whoever has no companion is left alone: those three would change with every step and be sent for nothing. */
export function petStep(h: Hero, input: MoveInput | undefined, dt: number, _g: Ground): void {
  if (h.state !== 'alive') return; if (h.hero === 'embla') glo(h, input, dt); else if (h.hero === 'ylva') grim(h, dt); else return;
  if (input?.atk !== undefined) { h.petX = on(h.petX); h.petZ = on(h.petZ); h.petDir = turnOn(h.petDir); }
}

/**
 * What a cast keeps them busy with, as far as a guest can know it by himself: in this state (Hero.petS), and for so many steps, the one of the cast among them. 0 = until the host says what comes of it, for nobody else knows whom they get hold of.
 * For the guest's own reckoning (net/predict.ts): they stop in the very step of the cast, and start again in the one in which they do on the host. null = they go on with what they were doing.
 */
export function busyWith(hero: HeroId, slot: AbilitySlot, rank: number, talents: ReadonlySet<string>): { s: number; n: number } | null {
  const steps = (sec: number): number => Math.round(sec / TICK); if (hero === 'ylva') return slot === 'b' || slot === 'a' && talents.has('ylva8b') ? { s: PET.attacks, n: 0 } : null; if (hero !== 'embla' || rank <= 0) return null;
  return slot === 'a' ? { s: PET.carries, n: 0 } : slot === 'b' ? { s: PET.holds, n: steps(ABILITIES.breath.n.sweep[rank - 1]) * (talents.has('embla16a') ? 2 : 1) } : slot === 'c' ? { s: PET.swallows, n: steps(GLO.gulp) } : null;
}
