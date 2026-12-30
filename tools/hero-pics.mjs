#!/usr/bin/env node
/** Draws the hero pictures of the interface anew (src/view/figures/picture.ts) and writes them to public/heroes/<hero>-<face|q|r>.webp. `node tools/hero-pics.mjs [contact-sheet.png] [saga,rune]` (names: only these) */
import { createRequire } from 'node:module';
import fs from 'node:fs'; import path from 'node:path';
import { releaseSlot, takeSlot } from './slot.mjs'; import { closeServer, openServer } from './server.mjs';
const { chromium } = createRequire('/')('playwright'), out = path.resolve(import.meta.dirname, '../public/heroes'), sheet = process.argv[2], only = process.argv[3] ? '&only=' + process.argv[3] : '';
await takeSlot(); const base = await openServer(), browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 760 } }); page.setDefaultTimeout(180000); page.on('pageerror', (e) => console.log('error', e.message));
  await page.goto(base + '?shot=1&lab=heroes&show=pics&q=medium' + only, { waitUntil: 'load' }); await page.waitForFunction(() => window.__heroPicsDone);
  const got = await page.evaluate(() => window.__heroPics); fs.mkdirSync(out, { recursive: true });
  for (const [k, v] of Object.entries(got)) { const b = Buffer.from(v.split(',')[1], 'base64'); fs.writeFileSync(path.join(out, k + '.webp'), b); console.log(k, (b.length / 1024).toFixed(1) + ' KB'); }
  if (sheet) await page.screenshot({ path: sheet });
} finally { await browser.close(); await closeServer(); releaseSlot(); }
