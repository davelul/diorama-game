/** Pest specimens: lazily sculpted, cached for the lifetime of the page. */
import type { EnemyId } from '@/sim/types';
import type { PestModel } from './types';
import { ant, beetle, silverfish } from './models/crawlers';

const FACT: Partial<Record<EnemyId, () => PestModel>> = { silverfish, beetle, ant };
const cache = new Map<EnemyId, PestModel>();
export function pestModel(t: EnemyId): PestModel { let m = cache.get(t); if (!m) { m = (FACT[t] ?? beetle)(); if (!FACT[t]) m = { ...m, type: t }; cache.set(t, m); } return m; }
