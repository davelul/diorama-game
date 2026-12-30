#!/usr/bin/env node
/** How strong is every weapon of Night Swarm, in which stance, against how many?
 *    node tools/swarm-arms.mjs [table] [--w longbow,globe] [--l 1,4,8,e] [--sec 20]   damage per second in crowds of the hour, best stance, share of the crowd touched, one tough pest alone
 *    node tools/swarm-arms.mjs passives [--w …]     what each passive at level 5 adds to each evolved weapon
 *    node tools/swarm-arms.mjs alone [--night 1] [--with longbow]   real nights with a single weapon that grows by the clock: how much harm one takes, how many fall
 *    node tools/swarm-arms.mjs builds [--night 6]   ten builds with their curiosities, without them, and bare
 *    node tools/swarm-arms.mjs cost                 milliseconds per step of all arms, one and four figures with six evolved weapons each, 450 foes */
import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url'; import { bundle } from './run-ts.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)); await import(pathToFileURL(await bundle(path.join(here, 'swarm-arms/bench.ts'))).href);
