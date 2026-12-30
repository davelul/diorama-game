#!/usr/bin/env node
/**
 * Balance bench: bots play whole runs in parallel worker threads; prints win rate, stars, lamp, gold, damage shares.
 *   node tools/balance.mjs [--levels 1-12 | cove,mill] [--diff calm,proper,infestation] [--bots competent,mediocre,passive] [--seeds 8 [--from 1]]
 *     [--heroes linnea,tinn] [--players 1..4] [--mode campaign|endless] [--perks auto|none|all] [--mut haste,solo]
 *     [--only watch,pins|none] [--ban leyden] [--fav lens:5]   restrict or bias what the bots build     [--alltowers]
 *     [--lamp 0]  how keen the bots are on the Lamp's steps   [--value charms|perks|id,id [--tune 1.5]]  what single upgrades are worth: the same runs with and without (points, wins, coins); also towers, ban, lamp, or `one` = exactly one of each tower, early
 *     [--mechs]  what the mechanism of each diorama is worth: times used, damage, stun, slowness, push, and win rate against the same evenings without it    [--no-mech]  every run without
 *     [--mechs --mech-try numbers.json]  the same with other numbers: { "temple": { "name of the try": { "sluice": { "cd": 20, "effect": { "push": 6 } } } } }
 *     [--plots better|worse]  build on that half of the plots only    [--shift -1]  the towers of an earlier (or later) place in the cabinet
 *     [--waves] [--towers] [--hero] [--charms]   extra tables    [--noearly]   [--threads 3]   [--json out.json]
 *     [--pick charms|general|evo|perks|id,id [--seeds 2] [--heroes linnea]]  how much stronger one upgrade makes a halfway board, in percent (quiet; money not included)
 *     [--pick towers | +lens4b,+watch3]  strength of one more tower, and per 100 coins    [--traffic]  the same split by kind of traffic
 *     [--range [--gold 1800]]  firing range: strength of every tower at equal cost
 *     [--lint]  how much of every road and air route heroes and towers can reach on the real layouts
 *     [--fit [--target 0.8] [--write]]  finds the pest health at which the competent bot wins that often (default: 95 % on the first diorama, 92, 90, then 88 %, averaged with 50 % for the mediocre bot); --write stores it as `tune` in src/content/rosters.ts
 * Uses src/levels/<id>/def.ts where it exists (marked *), a stand-in layout otherwise; --standin forces stand-ins.
 */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url'; import { bundle } from './run-ts.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'); const a = process.argv.slice(2); const defs = {};
if (!a.includes('--standin')) for (const id of fs.readdirSync(path.join(root, 'src/levels'))) { const f = path.join(root, 'src/levels', id, 'def.ts'); if (id !== 'testbed' && fs.existsSync(f)) { try { defs[id] = await bundle(f, id); } catch (e) { console.error(`${id}/def.ts does not build, using the stand-in: ${String(e).slice(0, 200)}`); } } }
process.env.VITRINE_DEFS = JSON.stringify(defs); const fitFile = path.join(root, `node_modules/.vitrine-fit-${process.pid}.json`); process.env.VITRINE_FIT = fitFile;
if (a.includes('--write')) process.on('exit', () => { if (!fs.existsSync(fitFile)) return; const fit = JSON.parse(fs.readFileSync(fitFile, 'utf8')); fs.rmSync(fitFile); const p = path.join(root, 'src/content/rosters.ts'); let s = fs.readFileSync(p, 'utf8'); for (const id in fit) s = s.replace(new RegExp(`(  ${id}: \\{[^\\n]*?tune: )[\\d.]+`), `$1${fit[id]}`); fs.writeFileSync(p, s); console.log('tune written to src/content/rosters.ts'); });
 const file = await bundle(path.join(root, 'tools/balance/bench.ts')); process.argv.splice(1, process.argv.length - 1, file, ...a); await import(pathToFileURL(file).href);
