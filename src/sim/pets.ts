/** Where the companions walk: Glo and Grim. Pure, and the same on both sides of the line, so a guest's own companion is at his heel without a delay. */
import type { Ground } from './landing';
import type { Hero, MoveInput } from './types';

const WITH: readonly string[] = ['embla', 'ylva'];
/** One tick, after the hero's own. Changes nothing but petX, petZ and petDir. Whoever has no companion is left alone: those three would change with every step and be sent for nothing. For now the two that have one keep it at their heel (heroes.md 2.4). */
export function petStep(h: Hero, _input: MoveInput | undefined, _dt: number, _g: Ground): void { if (!WITH.includes(h.hero)) return; h.petX = h.x; h.petZ = h.z; h.petDir = h.dir; }
