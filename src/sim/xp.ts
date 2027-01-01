/** What the team learns in a run: levels, and from them points for the abilities. For now nobody learns anything: everybody begins with the abilities there are, at rank 2, and keeps them (growth.md 2). */
import { HERO_SIM } from './heroes';
import { SLOTS, type AbilitySlot, type Form } from './types';
import type { WavePlan } from './waves';
import type { HeroX, Mob, World } from './world';

/** Coins on the side that may be handed out in a wave, for the whole team. */
export const EXTRA = 25;
/** A wave begins: what each of its monsters is worth. */
export function waveStart(w: World, _plan: WavePlan): void { w.extraLeft = EXTRA; }
/** planned: it stood in the plan of the wave. */
export function born(_w: World, _m: Mob, _planned: boolean): void { /* growth.md 2.2 */ }
export function felled(_w: World, _m: Mob): void { /* growth.md 2.2 */ }
/** It has come to the Hearth, or got home with the loot. */
export function lost(_w: World, _m: Mob): void { /* growth.md 2.2 */ }
export function waveDone(_w: World): void { /* growth.md 2.2 */ }
/** Charge for the great ability of everybody, for something well done. */
export function boon(_w: World, _why: 'clean' | 'rung' | 'crowned' | 'boss'): void { /* growth.md 2.5 */ }
/** What a Warden can do from the start: every ability that has a function, at rank 2, in no particular form. */
export function startRanks(_w: World, x: HeroX): void { const S = HERO_SIM[x.h.hero].cast; for (const k of SLOTS) { x.h[`${k}R`] = S[k] ? 2 : 0; x.h[`${k}F`] = 0; } }
export function addRank(_w: World, _x: HeroX, _slot: AbilitySlot, _form?: Form): void { /* growth.md 2.3 */ }
/** All points back (star crown4). */
export function takeBack(_w: World, _x: HeroX): void { /* growth.md 2.3 */ }
