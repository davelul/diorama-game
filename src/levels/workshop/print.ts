/** Type on a canvas, for whoever still sets a printed page: the forge itself has no text but runes (used by swarm/stages/attic). */
import '@fontsource-variable/besley';
import '@fontsource-variable/besley/wght-italic.css';
import '@fontsource-variable/familjen-grotesk/wght.css';

export const SERIF = '"Besley Variable", Besley, Rockwell, Georgia, serif', SANS = '"Familjen Grotesk Variable", "Familjen Grotesk", Helvetica, Arial, sans-serif';
export type Ctx = CanvasRenderingContext2D & { letterSpacing: string };
export const canvas = (w: number, h: number, bg?: string): [HTMLCanvasElement, Ctx] => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: false }) as Ctx; if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); } x.textBaseline = 'alphabetic'; return [c, x]; };
export async function fontsReady(): Promise<void> { try { await Promise.all([`500 40px ${SERIF}`, `italic 500 40px ${SERIF}`, `700 40px ${SERIF}`, `500 40px ${SANS}`, `700 40px ${SANS}`].map((f) => document.fonts.load(f, 'Aaæøå0'))); } catch { /* fall back to system faces */ } }
export const face = (b: { size: number; font?: string; weight?: number; italic?: boolean }): string => `${b.italic ? 'italic ' : ''}${b.weight ?? 480} ${b.size}px ${b.font ?? SERIF}`;
export function put(c: Ctx, s: string, x: number, y: number, o: { size: number; font?: string; weight?: number; italic?: boolean; color?: string; align?: CanvasTextAlign; track?: number; fit?: number }): number {
  let size = o.size; c.letterSpacing = `${o.track ?? 0}px`; c.font = face({ ...o, size }); if (o.fit) while (c.measureText(s).width > o.fit && size > 4) { size *= 0.95; c.font = face({ ...o, size }); }
  c.fillStyle = o.color ?? '#2a221c'; c.textAlign = o.align ?? 'left'; c.fillText(s, x, y); const w = c.measureText(s).width; c.letterSpacing = '0px'; c.textAlign = 'left'; return w;
}
