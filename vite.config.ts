import { defineConfig, type Plugin } from 'vite';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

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

/** For hosts that publish file by file (claude.ai artifacts): few files, with names that stay the same from build to build. */
const few = {
  entryFileNames: 'assets/[name].js', chunkFileNames: 'assets/[name].js', assetFileNames: 'assets/[name][extname]',
  codeSplitting: { includeDependenciesRecursively: false, groups: [
    { name: 'three', test: /node_modules/, priority: 30 },
    { name: (id: string): string | null => { const m = /\/src\/levels\/(\w+)\/(?!(?:def|land|plan)\.ts)/.exec(id); return m ? `level-${m[1]}` : null; }, priority: 10 },
    // everything else in one piece: split any further, the pieces need each other in a ring, and one of them starts before its neighbour is ready
    { name: 'game', test: /\/src\//, priority: 5 },
  ] },
};

export default defineConfig({
  base: './',
  plugins: [freshGlobs(), release()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: { port: 5173, strictPort: true, host: '127.0.0.1', hmr: process.env.HMR ? undefined : false },
  build: { target: 'es2022', chunkSizeWarningLimit: 2000, assetsInlineLimit: offline ? 200000 : 0, cssCodeSplit: !offline, ...(offline ? { rolldownOptions: { output: few } } : {}) },
  ...(offline ? { worker: { rolldownOptions: { output: { entryFileNames: 'assets/[name].js' } } } } : {}),
  test: { include: ['tests/**/*.test.ts'], environment: 'node' },
} as any);
