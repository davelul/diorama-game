/** What the pages need to know about blessings: the colour each one shines in, its picture in that colour, and which of the ones you own a new one works with. */
import type { L } from '@/core/i18n';
import type { HeroId } from '@/sim/types';
import { CHARMS, charmPartners, KIND_COLOUR } from '@/content';
import { thingIcon } from './icons-things';

/** the light of the four elements, and of the Wardens who have cards of their own */
const LIGHT: Record<string, string> = { fire: '#ff7a3c', frost: '#8fe2ff', storm: '#ffe45c', wild: '#8fe070' }, OWN: Partial<Record<HeroId, string>> = { saga: '#ffb46b', rune: '#a99bff', tora: '#eda968', embla: '#ff8a72', ylva: '#a8e4ff', ravn: '#9ff2e0' };
/** The colour of its light: the kind's, and for a weapon mark the element's. */
export function blessHue(id: string): string { const c = CHARMS[id]; if (!c) return KIND_COLOUR.plain; const mark = c.mark && c.mark !== 'all' ? c.mark : c.kind === 'element' ? (['fire', 'frost', 'storm', 'wild'] as const).find((e) => c.tags.includes(e)) : undefined; return mark ? LIGHT[mark] : c.kind === 'own' && c.heroes?.[0] ? OWN[c.heroes[0]] ?? '#ffffff' : KIND_COLOUR[c.kind]; }

const made = new Set<string>(); let defs: Element | null = null;
const rgb = (h: string): number[] => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), hex = (v: number[]): string => '#' + v.map((n) => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, '0')).join('');
/** flat colour and its shade with a hard edge between them, like every pictogram (patterns.ts), in any colour */
function wash(colour: string): string {
  const key = 'kf-' + colour.slice(1); if (made.has(key) || typeof document === 'undefined') return `url(#${key})`; made.add(key); const c = rgb(colour), pale = Math.min(...c) > 215, a = pale ? [200, 211, 244] : c, b = a.map((v, i) => v * 0.68 + [23, 34, 79][i] * 0.32 + (i === 2 ? 12 : 0));   // a line of light has to be seen on it: white is poured a little blue
  if (!defs) { const d = document.createElement('div'); d.setAttribute('aria-hidden', 'true'); d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'; d.innerHTML = '<svg width="0" height="0"><defs></defs></svg>'; document.body.prepend(d); defs = d.querySelector('defs')!; }
  defs.insertAdjacentHTML('beforeend', `<linearGradient id="${key}" x1=".12" y1=".05" x2=".88" y2=".95"><stop offset=".6" stop-color="${hex(a)}"/><stop offset=".6" stop-color="${hex(b)}"/></linearGradient>`); return `url(#${key})`;
}
/** Its picture with the light of its kind poured in. Lines are in the colour of the text around it, so it belongs on ink. */
export const blessIcon = (id: string, cls = ''): string => thingIcon(CHARMS[id]?.icon ?? 'star', `bless${cls ? ' ' + cls : ''}`).replace('<svg ', `<svg style="--kf:${wash(blessHue(id))};--kc:${blessHue(id)}" `);

/** What two blessings do for each other, or null: the pairs in content/summary.ts, where every sentence is a fact of the simulation. */
export const link = (a: string, b: string): L | null => charmPartners(a, [b])[0]?.text ?? null;
export function partners(id: string, own: readonly string[]): { with: string; text: L }[] {
  const out: { with: string; text: L }[] = []; for (const o of new Set(own)) { if (o === id || !CHARMS[o]) continue; const text = link(id, o); if (text) out.push({ with: o, text }); } return out;
}
