/** Every specimen must sculpt, pose to finite numbers in every state, and stay inside its triangle budget. */
import { writeFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { ENEMIES } from '@/content/enemies';
import { ENEMY_IDS, type EnemyAct } from '@/sim/types';
import { pestModel } from '@/view/pests';
import { Rig } from '@/view/pests/rig';
import { PestView } from '@/view/pests/types';

const tris = (g?: { index: { count: number } | null }): number => (g?.index?.count ?? 0) / 3;
const BUDGET = { play: { common: 5000, boss: 40000 }, fine: { common: 26000, boss: 105000 } };
describe('pests', () => {
  const rows: string[] = [];
  for (const t of ENEMY_IDS) test(t, () => {
    const t0 = performance.now(), m = pestModel(t), ms = performance.now() - t0; const sum = (q: typeof m): number => tris(q.body) + tris(q.fur) + tris(q.wing); const n = sum(m), fine = pestModel(t, 'fine'); expect(fine.bones).toBe(m.bones); rows.push(`${t.padEnd(11)} ${String(n).padStart(6)} = body ${tris(m.body)} + fur ${tris(m.fur)} + wing ${tris(m.wing)}   bones ${m.bones}   ${Math.round(ms)} ms   fine ${sum(fine)}`);
    for (const g of [m.body, m.fur, m.wing]) if (g) { const a = g.attributes.position.array as Float32Array; expect(a.every(Number.isFinite)).toBe(true); const b = g.attributes.aBone.array as Uint8Array; for (let i = 0; i < b.length; i += 4) { if (b[i] >= m.bones || (b[i + 2] > 0 && b[i + 1] >= m.bones)) throw new Error(`${t}: vertex on missing bone ${b[i]}/${b[i + 1]}`); } }
    const r = new Rig(), M = new Float32Array(m.bones * 12), env = { ground: (x: number, z: number) => Math.sin(x) * 0.2 + z * 0.05, time: 0 };
    const acts: EnemyAct[] = ['', 'windup', 'charge', 'spit', 'summon', 'eat', 'sweep', 'gust', 'dim', 'dive', 'curl', 'roar', 'steal'];
    for (const act of acts) for (const k of [0, 0.4, 1]) for (const dead of [-1, 0.2, 5]) { const v = new PestView(); Object.assign(v, { type: t, model: m, act, actW: act ? k : 0, actP: k, curl: k, burrow: k, sleep: k, stun: k, attack: k, hit: k, run: k, walk: 3 * k, clock: 5, dt: 1 / 60, age: 1, death: dead, seed: 0.3, speed: 2, turn: 1, x: 3, z: 2, y: 0.3 }); for (let i = 0; i < 3; i++) { m.pose(r.at(M, 0), v, env); v.fresh = false; if (!M.every(Number.isFinite)) throw new Error(`${t}: act ${act} k ${k} dead ${dead} is not finite`); } }
    const kind = ENEMIES[t].boss ? 'boss' : 'common'; if (!process.env.PEST_TRIS) { expect(n).toBeLessThanOrEqual(BUDGET.play[kind]); expect(sum(fine)).toBeLessThanOrEqual(BUDGET.fine[kind]); }
  });
  test('table', () => { if (process.env.PEST_TRIS) writeFileSync(process.env.PEST_TRIS, rows.join('\n')); });
});
