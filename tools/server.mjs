/**
 * A dev server that lives exactly as long as the job that needs it: `const base = await openServer()` … `await closeServer()`.
 * VITRINE_URL points the tool at an already running or built site instead.
 */
import path from 'node:path'; import { fileURLToPath } from 'node:url';
let server = null; const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export async function openServer() {
  if (process.env.VITRINE_URL) return process.env.VITRINE_URL;
  const { createServer } = await import('vite');
  server = await createServer({ root, configFile: path.join(root, 'vite.config.ts'), logLevel: 'error', clearScreen: false, server: { port: 5200 + Math.floor(Math.random() * 4000), strictPort: false, host: '127.0.0.1', hmr: false, watch: null } });
  await server.listen(); const a = server.httpServer.address(); return `http://127.0.0.1:${a.port}/`;
}
export async function closeServer() { const s = server; server = null; await s?.close(); }
