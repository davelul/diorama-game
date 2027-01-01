/** Which ability the keys of today cast. Until every ability has a key of its own, q is the one a Warden starts with and r the great one. */
import type { L } from '@/core/i18n';
import { abilityOf, abilityText, type AbilityDef } from './index';
import { SLOTS, type AbilitySlot, type Hero } from '@/sim/types';

/** The first of a b c that this Warden has taken. Read from the ranks, which the host sends along, so a guest finds the same one. */
export const qSlot = (x: Hero): AbilitySlot => SLOTS.find((k) => k !== 'r' && x[`${k}R`] > 0) ?? 'a';
export const qAbility = (x: Hero): AbilityDef => abilityOf(x.hero, qSlot(x));
/** the two in words, with the numbers of the rank they have */
export const qText = (x: Hero): L => abilityText(qAbility(x), x[`${qSlot(x)}R`]);
export const rText = (x: Hero): L => abilityText(rAbility(x), x.rR);
export const rAbility = (x: Pick<Hero, 'hero'>): AbilityDef => abilityOf(x.hero, 'r');
/** seconds until it is ready again; with one in store it is ready now */ export const qWait = (x: Hero): number => { const k = qSlot(x); return k !== 'r' && x[`${k}N`] > 0 ? 0 : k === 'r' ? 0 : x[`${k}Cd`]; };
/** the same as a share of the whole wait, for the dial */ export const qPart = (x: Hero): number => { const k = qSlot(x), m = k === 'r' ? 0 : x[`${k}CdMax`]; return m ? qWait(x) / m : 0; };
