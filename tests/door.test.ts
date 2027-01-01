/** The loading screen is written into index.html on its own, so it cannot ask the game for anything: here its words are held against the game's. */
import { describe, expect, it, vi } from 'vitest';
import { CABINET, unlockedLevels } from '@/content';
import { emptyProfile, type Profile } from '@/content/progress';
import { homeOf, PLACES, way } from '@/door/places';
import { LABELS, NAMES, SAY, WORDS } from '@/door/words';
import { loadDef } from '@/levels';
import { levelInfo } from '@/ui/levels-info';
import { S } from '@/ui/strings';

describe('the loading page', () => {
  it('calls every island by the name it has on the map, in the order of the sky', () => {
    expect(Object.keys(NAMES)).toEqual(CABINET); for (const id of CABINET) { const i = levelInfo(id); expect(NAMES[id], id).toEqual([i.name.en, i.name.no]); }
  });
  it('… and by the name it has in the game itself', async () => { for (const id of CABINET) { const d = await loadDef(id); expect([d.name.en, d.name.no], id).toEqual(NAMES[id]); } });
  it('has the same line under the name as the title page', () => { expect(SAY.tagline).toEqual([S.tagline.en, S.tagline.no]); });
  it('says everything in both languages, briefly and without raising its voice', () => {
    for (const w of [...Object.values(WORDS), ...Object.values(SAY), ...LABELS]) { expect(w).toHaveLength(2); for (const x of w) { expect(x.trim().length).toBeGreaterThan(1); expect(x.length).toBeLessThan(80); expect(x).not.toMatch(/[!–—]/); } }
    expect(LABELS).toHaveLength(10);
  });
});

describe('the sky', () => {
  it('hangs up twelve islands, none upon another and none over the edge, in the order one plays them', () => {
    expect(Object.keys(PLACES)).toEqual(CABINET); const all = Object.values(PLACES);
    for (const [x, y, w] of all) { expect(x - w / 2).toBeGreaterThanOrEqual(0); expect(x + w / 2).toBeLessThanOrEqual(100); expect(y).toBeGreaterThan(5); expect(y).toBeLessThan(95); }
    for (let i = 0; i < 12; i++) for (let k = i + 1; k < 12; k++) expect(Math.hypot(all[i][0] - all[k][0], all[i][1] - all[k][1]), `${CABINET[i]} and ${CABINET[k]}`).toBeGreaterThan(18);
    for (let i = 0; i < 11; i++) expect(way(all[i], all[i + 1])).toMatch(/^M[\d.]+ [\d.]+Q[\d.]+ [\d.]+ [\d.]+ [\d.]+$/);
  });
  it('shows the newest island that waits behind the title, and the last one played when all are saved', () => {
    const won = (...ids: string[]): Record<string, { stars: object }> => Object.fromEntries(ids.map((id) => [id, { stars: { proper: 1 } }]));
    expect(homeOf(undefined, 'cove')).toBe('cove'); expect(homeOf(won('cove'), 'cove')).toBe('mill'); expect(homeOf(won('cove', 'mill'), 'cove')).toBe('aurora'); expect(homeOf(won(...CABINET), 'forge')).toBe('forge'); expect(homeOf({}, 'nowhere')).toBe('cove');
  });
  it('opens exactly what the game opens', () => { for (let n = 0; n < 12; n++) { const levels = Object.fromEntries(CABINET.slice(0, n).map((id) => [id, { stars: { calm: 0, proper: 1, infestation: 0 } }])), p = { ...emptyProfile(), levels } as unknown as Profile; expect(unlockedLevels(p), String(n)).toContain(homeOf(levels, 'cove')); } });
});

describe('the link for friends', () => {
  const at = (href: string): void => { vi.stubGlobal('location', new URL(href)); };
  it('says who sends it, and nothing but a name can come in that way', async () => {
    const { inviteLink, invitedBy } = await import('@/ui/screens/invite'); at('https://example.org/game/?lang=no#x');
    expect(inviteLink('KLOKK', ' Ada ')).toBe('https://example.org/game/?join=KLOKK&from=Ada'); expect(inviteLink('KLOKK')).toBe('https://example.org/game/?join=KLOKK');
    at(inviteLink('KLOKK', 'Åse & Ola')); expect(invitedBy()).toBe('Åse & Ola'); at('https://example.org/?join=KLOKK'); expect(invitedBy()).toBe('');
    at('https://example.org/?from=' + encodeURIComponent('\u202e\u0007A very long name that goes on')); expect(invitedBy()).toBe('A very long na'); vi.unstubAllGlobals();
  });
});

describe('pictures', () => {
  it('nobody asks the server for a picture that was never made', async () => {
    const asked: string[] = []; vi.stubGlobal('window', { __files: [['previews/cove.webp', 9, 9, 'previews', 'cove']] }); vi.stubGlobal('document', { baseURI: 'https://example.org/game/' });
    vi.stubGlobal('Image', class { onerror?: () => void; set src(u: string) { asked.push(u); setTimeout(() => this.onerror?.()); } });
    const { wantFile } = await import('../src/ui/files'); expect(await wantFile('swarm/meadow.webp')).toBe(false); expect(asked).toEqual([]);
    expect(await wantFile('previews/cove.webp')).toBe(false); expect(asked.length).toBe(1); vi.unstubAllGlobals();   // this one exists: the line was down
  });
});
