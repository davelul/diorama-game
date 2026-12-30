/**
 * Painted portraits of heroes and pests. Screens ask for a picture and get the ink drawing at once; the painted one takes its place when it is ready.
 * Whoever owns a renderer installs the painter (`setPainter`). It is asked for one picture at a time, when the page has nothing better to do.
 */
import type { EnemyId, HeroId } from '@/sim/types';
import { heroIcon } from './icons';
import { pestArt } from './pests-art';

/** the bust for lists; the strips for the moment Q or R is called */
export type HeroPic = 'face' | 'q' | 'r';
type Canvas = HTMLCanvasElement | Promise<HTMLCanvasElement>;
export interface Painter { hero(id: HeroId, kind: HeroPic, color: number): Canvas; pest(id: EnemyId): Canvas }
const done = new Map<string, string>(), queue: string[] = []; let painter: Painter | null = null, busy = false, failed = 0;
const cls = (k: string): string => `pic pic-${k.startsWith('pest') ? 'pest' : k.split(':')[2] === 'face' ? 'face' : 'cutin'}`;
const img = (u: string, k: string, wait = false): string => `<img class="${cls(k)}"${wait ? ` data-pic="${k}"` : ''} src="${u}" alt="" draggable="false">`;
const heroKey = (id: HeroId, kind: HeroPic, color: number): string => `hero:${id}:${kind}:${color}`;

export const setPainter = (p: Painter | null): void => { painter = p; next(); };
/** `color`: player colour 0–3; the figures wear it */
export function heroPic(id: HeroId, color = 0, kind: HeroPic = 'face'): string {
  const k = heroKey(id, kind, color), u = done.get(k); if (u) return img(u, k); want(k);
  const other = [0, 1, 2, 3].map((c) => done.get(heroKey(id, kind, c))).find(Boolean); return other ? img(other, k, true) : `<span class="picwait" data-pic="${k}">${heroIcon(id, 'big')}</span>`;
}
/** `ask` false: the painted one only when it is there already (never sculpt in the middle of a wave) */
export function pestPic(id: EnemyId, ask = true): string { const k = `pest:${id}`, u = done.get(k); if (u) return img(u, k); if (!ask) return pestArt(id); want(k); return `<span class="picwait" data-pic="${k}">${pestArt(id)}</span>`; }
/** Have them ready for later. */
export const wantHero = (id: HeroId, color: number, kind: HeroPic): void => want(heroKey(id, kind, color));
export const wantPest = (id: EnemyId): void => want(`pest:${id}`);
/** Drop what is waiting: the page it was for is gone. */
export const forgetPics = (): void => { queue.length = Math.min(queue.length, busy ? 1 : 0); };

function want(k: string): void { if (done.has(k) || queue.includes(k)) return; queue.push(k); next(); }
const idle = (f: () => void): void => { const w = window as { requestIdleCallback?: (f: () => void, o: { timeout: number }) => void }; if (w.requestIdleCallback) w.requestIdleCallback(f, { timeout: 900 }); else setTimeout(f, 60); };
function next(): void {
  if (busy || !painter || !queue.length || failed > 2) return; busy = true;
  idle(() => {
    const k = queue[0], [what, id, kind, color] = k.split(':');
    void (async () => {
      const c = await (what === 'pest' ? painter!.pest(id as EnemyId) : painter!.hero(id as HeroId, kind as HeroPic, Number(color))), b = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/webp', 0.92)); if (!b) throw new Error('no picture');
      const u = URL.createObjectURL(b), im = new Image(); im.src = u; await im.decode().catch(() => { /* shown when it comes */ }); done.set(k, u);
      for (const e of document.querySelectorAll<HTMLElement>(`[data-pic="${k}"]`)) e.outerHTML = e.tagName === 'IMG' ? img(u, k) : img(u, k).replace('class="', 'class="fresh ');
    })().catch((e) => { failed++; console.warn('[picture]', k, e); }).finally(() => { queue.splice(queue.indexOf(k), 1); busy = false; next(); });
  });
}
