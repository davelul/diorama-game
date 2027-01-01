/** An ability on a page, played over and over on a piece of road with three monsters on it, with its real shape and effect (docs/round4/world.md, 5.8). Empty: the page shows the Warden as before. */
import type { Engine } from '@/render/engine';
import type { AbilitySlot, Form, HeroId } from '@/sim/types';
import type { LivePicture } from './show-tower';

export interface AbilityPicture { hero: HeroId; slot: AbilitySlot; form: Form; rank: number; color: number }

export function showAbility(_engine: Engine, _what: AbilityPicture): LivePicture { return { enter() { /* nothing yet */ }, frame() { /* nothing yet */ }, leave() { /* nothing to take along */ } }; }
