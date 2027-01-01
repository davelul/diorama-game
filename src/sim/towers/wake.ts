/** The great moments of awakened towers: keeps the clock, asks the tower when it is worth it, winds up, strikes. Nobody can wake a tower yet, so the clock stands (towers.md 6). */
import { wakeOf } from '@/content/towers';
import { TOP_LEVEL } from '../types';
import type { TowerX, World } from '../world';
import type { Bench } from './core';

export function wakeStep(_w: World, x: TowerX, _b: Bench): void { x.t.act = 0; }
/** After a change of host only Tower.act has come along: the seconds that are left are reckoned from it. */
export function resumeAct(x: TowerX): void { const t = x.t; x.actCd = t.level >= TOP_LEVEL ? wakeOf(t.type, t.branch).every * (1 - t.act) : 0; }
