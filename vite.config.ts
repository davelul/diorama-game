import { defineConfig, type Plugin } from 'vite';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { rolldown } from 'rolldown';

const offline = !!process.env.VITE_OFFLINE;
/** With HMR off, Vite does not refresh `import.meta.glob` when files come and go; do it by hand for the registries. */
const freshGlobs = (): Plugin => ({
  name: 'fresh-globs',
  configureServer(server) {
    const refresh = (f: string): void => {
      if (!/\/src\/(labs|levels)\//.test(f)) return;
      for (const id of ['/src/labs/index.ts', '/src/levels/index.ts']) { const ms = server.moduleGraph.getModulesByFile(server.config.root + id); ms?.forEach((m) => server.moduleGraph.invalidateModule(m)); }
    };
    server.watcher.on('add', refresh); server.watcher.on('unlink', refresh);
  },
});

/**
 * Every build knows its age and which rules it plays by (src/game/release.ts). `rules` covers what two machines in one room must agree on: simulation, content,
 * network format and the plans of the dioramas. Releases that only change pictures and sound can still play together.
 */
const here = fileURLToPath(new URL('.', import.meta.url));
function rulesHash(): string {
  const h = createHash('sha1'), walk = (d: string): string[] => readdirSync(here + d, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1)).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]));
  for (const f of [...['src/sim', 'src/content', 'src/net', 'src/core', 'src/swarm/sim', 'src/swarm/content', 'src/swarm/net'].flatMap(walk), 'src/swarm/types.ts', ...['src/levels', 'src/swarm/stages'].flatMap(walk).filter((n) => /\/(def|land|plan|helpers)\w*\.ts$/.test(n))]) h.update(f).update(readFileSync(here + f));
  return h.digest('hex').slice(0, 12);
}
/** Runs until the game has started: when the page is older than the files on the server, its script is gone. Fetch the page anew, once. */
const RESCUE = `addEventListener('error',function(e){var t=e.target;if(window.__v||!t||!/^(SCRIPT|LINK)$/.test(t.tagName||''))return;try{var k='vitrine.rescued',n=Date.now();if(n-(+sessionStorage.getItem(k)||0)<60000)return;sessionStorage.setItem(k,n)}catch(x){return}var go=function(){location.reload()};fetch(location.href,{cache:'reload'}).then(go,go)},true)`;
const release = (): Plugin => {
  const info = { build: process.env.VITRINE_BUILD ?? new Date().toISOString(), rules: '' };
  return {
    name: 'release', apply: 'build',
    config: () => { info.rules = process.env.VITRINE_RULES ?? rulesHash(); return { define: { __RELEASE__: JSON.stringify(info) } }; },
    generateBundle() { if (!offline) this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify(info) }); },
    transformIndexHtml: () => (offline ? [] : [{ tag: 'script', children: RESCUE, injectTo: 'head-prepend' as const }]),
  };
};

/**
 * The loading screen (src/door) stands in index.html itself: a small classic script and its style. At the end of a build it is told every file of the game and its size,
 * in the order they are wanted: what the game needs to start (`core`), then pictures, dioramas and the other game.
 */
