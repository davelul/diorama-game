#!/usr/bin/env node
/**
 * Bots play the night swarm in plain Node: who survives, for how long, what kills, what does the work.
 *   node tools/swarm-bot.mjs [--stages meadow,pines|all] [--nights 1,5] [--skills new,fair,good] [--seeds 6 [--from 1]] [--heroes linnea,saga] [--players 1..4]
 *     [--kit start|open|full|<gold>]   what they own: start = the first evening · open = everything unlocked, sewing box empty · full = everything · 1500 = everything found by then and that much gold in the sewing box
 *     [--mode night|endless] [--vows a,b] [--until 900] [--hp 1,2,4  pests that much tougher: how strong is a kit?] [--pool  all figures in one row] [--threads 2] [--json out.json]
 *     tables: (survival, always) [--levels] [--weapons] [--deaths] [--minutes] [--runs] [--abilities  damage by what it came from, minutes 4 to 12: own weapon, others, cast, ult, react]
 *     [--no cast,react,hand]   without the ability, without marks and reactions, without a hand on the own weapon: what is each of them worth?
 *   --solo      every weapon by itself at levels 1, 4, 8 and evolved against the same crowd: damage a second (who falls behind?)
 *   --passives  the same strength test for passives, relics and boons: how much more a middling board does with one of them
 *   --bench     how long a step takes (450 pests, four figures; one with 300; and four of those who came last, with everything of their own)
 *   --life [--skill fair] [--runs 60] [--from 1,2]   one player's first evenings (or several players', a thread each): runs, gold, sewing box, errands, what opens when
 */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url'; import { bundle } from './run-ts.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), a = process.argv.slice(2), defs = {}, at = a.indexOf('--stages'), want = at < 0 ? ['meadow'] : a[at + 1] === 'all' ? null : a[at + 1].split(',');
for (const id of ['meadow', 'pines', 'fells', 'dunes', 'cinders', 'attic']) { const f = path.join(root, 'src/swarm/stages', id, 'def.ts'); if ((want && !want.includes(id)) || !fs.existsSync(f)) continue; try { defs[id] = await bundle(f, `swarm-${id}`); } catch (e) { console.error(`${id}/def.ts does not build: ${String(e).slice(0, 200)}`); } }
process.env.VITRINE_STAGES = JSON.stringify(defs); const file = await bundle(path.join(root, 'tools/swarm-bot/main.ts')); process.argv.splice(1, process.argv.length - 1, file, ...a); await import(pathToFileURL(file).href);
