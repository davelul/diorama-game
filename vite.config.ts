import { defineConfig, type Plugin } from 'vite';
import { fileURLToPath } from 'node:url';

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

/** For hosts that publish file by file (claude.ai artifacts): few files, with names that stay the same from build to build. */
const few = {
  entryFileNames: 'assets/[name].js', chunkFileNames: 'assets/[name].js', assetFileNames: 'assets/[name][extname]',
  codeSplitting: { includeDependenciesRecursively: false, groups: [
    { name: 'three', test: /node_modules/, priority: 30 },
    { name: 'rules', test: /\/src\/(levels\/\w+\/(def|land|plan)\.ts|levels\/\w+\.ts|sim\/|content\/|core\/)/, priority: 20 },
    { name: (id: string): string | null => { const m = /\/src\/levels\/(\w+)\//.exec(id); return m ? `level-${m[1]}` : null; }, priority: 10 },
    { name: 'world', test: /\/src\/(render|kit|view)\//, priority: 8 },
    { name: 'game', test: /\/src\//, priority: 5 },
  ] },
};
const offline = !!process.env.VITE_OFFLINE;

export default defineConfig({
  base: './',
  plugins: [freshGlobs()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: { port: 5173, strictPort: true, host: '127.0.0.1', hmr: process.env.HMR ? undefined : false },
  build: { target: 'es2022', chunkSizeWarningLimit: 2000, assetsInlineLimit: offline ? 200000 : 0, cssCodeSplit: !offline, ...(offline ? { rolldownOptions: { output: few } } : {}) },
  ...(offline ? { worker: { rolldownOptions: { output: { entryFileNames: 'assets/[name].js' } } } } : {}),
  test: { include: ['tests/**/*.test.ts'], environment: 'node' },
} as any);
