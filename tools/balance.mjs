#!/usr/bin/env node
/**
 * Balance bench: bots play whole runs in parallel worker threads; prints win rate, stars, lamp, gold, damage shares.
 *   node tools/balance.mjs [--levels 1-12 | cove,mill] [--diff calm,proper,infestation] [--bots competent,mediocre] [--seeds 8]
 *     [--heroes linnea,tinn] [--players 1..4] [--mode campaign|endless] [--perks auto|none|all] [--mut haste,solo]
 *     [--only watch,pins|none] [--ban leyden] [--fav lens:5]   restrict or bias what the bots build     [--alltowers]
 *     [--waves] [--towers] [--hero] [--charms]   extra tables    [--noearly]   [--threads 3]   [--json out.json]
 * Uses src/levels/<id>/def.ts where it exists (marked *), a stand-in layout otherwise; --standin forces stand-ins.
 */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url'; import { bundle } from './run-ts.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'); const a = process.argv.slice(2); const defs = {};
if (!a.includes('--standin')) for (const id of fs.readdirSync(path.join(root, 'src/levels'))) { const f = path.join(root, 'src/levels', id, 'def.ts'); if (id !== 'testbed' && fs.existsSync(f)) { try { defs[id] = await bundle(f, id); } catch (e) { console.error(`${id}/def.ts does not build, using the stand-in: ${String(e).slice(0, 200)}`); } } }
process.env.VITRINE_DEFS = JSON.stringify(defs); const file = await bundle(path.join(root, 'tools/balance/bench.ts')); process.argv.splice(1, process.argv.length - 1, file, ...a); await import(pathToFileURL(file).href);
