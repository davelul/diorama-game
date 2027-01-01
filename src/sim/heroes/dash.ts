/** How a Warden dashes. Everybody the same for now: one dash, as far and as often as ever (heroes.md 2.8). */
import { DASH } from '@/content/heroes';
import type { HeroId } from '../types';
import type { HeroX } from '../world';

export function dashOf(_hero: HeroId, _talents: ReadonlySet<string> | readonly string[]): { dist: number; cd: number; n: number; over: boolean } { return { dist: DASH.dist, cd: DASH.cd, n: 1, over: false }; }
/** Writes what startDash and the guest's prediction read. HeroMods.dash already has the cards. */
export function setDash(x: HeroX): void { const d = dashOf(x.h.hero, x.talents); x.h.dashD = d.dist; x.h.dashN = d.n; x.h.dashCdMax = x.m.dash; }
