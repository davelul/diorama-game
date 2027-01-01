/** What can be done to a monster beside hurting it: held, lifted, brought down, lured, blinded, put back, hunted. Everybody goes through here; nobody sets slowT or kb to get the same effect. For now most of it is refused, and the rest is what the world could do before (heroes.md 2.2). */
import { EF, type Mob, type World } from './world';

/** Seconds it will hold, 0 = refused. `boss`: what a boss gets in place of it, a pace and for how long. */
export function root(w: World, m: Mob, dur: number, _boss?: { mul: number; dur: number }): number { return w.stun(m, Math.min(dur, 1.5), 'stun'); }
/** Thrown up in an arc; lands with damage. */
export function lift(_w: World, _m: Mob, _dur: number, _dmg: number, _r: number): boolean { return false; }
/** A flyer close to the ground, where everybody reaches it. pace: how fast it goes on. */
export function bringDown(_w: World, _m: Mob, _dur: number, _pace = 0.4): boolean { return false; }
/** Leaves the road for this point, and walks back afterwards. */
export function lure(_w: World, _m: Mob, _x: number, _z: number, _dur: number): boolean { return false; }
/** Cannot throw, jam, steal, heal, shield, call or dig. */
export function blind(_w: World, _m: Mob, _dur: number): void { /* heroes.md 2.2 */ }
/** Back along its road. Returns how far it was really moved. share: of the distance, for bosses and for heavy ones. */
export function putBack(w: World, m: Mob, dist: number, _share?: { boss?: number; heavy?: number }): number { const was = m.kb; w.knock(m, dist); return m.kb - was; }
/** Takes more from everybody, by k, in the name of `by`, and is always seen. */
export function hunt(_w: World, _m: Mob, _by: number, _k: number, _dur: number): void { /* heroes.md 2.2 */ }
/** One number for everything that makes a monster take more. Nobody else multiplies damage for a state of the monster. */
export function taken(w: World, m: Mob): number { return m.brittleT > w.time ? 1 + m.brittle : 1; }
/** Called by enemies.ts before its own thinking: the speed to walk at, or null when the state moves it itself (lifted, lured, down). */
export function stepStates(_w: World, _m: Mob, speed: number): number | null { return speed; }
/** May it throw, jam, steal, heal, dig, call, hold a door? By what updateMobs has written about it in this tick or the last. */
export function isFree(m: Mob): boolean { return !(m.e.flags & (EF.BLINDED | EF.TOAD)) && m.e.held !== 2; }
/** In the air by nature or by a throw: whoever hunts only the air may take it. */
export function inAir(w: World, m: Mob): boolean { return w.isAir(m); }
