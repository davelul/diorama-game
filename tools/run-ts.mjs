#!/usr/bin/env node
/** Bundle a TypeScript entry that uses the project's `@/` alias and run it in plain Node: node tools/run-ts.mjs <file.ts> [args…] */
import os from 'node:os';
import { rolldown } from 'rolldown'; import path from 'node:path'; import os from 'node:os'; import fs from 'node:fs'; import { fileURLToPath, pathToFileURL } from 'node:url';
try { os.setPriority(12); } catch { /* not allowed here */ }   // reckoning gives way to pictures: the render queue is what everybody waits for
process.setMaxListeners(40);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export async function bundle(entry, tag = '') {
  const out = path.join(os.tmpdir(), `vitrine-${path.basename(entry, '.ts')}${tag}-${process.pid}.mjs`); const b = await rolldown({ input: path.resolve(entry), platform: 'node', resolve: { alias: { '@': path.join(root, 'src') } }, logLevel: 'warn' });
  await b.write({ file: out, format: 'esm', codeSplitting: false }); await b.close(); process.on('exit', () => fs.rmSync(out, { force: true })); return out;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) { const entry = process.argv[2]; if (!entry) { console.error('usage: node tools/run-ts.mjs <file.ts> [args]'); process.exit(1); } const file = await bundle(entry); process.argv.splice(1, 2, file); await import(pathToFileURL(file).href); }
