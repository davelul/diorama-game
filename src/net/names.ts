/** Cleans everything a stranger may type about themselves before it reaches anyone's screen. */
import { HERO_IDS, type HeroId } from '@/sim/types';
import type { LobbyProfile } from '@/ui/lobby-api';

export const NAME_MAX = 16;
/** Printable, single-spaced, no markup, no direction overrides, no stacks of combining marks, at most 16 characters. */
export function cleanName(v: unknown, fallback = 'Archer'): string {
  if (typeof v !== 'string') return fallback;
  let s = v.slice(0, 200); try { s = s.normalize('NFC'); } catch { /* lone surrogates */ }
  s = s.replace(/[\p{Cc}\p{Cf}\p{Co}\p{Cs}\p{Cn}<>&"`\\]/gu, '').replace(/(\p{M}{2})\p{M}+/gu, '$1').replace(/^\p{M}+/u, '').replace(/\s+/gu, ' ').trim();
  s = [...s].slice(0, NAME_MAX).join('').trim();
  return s || fallback;
}
/** "Ola", "Ola 2", "Ola 3"… compared without regard to case. */
export function uniqueName(name: string, taken: readonly string[]): string {
  const has = (n: string): boolean => taken.some((t) => t.toLowerCase() === n.toLowerCase()); if (!has(name)) return name;
  for (let i = 2; ; i++) { const suf = ' ' + i, n = [...name].slice(0, NAME_MAX - suf.length).join('').trimEnd() + suf; if (!has(n)) return n; }
}
export interface CleanProfile { name: string; hero: HeroId; color: number; perks: string[] }
export function cleanProfile(v: unknown): CleanProfile {
  const p = (typeof v === 'object' && v !== null ? v : {}) as Partial<LobbyProfile>;
  const perks = Array.isArray(p.perks) ? [...new Set(p.perks.filter((x): x is string => typeof x === 'string' && /^[\w:.-]{1,40}$/.test(x)))].slice(0, 100) : [];
  return { name: cleanName(p.name), hero: HERO_IDS.includes(p.hero as HeroId) ? (p.hero as HeroId) : 'linnea', color: Number.isInteger(p.color) && p.color! >= 0 && p.color! < 4 ? p.color! : -1, perks };
}
