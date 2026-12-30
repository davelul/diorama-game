/**
 * Painted portraits of heroes and pests: files, made by tools/hero-pics.mjs and tools/menu-pics.mjs. The loading screen has them ready, so pages get them at once;
 * without it the ink drawing stands in until the painted one comes. A picture whose file is missing is drawn by the painter: whoever owns a renderer installs it with
 * `setPainter`. It is asked for one at a time, when the page has nothing better to do, and the result is kept.
 */
import type { EnemyId, HeroId } from '@/sim/types';
import { heroIcon } from './icons';
import { pestArt } from './pests-art';
import { fileReady, fileUrl, wantFile } from './files';

/** the bust for lists; the strips for the moment Q or R is called */
export type HeroPic = 'face' | 'q' | 'r';
type Canvas = HTMLCanvasElement | Promise<HTMLCanvasElement>;
export interface Painter { hero(id: HeroId, kind: HeroPic): Canvas; pest(id: EnemyId): Canvas }
const done = new Map<string, string>(), asked = new Set<string>(), queue: string[] = []; let painter: Painter | null = null, busy = false, failed = 0;
const img = (u: string, k: string, fresh = false): string => `<img class="${fresh ? 'fresh ' : ''}pic pic-${k.startsWith('pest') ? 'pest' : k.endsWith(':face') ? 'face' : 'cutin'}" src="${u}" alt="" draggable="false">`;
const file = (k: string): string => { const [what, id, kind] = k.split(':'); return what === 'pest' ? `pests/${id}.webp` : `heroes/${id}-${kind}.webp`; };
const have = (k: string): string | undefined => { const u = done.get(k); if (u) return u; const f = file(k); if (!fileReady(f)) return undefined; asked.add(k); done.set(k, fileUrl(f)); return done.get(k); };
const get = (k: string, ink: string): string => { const u = have(k); if (u) return img(u, k); want(k); return `<span class="picwait" data-pic="${k}">${ink}</span>`; };

export const setPainter = (p: Painter | null): void => { painter = p; next(); };
export const heroPic = (id: HeroId, kind: HeroPic = 'face'): string => get(`hero:${id}:${kind}`, heroIcon(id, 'big'));
/** `ask` false: the painted one only when it is there already (never sculpt in the middle of a wave) */
export const pestPic = (id: EnemyId, ask = true): string => (ask || have(`pest:${id}`) ? get(`pest:${id}`, pestArt(id)) : pestArt(id));
/** The painted face for a canvas, or null when there is none (yet). */
export const heroUrl = (id: HeroId): string | null => have(`hero:${id}:face`) ?? null;
/** Have them ready for later. */
export const wantHero = (id: HeroId, kind: HeroPic): void => want(`hero:${id}:${kind}`);
export const wantPest = (id: EnemyId): void => want(`pest:${id}`);

function want(k: string): void { if (asked.has(k)) return; asked.add(k); const f = file(k); void wantFile(f).then((ok) => { if (ok) ready(k, fileUrl(f)); else { queue.push(k); next(); } }); }
function ready(k: string, u: string): void { done.set(k, u); for (const e of document.querySelectorAll<HTMLElement>(`[data-pic="${k}"]`)) e.outerHTML = img(u, k, true); }
const idle = (f: () => void): void => { const w = window as { requestIdleCallback?: (f: () => void, o: { timeout: number }) => void }; if (w.requestIdleCallback) w.requestIdleCallback(f, { timeout: 900 }); else setTimeout(f, 60); };
function next(): void {
  if (busy || !painter || !queue.length || failed > 2) return; busy = true; const k = queue.shift()!, [what, id, kind] = k.split(':');
  idle(() => {
    void (async () => {
      const c = await (what === 'pest' ? painter!.pest(id as EnemyId) : painter!.hero(id as HeroId, kind as HeroPic)), b = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/webp', 0.92)); if (!b) throw new Error('no picture');
      const u = URL.createObjectURL(b), im = new Image(); im.src = u; await im.decode().catch(() => { /* shown when it comes */ }); ready(k, u);
    })().catch((e) => { failed++; console.warn('[picture]', k, e); }).finally(() => { busy = false; next(); });
  });
}
