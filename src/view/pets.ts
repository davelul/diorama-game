/** The companions, Glo and Grim (view/companions): one instanced mesh for each of the two, in both games (docs/round4/heroes.md, 3.8 and 3.9). Where they are stands in the Warden: petX, petZ, petDir, petS. Nothing is drawn yet. */
import type { SwarmCtx, SwarmSystem } from '@/swarm/view/types';
import type { ViewCtx, ViewSystem } from './types';

export function createPets(_ctx: ViewCtx): ViewSystem { return { update() { /* nobody has one yet */ } }; }
/** The same in the night. */
export function createNightPets(_ctx: SwarmCtx): SwarmSystem { return { update() { /* nobody has one yet */ } }; }