const FONTS = [['Dela Gothic One', '400', '@fontsource/dela-gothic-one/files/dela-gothic-one-latin-400-normal.woff2'], ['Kaisei Tokumin', '400', '@fontsource/kaisei-tokumin/files/kaisei-tokumin-latin-400-normal.woff2'], ['M PLUS 1 Variable', '100 900', '@fontsource-variable/m-plus-1/files/m-plus-1-latin-wght-normal.woff2']];
const door = (): Plugin[] => {
  let building = false; const kinds = ['previews', 'heroes', 'pests', 'swarm'];
  const pictures = (): unknown[][] => { const walk = (d: string): string[] => readdirSync(here + 'public/' + d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}${e.name}/`) : [d + e.name])); return walk('').filter((f) => /\.(webp|png|jpg|svg)$/.test(f)).map((f) => { const kind = f.split('/')[0], n = readFileSync(here + 'public/' + f).length; return [f, n, n, kinds.includes(kind) ? kind : 'code', ...(kind === 'previews' ? [/(\w+)\.\w+$/.exec(f)![1]] : [])]; }); };
  return [{
    name: 'door', configResolved: (c) => { building = c.command === 'build'; },
    transformIndexHtml: { order: 'pre', async handler() {
      const b = await rolldown({ input: here + 'src/door/door.ts', logLevel: 'warn' }), { output } = await b.generate({ format: 'iife', minify: building }); await b.close();
      return [{ tag: 'style', children: readFileSync(here + 'src/ui/style/brand.css', 'utf8') + readFileSync(here + 'src/door/door.css', 'utf8'), injectTo: 'head' }, { tag: 'script', children: output[0].code.replace(/<\/script/g, '<\\/script'), injectTo: 'body' }];
    } },
  }, {
    name: 'door-files',
    transformIndexHtml: { order: 'post', handler(_html, ctx) {
      const files: unknown[][] = [], faces: string[] = [], url = (f: string): string => (building ? './' : '/') + f;
      const face = ([family, weight]: string[], f: string): void => { faces.push(`@font-face{font-family:'${family}';font-weight:${weight};font-display:swap;src:url(${url(f)}) format('woff2')}`); };
      if (!ctx.bundle) FONTS.forEach((f) => face(f, 'node_modules/' + f[2]));
      else {
        for (const a of Object.values(ctx.bundle)) {
          const raw = Buffer.from(a.type === 'chunk' ? a.code : a.source), text = /\.(js|css|svg|json)$/.test(a.fileName); if (/\.(html|map)$|version\.json$|-(latin-)?ext-|-extra-/.test(a.fileName)) continue;
          let kind = 'core', level: string | undefined; if (a.type === 'asset' && (/worker/i.test(a.fileName) || (/\.(woff2|css)$/.test(a.fileName) && !/\/(ui|index|game|app|dela|kaisei|m-plus)-/.test(a.fileName)))) kind = 'code';
          if (a.type === 'chunk') { const from = a.facadeModuleId ?? '', all = Object.keys(a.modules); if (/quickrun|\/labs\/|\/ui\/dev/.test(from)) continue; const m = /\/src\/levels\/(\w+)\//.exec(all[0] ?? ''); if (m && all.every((x) => x.includes(`/src/levels/${m[1]}/`))) { kind = 'level'; level = m[1]; } else if (all.length && all.every((x) => x.includes('/src/swarm/'))) kind = 'swarm'; }
          files.push([a.fileName, raw.length, text ? gzipSync(raw).length : raw.length, kind, ...(level ? [level] : [])]);
        }
        for (const f of FONTS) { const name = f[2].split('/').pop()!.replace('.woff2', ''), hit = files.find((x) => (x[0] as string).includes(name)); if (hit) face(f, hit[0] as string); }
        const order = ['.css', '.woff2', '.js']; files.sort((a, b) => order.findIndex((x) => (a[0] as string).endsWith(x)) - order.findIndex((x) => (b[0] as string).endsWith(x)) || (b[2] as number) - (a[2] as number));
      }
      files.push(...pictures().sort((a, b) => kinds.indexOf(a[3] as string) - kinds.indexOf(b[3] as string)));
      return [{ tag: 'style', children: faces.join(''), injectTo: 'head' }, { tag: 'script', children: `window.__files=${JSON.stringify(files)}`, injectTo: 'head' }];
    } },
  }];
};

/** For hosts that publish file by file (claude.ai artifacts): few files, with names that stay the same from build to build. */
const few = {
  entryFileNames: 'assets/[name].js', chunkFileNames: 'assets/[name].js', assetFileNames: 'assets/[name][extname]',
  codeSplitting: { includeDependenciesRecursively: false, groups: [
    { name: 'three', test: /node_modules/, priority: 30 },
    { name: (id: string): string | null => { const m = /\/src\/levels\/(\w+)\/(?!(?:def|land|plan)\.ts)/.exec(id); return m ? `level-${m[1]}` : null; }, priority: 10 },
    // the arenas borrow from the dioramas, which borrow from the game: inside the game they would close that ring
    { name: (id: string): string | null => { const m = /\/src\/swarm\/stages\/(?!kit\/)(\w+)\/(?!(?:def|land|dune)\.ts)/.exec(id); return m ? `arena-${m[1]}` : null; }, priority: 10 },
    // everything else in one piece: split any further, the pieces need each other in a ring, and one of them starts before its neighbour is ready
    { name: 'game', test: /\/src\//, priority: 5 },
  ] },
};

/** The game's own piece must not wait for a piece that waits for it: the page would stand still at the door. */
const noRing = (): Plugin => ({ name: 'no-ring', generateBundle(_o, bundle) { for (const c of Object.values(bundle)) if (c.type === 'chunk' && c.name === 'game') { const bad = c.imports.filter((f) => /\/(level|arena)-/.test(f)); if (bad.length) this.error(`the game needs ${bad.join(', ')} before it can start, and they need the game`); } } });

export default defineConfig({
  base: './',
  plugins: [freshGlobs(), release(), door(), ...(offline ? [noRing()] : [])],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: { port: 5173, strictPort: true, host: '127.0.0.1', hmr: process.env.HMR ? undefined : false },
  build: { target: 'es2022', chunkSizeWarningLimit: 2000, assetsInlineLimit: offline ? 200000 : 0, cssCodeSplit: !offline, ...(offline ? { rolldownOptions: { output: few } } : {}) },
  ...(offline ? { worker: { rolldownOptions: { output: { entryFileNames: 'assets/[name].js' } } } } : {}),
  test: { include: ['tests/**/*.test.ts'], environment: 'node', testTimeout: 60000 },
} as any);
