import { describe, expect, it } from 'vitest';
import { CHARMS } from '@/content/charms';
import { cleanCommand } from '@/net/protocol';
import { def } from '@/levels/testbed/def';
import type { Command } from '@/sim/types';

describe('commands from guests', () => {
  it('lose nothing on the way to the host', () => {
    // the type makes this list fail to compile when the sim learns a new command
    const every: { [K in Command['t']]: (Command & { t: K })[] } = {
      select: [{ t: 'select', plot: 1, tower: 'watch' }, { t: 'select', plot: 1, tower: 'watch', branch: 'b' }], build: [{ t: 'build', plot: 0, tower: 'lens' }], upgrade: [{ t: 'upgrade', plot: 2 }, { t: 'upgrade', plot: 2, branch: 'a' }], sell: [{ t: 'sell', plot: 3 }],
      dash: [{ t: 'dash' }], cast: [{ t: 'cast', slot: 'a' }, { t: 'cast', slot: 'b', x: 1.5, z: -2.25 }, { t: 'cast', slot: 'r', x: 0, z: 3 }], rank: [{ t: 'rank', slot: 'c' }, { t: 'rank', slot: 'r', form: 2 }], unrank: [{ t: 'unrank' }], mode: [{ t: 'mode', plot: 1, mode: 2 }], keep: [{ t: 'keep', id: 'whetstone' }], twice: [{ t: 'twice' }], pass: [{ t: 'pass' }], mech: [{ t: 'mech', index: 0 }], lamp: [{ t: 'lamp' }], ready: [{ t: 'ready', on: true }, { t: 'ready', on: false }], charm: Object.keys(CHARMS).map((id) => ({ t: 'charm', id })), reroll: [{ t: 'reroll' }], ping: [{ t: 'ping', x: 1, z: 2, kind: 1 }], speed: [], cheat: [],
    };
    const mechs = def.mechs.length ? def.mechs : [{} as never]; for (const c of Object.values(every).flat()) expect(cleanCommand(JSON.parse(JSON.stringify(c)), { ...def, mechs })).toEqual(c);
  });
  it('are refused when they make no sense or belong to the host', () => {
    for (const c of [{ t: 'cheat', what: 'gold', v: 1e9 }, { t: 'speed', v: 0 }, { t: 'select', plot: 99, tower: 'watch' }, { t: 'build', plot: 0, tower: '__proto__' }, { t: 'charm', id: '<img>' }, { t: 'ping', x: NaN, z: 0, kind: 0 }, { t: 'ping', x: 1e9, z: 0, kind: 0 }, null, 7, []]) expect(cleanCommand(c, def)).toBe(null);
  });
});
