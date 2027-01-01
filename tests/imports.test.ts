/** Who may know whom. The rules run on a machine without a screen, and the two games share a few files and no more: both hold only as long as nobody imports the convenient thing. */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = resolve(__dirname, '../src'), at = (p: string): string => relative(SRC, p).replaceAll('\\', '/');
const walk = (dir: string): string[] => readdirSync(dir).flatMap((n) => { const p = join(dir, n); return statSync(p).isDirectory() ? walk(p) : /\.ts$/.test(n) ? [p] : []; });
/** every module a file names: `import … from`, `export … from`, `import '…'`, `import('…')`; types as well, since a type that is borrowed today is a value tomorrow. Our own come back as paths under src, others as they are written */
const names = (file: string): string[] => { const code = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, ''); return [...code.matchAll(/\b(?:from|import)\s*\(?\s*'([^'\n]+)'/g)].map((m) => m[1]).map((m) => (m.startsWith('@/') ? m.slice(2) : m.startsWith('.') ? at(resolve(dirname(file), m)) : m)); };
const all = (...dirs: string[]): [string, string[]][] => dirs.flatMap((d) => walk(join(SRC, d))).map((f) => [at(f), names(f)]);
const wrong = (list: [string, string[]][], bad: (m: string) => boolean): string[] => list.flatMap(([f, ms]) => ms.filter(bad).map((m) => `${f} imports ${m}`));

describe('who may know whom', () => {
  it('finds the imports at all', () => { const one = all('sim').find(([f]) => f === 'sim/aim.ts')!; expect(one[1]).toContain('sim/landing'); expect(one[1]).toContain('content/shapes'); expect(all('sim', 'content').length).toBeGreaterThan(80); });
  it('the rules and the content know nothing of pictures, pages, wires or sound', () => { expect(wrong(all('sim', 'content'), (m) => /^(view|ui|net|game|render|audio|kit|labs|swarm|main|three)(\/|$)/.test(m))).toEqual([]); });
  it('the rules of the night borrow three files from the rules of the guard, no more', () => { expect(wrong(all('swarm/sim'), (m) => /^sim(\/|$)/.test(m) && !/^sim\/(landing|aim|types)$/.test(m))).toEqual([]); expect(wrong(all('swarm/sim'), (m) => /^(view|ui|net|game|render|audio|labs|three|swarm\/(view|ui|net))(\/|$)/.test(m))).toEqual([]); });
  it('what both games share asks for types, content and each other', () => { expect(wrong(all('sim').filter(([f]) => f === 'sim/aim.ts' || f === 'sim/landing.ts'), (m) => !/^(sim\/(types|aim|landing)|content(\/.*)?)$/.test(m))).toEqual([]); });
});
