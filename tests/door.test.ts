/** The loading screen is written into index.html on its own, so it cannot ask the game for anything: here its words are held against the game's. */
import { describe, expect, it } from 'vitest';
import { CABINET } from '@/content';
import { LABELS, NAMES, SAY, WORDS } from '@/door/words';
import { loadDef } from '@/levels';
import { S } from '@/ui/strings';

describe('the loading screen', () => {
  it('calls every diorama by its own name, in the order of the cabinet', async () => {
    expect(Object.keys(NAMES)).toEqual(CABINET);
    for (const id of CABINET) { const d = await loadDef(id); expect(NAMES[id], id).toEqual([d.name.en, d.name.no]); }
  });
  it('has the same line under the name as the title page', () => { expect(SAY.tagline).toEqual([S.tagline.en, S.tagline.no]); });
  it('says everything in both languages, briefly and without raising its voice', () => {
    for (const w of [...Object.values(WORDS), ...Object.values(SAY), ...LABELS]) { expect(w).toHaveLength(2); for (const x of w) { expect(x.trim().length).toBeGreaterThan(1); expect(x.length).toBeLessThan(80); expect(x).not.toMatch(/!/); } }
  });
});
