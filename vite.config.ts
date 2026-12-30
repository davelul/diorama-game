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

export default defineConfig({
  base: './',
  plugins: [freshGlobs()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: { port: 5173, strictPort: true, host: '127.0.0.1', hmr: process.env.HMR ? undefined : false },
  build: { target: 'es2022', chunkSizeWarningLimit: 2000, assetsInlineLimit: 0 },
  test: { include: ['tests/**/*.test.ts'], environment: 'node' },
} as any);
